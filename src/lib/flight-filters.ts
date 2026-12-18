import {
  getOfferAirlines,
  getOfferArrival,
  getOfferDeparture,
  getOfferDuration,
  getOfferStops,
} from "./format.ts";
import type { FlightFilters, FlightOffer, SortMode, TimeWindow } from "./types";

function getHour(value: string): number {
  const match = value.match(/T(\d{2}):/);
  return match ? Number(match[1]) : -1;
}

function matchesWindow(value: string, window: TimeWindow): boolean {
  if (window === "any") {
    return true;
  }
  const hour = getHour(value);
  if (hour < 0) {
    return false;
  }
  if (window === "early") {
    return hour >= 0 && hour < 6;
  }
  if (window === "morning") {
    return hour >= 6 && hour < 12;
  }
  if (window === "afternoon") {
    return hour >= 12 && hour < 18;
  }
  return hour >= 18 && hour <= 23;
}

function normalize(value: number, min: number, max: number): number {
  return max === min ? 0 : (value - min) / (max - min);
}

export function filterAndSortOffers(
  offers: FlightOffer[],
  filters: FlightFilters,
  sort: SortMode,
): FlightOffer[] {
  const filtered = offers.filter((offer) => {
    const stops = getOfferStops(offer);
    if (filters.stops === "direct" && stops !== 0) {
      return false;
    }
    if (filters.stops === "one" && stops !== 1) {
      return false;
    }
    if (filters.stops === "two-plus" && stops < 2) {
      return false;
    }
    if (offer.price.total < filters.minPrice || offer.price.total > filters.maxPrice) {
      return false;
    }
    const airlines = getOfferAirlines(offer);
    if (
      filters.airlines.length > 0 &&
      !filters.airlines.some((airline) => airlines.includes(airline))
    ) {
      return false;
    }
    return (
      matchesWindow(getOfferDeparture(offer), filters.departureWindow) &&
      matchesWindow(getOfferArrival(offer), filters.arrivalWindow)
    );
  });

  if (sort === "cheapest") {
    return filtered.sort((a, b) => a.price.total - b.price.total);
  }
  if (sort === "fastest") {
    return filtered.sort((a, b) => getOfferDuration(a) - getOfferDuration(b));
  }

  const prices = offers.map((offer) => offer.price.total);
  const durations = offers.map(getOfferDuration);
  const stops = offers.map(getOfferStops);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);
  const minStops = Math.min(...stops);
  const maxStops = Math.max(...stops);

  return filtered.sort((a, b) => {
    const score = (offer: FlightOffer) =>
      normalize(offer.price.total, minPrice, maxPrice) * 0.5 +
      normalize(getOfferDuration(offer), minDuration, maxDuration) * 0.35 +
      normalize(getOfferStops(offer), minStops, maxStops) * 0.15;
    return score(a) - score(b);
  });
}
