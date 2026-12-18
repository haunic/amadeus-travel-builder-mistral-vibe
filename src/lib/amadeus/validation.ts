import type { CabinClass, FlightSearchCriteria, LocationType, TripType } from "../types";

export type ValidationResult =
  | { success: true; data: FlightSearchCriteria }
  | { success: false; error: string };

const cabinClasses: CabinClass[] = ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"];
const locationTypes: LocationType[] = ["AIRPORT", "CITY"];
const tripTypes: TripType[] = ["one-way", "round-trip"];

function isDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseInteger(value: string | null, fallback: number): number | null {
  if (value === null || value === "") {
    return fallback;
  }
  if (!/^\d+$/.test(value)) {
    return null;
  }
  return Number(value);
}

export function parseFlightSearchCriteria(
  params: URLSearchParams,
  today = new Date().toISOString().slice(0, 10),
): ValidationResult {
  const originCode = params.get("origin")?.toUpperCase() ?? "";
  const destinationCode = params.get("destination")?.toUpperCase() ?? "";
  const originType = (params.get("originType") ?? "AIRPORT") as LocationType;
  const destinationType = (params.get("destinationType") ?? "AIRPORT") as LocationType;
  const departureDate = params.get("departureDate") ?? "";
  const returnDate = params.get("returnDate");
  const tripType = (params.get("tripType") ?? "round-trip") as TripType;
  const cabinClass = (params.get("cabinClass") ?? "ECONOMY") as CabinClass;
  const currency = (params.get("currency") ?? "USD").toUpperCase();
  const adults = parseInteger(params.get("adults"), 1);
  const children = parseInteger(params.get("children"), 0);

  if (!/^[A-Z]{3}$/.test(originCode) || !/^[A-Z]{3}$/.test(destinationCode)) {
    return { success: false, error: "Origin and destination must be valid three-letter IATA codes." };
  }
  if (originCode === destinationCode) {
    return { success: false, error: "Origin and destination must be different." };
  }
  if (!locationTypes.includes(originType) || !locationTypes.includes(destinationType)) {
    return { success: false, error: "Invalid location type." };
  }
  if (!tripTypes.includes(tripType)) {
    return { success: false, error: "Invalid trip type." };
  }
  if (!cabinClasses.includes(cabinClass)) {
    return { success: false, error: "Invalid cabin class." };
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { success: false, error: "Currency must be a three-letter ISO code." };
  }
  if (!isDateString(departureDate) || departureDate < today) {
    return { success: false, error: "Departure date must be today or a valid future date." };
  }
  if (tripType === "round-trip") {
    if (!returnDate || !isDateString(returnDate) || returnDate < departureDate) {
      return { success: false, error: "Return date must be on or after the departure date." };
    }
  }
  if (adults === null || children === null || adults < 1 || adults > 9 || children < 0 || children > 8) {
    return { success: false, error: "Passenger counts are invalid." };
  }
  if (adults + children > 9) {
    return { success: false, error: "A maximum of 9 passengers can be searched at once." };
  }

  return {
    success: true,
    data: {
      originCode,
      destinationCode,
      originType,
      destinationType,
      departureDate,
      returnDate: tripType === "round-trip" ? returnDate : null,
      tripType,
      adults,
      children,
      cabinClass,
      currency,
    },
  };
}
