import { getAirport, searchAirports } from "../airports";
import { titleCaseName } from "../airlines";
import { estimateSegmentsEmissionsKg } from "../geo";
import type {
  DataSource,
  FlightEndpoint,
  FlightOffer,
  Location,
  LocationType,
} from "../types";
import { getSelfServiceConfig, getTravelBuilderConfig } from "./config";
import { expectJson, fetchWithTimeout } from "./http";
import { getSelfServiceAccessToken } from "./self-service-auth";

interface AmadeusLocation {
  id: string;
  subType: LocationType;
  name: string;
  iataCode: string;
  geoCode?: {
    latitude?: number;
    longitude?: number;
  };
  address?: {
    cityName?: string;
    countryName?: string;
    countryCode?: string;
  };
}

interface LocationResponse {
  data: AmadeusLocation[];
}

const resolutionCache = new Map<string, Promise<Location | null>>();

export function normalizeLocationKeyword(query: string): string {
  return query
    .split(",")[0]
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[øØ]/g, "o")
    .replace(/[æÆ]/g, "ae")
    .replace(/[^A-Za-z0-9 '"()/:.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
}

function mapLocation(record: AmadeusLocation): Location | null {
  const latitude = record.geoCode?.latitude;
  const longitude = record.geoCode?.longitude;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !/^[A-Z]{3}$/.test(record.iataCode)
  ) {
    return null;
  }
  return {
    id: record.id,
    iataCode: record.iataCode,
    name: titleCaseName(record.name),
    city: titleCaseName(record.address?.cityName || record.name),
    country: titleCaseName(record.address?.countryName || record.address?.countryCode || ""),
    subType: record.subType,
    latitude,
    longitude,
  };
}

export async function searchRemoteLocations(
  query: string,
  source: Exclude<DataSource, "mock">,
): Promise<Location[]> {
  const keyword = normalizeLocationKeyword(query);
  if (!keyword) {
    return [];
  }

  const travelBuilder = source === "travel-builder" ? getTravelBuilderConfig() : null;
  const selfService = source === "self-service" ? getSelfServiceConfig() : null;
  if (!travelBuilder && !selfService) {
    return searchAirports(keyword);
  }

  const baseUrl = travelBuilder?.baseUrl ?? selfService?.baseUrl;
  if (!baseUrl) {
    return [];
  }
  const headers: HeadersInit = travelBuilder
    ? { "X-API-Key": travelBuilder.apiKey }
    : { Authorization: `Bearer ${await getSelfServiceAccessToken(selfService!)}` };
  const url = `${baseUrl}/v1/reference-data/locations?subType=AIRPORT,CITY&keyword=${encodeURIComponent(keyword)}&view=FULL&page%5Blimit%5D=8`;
  const response = await fetchWithTimeout(url, { headers });
  const payload = await expectJson<LocationResponse>(response);
  return payload.data
    .map(mapLocation)
    .filter((location): location is Location => location !== null)
    .slice(0, 8);
}

export function searchMockLocations(query: string): Location[] {
  return searchAirports(normalizeLocationKeyword(query));
}

function resolveAirport(
  iataCode: string,
  source: Exclude<DataSource, "mock">,
): Promise<Location | null> {
  const local = getAirport(iataCode);
  if (local) {
    return Promise.resolve(local);
  }
  const key = `${source}:${iataCode}`;
  const cached = resolutionCache.get(key);
  if (cached) {
    return cached;
  }

  const request = searchRemoteLocations(iataCode, source)
    .then(
      (locations) =>
        locations.find(
          (location) => location.iataCode === iataCode && location.subType === "AIRPORT",
        ) ?? null,
    )
    .catch(() => {
      resolutionCache.delete(key);
      return null;
    });
  resolutionCache.set(key, request);
  return request;
}

function enrichEndpoint(endpoint: FlightEndpoint, locations: Map<string, Location>): FlightEndpoint {
  const location = locations.get(endpoint.iataCode);
  if (!location) {
    return endpoint;
  }
  return {
    ...endpoint,
    name: endpoint.name ?? location.name,
    city: endpoint.city ?? location.city,
    coordinates: {
      latitude: location.latitude,
      longitude: location.longitude,
    },
  };
}

export async function hydrateOfferCoordinates(
  offers: FlightOffer[],
  source: DataSource,
): Promise<FlightOffer[]> {
  if (source === "mock") {
    return offers;
  }
  const codes = Array.from(
    new Set(
      offers.flatMap((offer) =>
        offer.itineraries.flatMap((itinerary) =>
          itinerary.segments.flatMap((segment) => [
            segment.departure.iataCode,
            segment.arrival.iataCode,
          ]),
        ),
      ),
    ),
  )
    .filter((code) => !getAirport(code))
    .slice(0, 16);
  const locations = new Map<string, Location>();

  for (let index = 0; index < codes.length; index += 4) {
    const batch = codes.slice(index, index + 4);
    const resolved = await Promise.all(batch.map((code) => resolveAirport(code, source)));
    resolved.forEach((location, batchIndex) => {
      if (location) {
        locations.set(batch[batchIndex], location);
      }
    });
  }

  for (const airport of offers.flatMap((offer) =>
    offer.itineraries.flatMap((itinerary) =>
      itinerary.segments.flatMap((segment) => [segment.departure, segment.arrival]),
    ),
  )) {
    const local = getAirport(airport.iataCode);
    if (local) {
      locations.set(airport.iataCode, local);
    }
  }

  return offers.map((offer) => {
    const itineraries = offer.itineraries.map((itinerary) => ({
      ...itinerary,
      segments: itinerary.segments.map((segment) => ({
        ...segment,
        departure: enrichEndpoint(segment.departure, locations),
        arrival: enrichEndpoint(segment.arrival, locations),
      })),
    }));
    const segments = itineraries.flatMap((itinerary) => itinerary.segments);
    return {
      ...offer,
      itineraries,
      co2EmissionsKg: estimateSegmentsEmissionsKg(segments),
    };
  });
}
