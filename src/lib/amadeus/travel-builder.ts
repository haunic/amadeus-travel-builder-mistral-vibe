import { getAirlineName, titleCaseName } from "../airlines";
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
import type { TravelBuilderConfig } from "./config";
import { parseDurationMinutes } from "./duration";
import { expectJson, fetchWithTimeout } from "./http";

interface TravelBuilderEndpoint {
  airport: string;
  terminal?: string;
}

interface BookingInfo {
  travel_class: CabinClass;
  booking_code?: string;
  fare_family?: string;
  seats_remaining?: number;
}

interface TravelBuilderFlight {
  marketing_airline: string;
  operating_airline?: string;
  operating_airline_type?: "IATA" | "FREE_TEXT";
  flight_number: string;
  origin: TravelBuilderEndpoint;
  destination: TravelBuilderEndpoint;
  departs_at: string;
  arrives_at: string;
  duration: string;
  aircraft?: string;
  booking_infos?: BookingInfo[];
}

interface CheckedBag {
  type: "piece" | "weight";
  quantity?: number;
  weight_amount?: number;
  weight_unit?: "KG" | "LB";
}

interface Penalty {
  allowed_before_departure: boolean;
  amount_per_passenger?: number;
  currency?: string;
}

interface FareCondition {
  type: "change" | "refund";
  is_data_available?: boolean;
  penalties?: Penalty[];
}

interface TravelBuilderBound {
  duration: string;
  flights: TravelBuilderFlight[];
  included_checked_bags?: CheckedBag[];
}

interface TravelBuilderResult {
  bounds: TravelBuilderBound[];
  merchant: string;
  deep_link?: string;
  fare: {
    currency: string;
    itinerary_price: { total_fare: number };
    price_per_adult?: { total_fare: number };
    restrictions?: { conditions?: FareCondition[] };
  };
}

interface TravelBuilderResponse {
  request_id: string;
  results?: TravelBuilderResult[];
}

interface AirlineResponse {
  data?: {
    iataCode?: string;
    icaoCode?: string;
    businessName: string;
    commonName?: string;
  }[];
}

function mapEndpoint(endpoint: TravelBuilderEndpoint): FlightEndpoint {
  const airport = getAirport(endpoint.airport);
  return {
    iataCode: endpoint.airport,
    terminal: endpoint.terminal,
    name: airport?.name,
    city: airport?.city,
    coordinates: airport
      ? { latitude: airport.latitude, longitude: airport.longitude }
      : null,
  };
}

function mapBag(bag: CheckedBag): string {
  if (bag.type === "piece") {
    const quantity = bag.quantity ?? 1;
    return `${quantity} checked bag${quantity === 1 ? "" : "s"}`;
  }
  return `${bag.weight_amount ?? "Included"} ${bag.weight_unit ?? "KG"} checked bag`;
}

function mapFareRules(result: TravelBuilderResult): FareRule[] {
  const conditions = result.fare.restrictions?.conditions ?? [];
  if (conditions.length === 0) {
    return [
      {
        type: "general",
        description: "Review change and refund conditions on the merchant's site before booking.",
      },
    ];
  }

  return conditions.map((condition) => {
    const label = condition.type === "change" ? "Changes" : "Refunds";
    if (condition.is_data_available === false) {
      return {
        type: condition.type,
        description: `${label} conditions are unavailable for this fare.`,
      };
    }
    const penalty = condition.penalties?.[0];
    if (!penalty) {
      return {
        type: condition.type,
        description: `${label} are subject to the merchant's fare conditions.`,
      };
    }
    if (!penalty.allowed_before_departure) {
      return {
        type: condition.type,
        description: `${label} are not permitted before departure.`,
      };
    }
    const fee = typeof penalty.amount_per_passenger === "number"
      ? ` A fee of up to ${penalty.amount_per_passenger} ${penalty.currency ?? result.fare.currency} per passenger applies.`
      : "";
    return {
      type: condition.type,
      description: `${label} are permitted before departure.${fee}`,
    };
  });
}

async function lookupAirlineNames(
  codes: string[],
  config: TravelBuilderConfig,
): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  const uniqueCodes = Array.from(new Set(codes.filter(Boolean)));
  for (let index = 0; index < uniqueCodes.length; index += 30) {
    const batch = uniqueCodes.slice(index, index + 30);
    const response = await fetchWithTimeout(
      `${config.baseUrl}/v1/reference-data/airlines?airlineCodes=${encodeURIComponent(batch.join(","))}`,
      { headers: { "X-API-Key": config.apiKey } },
    );
    const payload = await expectJson<AirlineResponse>(response);
    for (const airline of payload.data ?? []) {
      if (airline.businessName === "UNDEFINED") {
        continue;
      }
      const name = titleCaseName(airline.commonName || airline.businessName);
      if (airline.iataCode) {
        names.set(airline.iataCode, name);
      }
      if (airline.icaoCode) {
        names.set(airline.icaoCode, name);
      }
    }
  }
  return names;
}

export async function searchTravelBuilderFlights(
  criteria: FlightSearchCriteria,
  config: TravelBuilderConfig,
): Promise<FlightSearchResponse> {
  const origin = `${criteria.originCode}${criteria.originType === "AIRPORT" ? "+" : ""}`;
  const destination = `${criteria.destinationCode}${criteria.destinationType === "AIRPORT" ? "+" : ""}`;
  const roundTrip = criteria.tripType === "round-trip" && criteria.returnDate;
  const query = new URLSearchParams({
    origins: roundTrip ? `${origin},${destination}` : origin,
    destinations: roundTrip ? `${destination},${origin}` : destination,
    dates: roundTrip ? `${criteria.departureDate},${criteria.returnDate}` : criteria.departureDate,
    locale: "en-US",
    flow: "NETWORK",
    adults: String(criteria.adults),
    children: String(criteria.children),
    travel_class: criteria.cabinClass,
    currency: criteria.currency,
    number_of_results: "4",
    preferred_landing_page: "search_results",
    platform: "web",
  });
  const url = `${config.baseUrl}/api/v3/search/?${query.toString()}`;
  const request = () => fetchWithTimeout(url, {
    headers: { "X-API-Key": config.apiKey, Accept: "application/json" },
  }, 20000);

  let response = await request();
  if (response.status >= 500 && response.status < 600) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    response = await request();
  }
  const payload = await expectJson<TravelBuilderResponse>(response);

  const offers = (payload.results ?? []).map((result, offerIndex): FlightOffer => {
    const itineraries = result.bounds.map((bound, boundIndex) => {
      const segments = bound.flights.map((flight, segmentIndex): FlightSegment => {
        const booking = flight.booking_infos?.[0];
        const operatingAirline = flight.operating_airline_type === "IATA"
          ? flight.operating_airline
          : undefined;
        return {
          id: `${offerIndex}-${boundIndex}-${segmentIndex}`,
          marketingAirline: flight.marketing_airline,
          marketingAirlineName: getAirlineName(flight.marketing_airline),
          operatingAirline,
          operatingAirlineName: operatingAirline ? getAirlineName(operatingAirline) : undefined,
          flightNumber: flight.flight_number,
          aircraft: flight.aircraft,
          departure: mapEndpoint(flight.origin),
          arrival: mapEndpoint(flight.destination),
          departureTime: flight.departs_at,
          arrivalTime: flight.arrives_at,
          durationMinutes: parseDurationMinutes(flight.duration),
          cabinClass: booking?.travel_class ?? criteria.cabinClass,
          bookingCode: booking?.booking_code,
          fareFamily: booking?.fare_family,
        };
      });
      return {
        durationMinutes: parseDurationMinutes(bound.duration),
        segments,
        checkedBags: (bound.included_checked_bags ?? []).map(mapBag),
      };
    });
    const segments = itineraries.flatMap((itinerary) => itinerary.segments);
    const firstSegment = segments[0];
    const airlineCode = firstSegment?.marketingAirline ?? result.merchant;
    const bags = Array.from(new Set(itineraries.flatMap((itinerary) => itinerary.checkedBags)));
    const seatsRemaining = result.bounds[0]?.flights[0]?.booking_infos?.[0]?.seats_remaining;

    return {
      id: `${payload.request_id}-${offerIndex}`,
      merchantCode: result.merchant,
      airlineCode,
      airlineName: getAirlineName(airlineCode),
      price: {
        total: result.fare.itinerary_price.total_fare,
        currency: result.fare.currency,
        perAdult: result.fare.price_per_adult?.total_fare,
      },
      itineraries,
      cabinClass: firstSegment?.cabinClass ?? criteria.cabinClass,
      baggage: bags.length > 0 ? bags : ["Baggage conditions available on the merchant's site"],
      fareRules: mapFareRules(result),
      co2EmissionsKg: estimateSegmentsEmissionsKg(segments),
      bookingUrl: result.deep_link ?? null,
      seatsRemaining,
    };
  });

  const airlineCodes = offers.flatMap((offer) => [
    offer.merchantCode,
    offer.airlineCode,
    ...offer.itineraries.flatMap((itinerary) =>
      itinerary.segments.flatMap((segment) => [
        segment.marketingAirline,
        segment.operatingAirline ?? "",
      ]),
    ),
  ]);
  const airlineNames = await lookupAirlineNames(airlineCodes, config).catch(() => new Map<string, string>());
  const namedOffers = offers.map((offer) => ({
    ...offer,
    airlineName: airlineNames.get(offer.airlineCode) ?? offer.airlineName,
    itineraries: offer.itineraries.map((itinerary) => ({
      ...itinerary,
      segments: itinerary.segments.map((segment) => ({
        ...segment,
        marketingAirlineName:
          airlineNames.get(segment.marketingAirline) ?? segment.marketingAirlineName,
        operatingAirlineName: segment.operatingAirline
          ? airlineNames.get(segment.operatingAirline) ?? segment.operatingAirlineName
          : undefined,
      })),
    })),
  }));

  return {
    offers: namedOffers.sort((a, b) => a.price.total - b.price.total).slice(0, 36),
    source: "travel-builder",
    requestId: payload.request_id,
  };
}
