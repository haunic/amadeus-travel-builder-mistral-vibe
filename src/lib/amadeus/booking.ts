import type { FlightSearchCriteria } from "../types";

export function createBookingSearchUrl(criteria: FlightSearchCriteria): string {
  const trip = criteria.returnDate
    ? `${criteria.departureDate} through ${criteria.returnDate}`
    : criteria.departureDate;
  const query = `Flights from ${criteria.originCode} to ${criteria.destinationCode} on ${trip} for ${criteria.adults + criteria.children} passengers in ${criteria.cabinClass.replace("_", " ").toLowerCase()}`;
  return `https://www.google.com/travel/flights?hl=en&q=${encodeURIComponent(query)}`;
}
