import type { FlightOffer, FlightItinerary } from "./types";

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);
  if (hours === 0) {
    return `${remainingMinutes}m`;
  }
  return `${hours}h ${remainingMinutes.toString().padStart(2, "0")}m`;
}

export function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatLocalTime(value: string): string {
  const match = value.match(/T(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : value;
}

export function formatLocalDate(value: string): string {
  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return datePart;
  }
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatCoordinates(latitude: number, longitude: number): string {
  const lat = `${Math.abs(latitude).toFixed(2)}° ${latitude >= 0 ? "N" : "S"}`;
  const lng = `${Math.abs(longitude).toFixed(2)}° ${longitude >= 0 ? "E" : "W"}`;
  return `${lat} / ${lng}`;
}

export function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getItineraryStops(itinerary: FlightItinerary): number {
  return Math.max(0, itinerary.segments.length - 1);
}

export function getOfferStops(offer: FlightOffer): number {
  return Math.max(...offer.itineraries.map(getItineraryStops), 0);
}

export function getOfferDuration(offer: FlightOffer): number {
  return offer.itineraries.reduce((total, itinerary) => total + itinerary.durationMinutes, 0);
}

export function getOfferAirlines(offer: FlightOffer): string[] {
  return Array.from(
    new Set(
      offer.itineraries.flatMap((itinerary) =>
        itinerary.segments.map((segment) => segment.marketingAirline),
      ),
    ),
  );
}

export function getOfferDeparture(offer: FlightOffer) {
  return offer.itineraries[0]?.segments[0]?.departureTime ?? "";
}

export function getOfferArrival(offer: FlightOffer) {
  const itineraries = offer.itineraries;
  const lastItinerary = itineraries[itineraries.length - 1];
  const segments = lastItinerary?.segments ?? [];
  return segments[segments.length - 1]?.arrivalTime ?? "";
}
