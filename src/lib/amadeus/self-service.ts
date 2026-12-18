import { getAirlineName } from "../airlines";
import { getAirport } from "../airports";
import { estimateSegmentsEmissionsKg } from "../geo";
import type {
  CabinClass,
  FareRule,
  FlightEndpoint,
  FlightOffer,
  FlightSearchCriteria,
  FlightSearchResponse,
  FlightSegment,
} from "../types";
import { createBookingSearchUrl } from "./booking";
import type { SelfServiceConfig } from "./config";
import { parseDurationMinutes } from "./duration";
import { expectJson, fetchWithTimeout } from "./http";
import { getSelfServiceAccessToken } from "./self-service-auth";

interface SelfServiceEndpoint {
  iataCode: string;
  terminal?: string;
  at: string;
}

interface Bag {
  quantity?: number;
  weight?: number;
  weightUnit?: string;
}

interface FareDetails {
  segmentId?: string;
  cabin?: CabinClass;
  bookingClass?: string;
  fareFamily?: string;
  includedCheckedBags?: Bag[];
}

interface TravelerPricing {
  price?: { total?: string };
  fareDetailsBySegment?: FareDetails[];
}

interface SelfServiceSegment {
  id?: string;
  departure: SelfServiceEndpoint;
  arrival: SelfServiceEndpoint;
  carrierCode: string;
  number: string;
  operating?: { carrierCode?: string };
  aircraft?: { code?: string };
  duration: string;
}

interface SelfServiceOffer {
  id: string;
  itineraries: { duration: string; segments: SelfServiceSegment[] }[];
  price: { total: string; currency: string };
  validatingAirlineCodes?: string[];
  travelerPricings?: TravelerPricing[];
  numberOfBookableSeats?: number;
}

interface SelfServiceResponse {
  data?: SelfServiceOffer[];
  dictionaries?: { carriers?: Record<string, string> };
}

function mapBag(bag: Bag): string {
  if (typeof bag.quantity === "number") {
    return `${bag.quantity} checked bag${bag.quantity === 1 ? "" : "s"}`;
  }
  if (typeof bag.weight === "number") {
    return `${bag.weight} ${bag.weightUnit ?? "KG"} checked bag`;
  }
  return "Checked bag included";
}

function mapEndpoint(endpoint: SelfServiceEndpoint): FlightEndpoint {
  const airport = getAirport(endpoint.iataCode);
  return {
    iataCode: endpoint.iataCode,
    terminal: endpoint.terminal,
    name: airport?.name,
    city: airport?.city,
    coordinates: airport
      ? { latitude: airport.latitude, longitude: airport.longitude }
      : null,
  };
}

function generalFareRules(): FareRule[] {
  return [
    {
      type: "general",
      description: "Review change, refund, and baggage conditions with the provider before booking.",
    },
  ];
}

export async function searchSelfServiceFlights(
  criteria: FlightSearchCriteria,
  config: SelfServiceConfig,
): Promise<FlightSearchResponse> {
  const token = await getSelfServiceAccessToken(config);
  const query = new URLSearchParams({
    originLocationCode: criteria.originCode,
    destinationLocationCode: criteria.destinationCode,
    departureDate: criteria.departureDate,
    adults: String(criteria.adults),
    travelClass: criteria.cabinClass,
    currencyCode: criteria.currency,
    max: "30",
  });
  if (criteria.returnDate) {
    query.set("returnDate", criteria.returnDate);
  }
  if (criteria.children > 0) {
    query.set("children", String(criteria.children));
  }

  const response = await fetchWithTimeout(
    `${config.baseUrl}/v2/shopping/flight-offers?${query.toString()}`,
    { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.amadeus+json" } },
  );
  const payload = await expectJson<SelfServiceResponse>(response);
  const carriers = payload.dictionaries?.carriers ?? {};

  const offers = (payload.data ?? []).map((offer): FlightOffer => {
    const traveler = offer.travelerPricings?.[0];
    const fareDetails = traveler?.fareDetailsBySegment ?? [];
    const itineraries = offer.itineraries.map((itinerary) => {
      const segments = itinerary.segments.map((segment, segmentIndex): FlightSegment => {
        const details =
          fareDetails.find((item) => item.segmentId === segment.id) ?? fareDetails[segmentIndex];
        const operatingAirline = segment.operating?.carrierCode;
        return {
          id: segment.id ?? `${offer.id}-${segmentIndex}`,
          marketingAirline: segment.carrierCode,
          marketingAirlineName: carriers[segment.carrierCode] ?? getAirlineName(segment.carrierCode),
          operatingAirline,
          operatingAirlineName: operatingAirline
            ? carriers[operatingAirline] ?? getAirlineName(operatingAirline)
            : undefined,
          flightNumber: segment.number,
          aircraft: segment.aircraft?.code,
          departure: mapEndpoint(segment.departure),
          arrival: mapEndpoint(segment.arrival),
          departureTime: segment.departure.at,
          arrivalTime: segment.arrival.at,
          durationMinutes: parseDurationMinutes(segment.duration),
          cabinClass: details?.cabin ?? criteria.cabinClass,
          bookingCode: details?.bookingClass,
          fareFamily: details?.fareFamily,
        };
      });
      return {
        durationMinutes: parseDurationMinutes(itinerary.duration),
        segments,
        checkedBags: Array.from(new Set(fareDetails.flatMap((details) =>
          (details.includedCheckedBags ?? []).map(mapBag),
        ))),
      };
    });
    const segments = itineraries.flatMap((itinerary) => itinerary.segments);
    const firstSegment = segments[0];
    const airlineCode = offer.validatingAirlineCodes?.[0] ?? firstSegment?.marketingAirline ?? "XX";
    const bags = Array.from(new Set(fareDetails.flatMap((details) =>
      (details.includedCheckedBags ?? []).map(mapBag),
    )));

    return {
      id: offer.id,
      merchantCode: airlineCode,
      airlineCode,
      airlineName: carriers[airlineCode] ?? getAirlineName(airlineCode),
      price: {
        total: Number(offer.price.total),
        currency: offer.price.currency,
        perAdult: traveler?.price?.total ? Number(traveler.price.total) : undefined,
      },
      itineraries,
      cabinClass: firstSegment?.cabinClass ?? criteria.cabinClass,
      baggage: bags.length > 0 ? bags : ["Baggage conditions available before booking"],
      fareRules: generalFareRules(),
      co2EmissionsKg: estimateSegmentsEmissionsKg(segments),
      bookingUrl: createBookingSearchUrl(criteria),
      seatsRemaining: offer.numberOfBookableSeats,
    };
  });

  return {
    offers: offers.sort((a, b) => a.price.total - b.price.total).slice(0, 36),
    source: "self-service",
  };
}
