import { getAirlineName } from "../airlines";
import { AIRPORTS, getAirport } from "../airports";
import { estimateSegmentsEmissionsKg, haversineDistanceKm } from "../geo";
import type {
  CabinClass,
  FlightEndpoint,
  FlightItinerary,
  FlightOffer,
  FlightSearchCriteria,
  FlightSegment,
  Location,
} from "../types";
import { createBookingSearchUrl } from "./booking";
import { AmadeusApiError } from "./http";

interface OfferSpec {
  airline: string;
  stops: number;
  hour: number;
  minute: number;
  priceFactor: number;
  flightNumber: number;
}

const specs: OfferSpec[] = [
  { airline: "BA", stops: 0, hour: 8, minute: 20, priceFactor: 1.16, flightNumber: 212 },
  { airline: "AA", stops: 0, hour: 18, minute: 45, priceFactor: 0.98, flightNumber: 104 },
  { airline: "QR", stops: 1, hour: 7, minute: 5, priceFactor: 0.91, flightNumber: 718 },
  { airline: "EK", stops: 1, hour: 13, minute: 35, priceFactor: 1.04, flightNumber: 402 },
  { airline: "LH", stops: 1, hour: 20, minute: 10, priceFactor: 0.86, flightNumber: 416 },
  { airline: "TK", stops: 2, hour: 10, minute: 50, priceFactor: 0.79, flightNumber: 26 },
];

const cabinMultipliers: Record<CabinClass, number> = {
  ECONOMY: 1,
  PREMIUM_ECONOMY: 1.65,
  BUSINESS: 2.85,
  FIRST: 4.4,
};

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function makeLocalTime(date: string, hour: number, minute: number): string {
  return `${date}T${pad(hour)}:${pad(minute)}:00`;
}

function addMinutes(value: string, minutes: number): string {
  const date = new Date(`${value}Z`);
  date.setUTCMinutes(date.getUTCMinutes() + minutes);
  return date.toISOString().slice(0, 19);
}

function endpoint(location: Location, terminal?: string): FlightEndpoint {
  return {
    iataCode: location.iataCode,
    terminal,
    name: location.name,
    city: location.city,
    coordinates: { latitude: location.latitude, longitude: location.longitude },
  };
}

function checkedBags(cabinClass: CabinClass): string[] {
  if (cabinClass === "FIRST") {
    return ["3 × 32 KG checked bags"];
  }
  if (cabinClass === "BUSINESS") {
    return ["2 × 32 KG checked bags"];
  }
  if (cabinClass === "PREMIUM_ECONOMY") {
    return ["2 × 23 KG checked bags"];
  }
  return ["1 × 23 KG checked bag"];
}

function createSegment(
  id: string,
  airline: string,
  flightNumber: string,
  from: Location,
  to: Location,
  departureTime: string,
  durationMinutes: number,
  cabinClass: CabinClass,
): FlightSegment {
  return {
    id,
    marketingAirline: airline,
    marketingAirlineName: getAirlineName(airline),
    flightNumber,
    aircraft: durationMinutes > 360 ? "777-300ER" : "A350-900",
    departure: endpoint(from, "1"),
    arrival: endpoint(to, "2"),
    departureTime,
    arrivalTime: addMinutes(departureTime, durationMinutes),
    durationMinutes,
    cabinClass,
    bookingCode: cabinClass === "ECONOMY" ? "N" : "J",
    fareFamily: cabinClass === "ECONOMY" ? "Essential" : "Flex",
  };
}

function buildItinerary(
  from: Location,
  to: Location,
  hubs: Location[],
  date: string,
  spec: OfferSpec,
  criteria: FlightSearchCriteria,
  idPrefix: string,
  seed: number,
): FlightItinerary {
  const points = [from, ...hubs.slice(0, spec.stops), to];
  const segments: FlightSegment[] = [];
  let departureTime = makeLocalTime(date, spec.hour, spec.minute);
  let durationMinutes = 0;

  for (let index = 0; index < points.length - 1; index += 1) {
    const legDistance = haversineDistanceKm(points[index], points[index + 1]);
    const legDuration = Math.max(
      45,
      Math.round(legDistance / 840 * 60 + 28 + ((seed + index * 17) % 21) - 10),
    );
    const segment = createSegment(
      `${idPrefix}-${index}`,
      spec.airline,
      `${spec.flightNumber + index * 2}`,
      points[index],
      points[index + 1],
      departureTime,
      legDuration,
      criteria.cabinClass,
    );
    segments.push(segment);
    durationMinutes += legDuration;
    if (index < points.length - 2) {
      const layover = 75 + ((seed + index * 29) % 85);
      durationMinutes += layover;
      departureTime = addMinutes(segment.arrivalTime, layover);
    }
  }

  return {
    durationMinutes,
    segments,
    checkedBags: checkedBags(criteria.cabinClass),
  };
}

export function createMockOffers(criteria: FlightSearchCriteria): FlightOffer[] {
  const origin = getAirport(criteria.originCode);
  const destination = getAirport(criteria.destinationCode);
  if (!origin || !destination) {
    throw new AmadeusApiError("Demo mode supports airports from the built-in directory.", 400);
  }

  const distance = haversineDistanceKm(origin, destination);
  const seed = hashString(`${origin.iataCode}:${destination.iataCode}:${criteria.departureDate}`);
  const hubs = AIRPORTS.filter(
    (airport) =>
      airport.iataCode !== origin.iataCode &&
      airport.iataCode !== destination.iataCode &&
      airport.city !== origin.city &&
      airport.city !== destination.city,
  )
    .map((airport) => ({
      airport,
      detour:
        haversineDistanceKm(origin, airport) +
        haversineDistanceKm(airport, destination) -
        distance,
    }))
    .sort((a, b) => a.detour - b.detour)
    .slice(0, 6)
    .map(({ airport }) => airport);
  const travelers = criteria.adults + criteria.children;
  const tripMultiplier = criteria.tripType === "round-trip" ? 1.82 : 1;

  return specs.map((spec, index) => {
    const outbound = buildItinerary(
      origin,
      destination,
      hubs,
      criteria.departureDate,
      spec,
      criteria,
      `mock-${index}-out`,
      seed + index,
    );
    const itineraries = [outbound];
    if (criteria.returnDate) {
      itineraries.push(
        buildItinerary(
          destination,
          origin,
          [...hubs].reverse(),
          criteria.returnDate,
          { ...spec, hour: (spec.hour + 5) % 24, minute: (spec.minute + 25) % 60 },
          criteria,
          `mock-${index}-return`,
          seed + index + 11,
        ),
      );
    }
    const allSegments = itineraries.flatMap((itinerary) => itinerary.segments);
    const basePrice = 75 + distance * 0.12;
    const total = Math.round(
      basePrice *
        cabinMultipliers[criteria.cabinClass] *
        tripMultiplier *
        travelers *
        spec.priceFactor *
        (1.08 - spec.stops * 0.07),
    );
    const bags = Array.from(new Set(itineraries.flatMap((itinerary) => itinerary.checkedBags)));

    return {
      id: `mock-${seed}-${index}`,
      merchantCode: spec.airline,
      airlineCode: spec.airline,
      airlineName: getAirlineName(spec.airline),
      price: {
        total,
        currency: criteria.currency,
        perAdult: Math.round((total / travelers) * 100) / 100,
      },
      itineraries,
      cabinClass: criteria.cabinClass,
      baggage: ["1 cabin bag", "1 personal item", ...bags],
      fareRules: [
        {
          type: "change",
          description: "Changes are permitted before departure with any fare difference and a service fee.",
        },
        {
          type: "refund",
          description: criteria.cabinClass === "ECONOMY"
            ? "Refunds are available with a service fee."
            : "Refunds are available to the original form of payment.",
        },
        { type: "general", description: "Demo fare rules created for interface testing." },
      ],
      co2EmissionsKg: estimateSegmentsEmissionsKg(allSegments),
      bookingUrl: createBookingSearchUrl(criteria),
      seatsRemaining: 3 + ((seed + index) % 7),
    };
  });
}
