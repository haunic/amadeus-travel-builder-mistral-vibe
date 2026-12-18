import type {
  FlightSearchCriteria,
  FlightSearchResponse,
  LocationSearchResponse,
} from "../types";
import { getSelfServiceConfig, getTravelBuilderConfig } from "./config";
import {
  hydrateOfferCoordinates,
  searchMockLocations,
  searchRemoteLocations,
} from "./locations";
import { createMockOffers } from "./mock";
import { searchSelfServiceFlights } from "./self-service";
import { searchTravelBuilderFlights } from "./travel-builder";

export async function searchLocations(query: string): Promise<LocationSearchResponse> {
  const travelBuilder = getTravelBuilderConfig();
  if (travelBuilder) {
    return {
      locations: await searchRemoteLocations(query, "travel-builder"),
      source: "travel-builder",
    };
  }
  const selfService = getSelfServiceConfig();
  if (selfService) {
    return {
      locations: await searchRemoteLocations(query, "self-service"),
      source: "self-service",
    };
  }
  return { locations: searchMockLocations(query), source: "mock" };
}

export async function searchFlights(
  criteria: FlightSearchCriteria,
): Promise<FlightSearchResponse> {
  const travelBuilder = getTravelBuilderConfig();
  if (travelBuilder) {
    const result = await searchTravelBuilderFlights(criteria, travelBuilder);
    const offers = result.offers.filter((offer) =>
      offer.itineraries.length > 0 && offer.itineraries.every((itinerary) => itinerary.segments.length > 0),
    );
    return {
      ...result,
      offers: await hydrateOfferCoordinates(offers, "travel-builder"),
    };
  }

  const selfService = getSelfServiceConfig();
  if (selfService) {
    const result = await searchSelfServiceFlights(criteria, selfService);
    const offers = result.offers.filter((offer) =>
      offer.itineraries.length > 0 && offer.itineraries.every((itinerary) => itinerary.segments.length > 0),
    );
    return {
      ...result,
      offers: await hydrateOfferCoordinates(offers, "self-service"),
    };
  }

  return { offers: createMockOffers(criteria), source: "mock" };
}
