export type TripType = "one-way" | "round-trip";
export type LocationType = "AIRPORT" | "CITY";
export type CabinClass = "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
export type DataSource = "travel-builder" | "self-service" | "mock";
export type SortMode = "best" | "cheapest" | "fastest";
export type StopsFilter = "all" | "direct" | "one" | "two-plus";
export type TimeWindow = "any" | "early" | "morning" | "afternoon" | "evening";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Location extends Coordinates {
  id: string;
  iataCode: string;
  name: string;
  city: string;
  country: string;
  subType: LocationType;
}

export interface FlightSearchCriteria {
  originCode: string;
  destinationCode: string;
  originType: LocationType;
  destinationType: LocationType;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  adults: number;
  children: number;
  cabinClass: CabinClass;
  currency: string;
}

export interface FlightEndpoint {
  iataCode: string;
  terminal?: string;
  name?: string;
  city?: string;
  coordinates: Coordinates | null;
}

export interface FlightSegment {
  id: string;
  marketingAirline: string;
  marketingAirlineName: string;
  operatingAirline?: string;
  operatingAirlineName?: string;
  flightNumber: string;
  aircraft?: string;
  departure: FlightEndpoint;
  arrival: FlightEndpoint;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  cabinClass: CabinClass;
  bookingCode?: string;
  fareFamily?: string;
}

export interface FlightItinerary {
  durationMinutes: number;
  segments: FlightSegment[];
  checkedBags: string[];
}

export interface FareRule {
  type: "change" | "refund" | "general";
  description: string;
}

export interface FlightOffer {
  id: string;
  merchantCode: string;
  airlineCode: string;
  airlineName: string;
  price: {
    total: number;
    currency: string;
    perAdult?: number;
  };
  itineraries: FlightItinerary[];
  cabinClass: CabinClass;
  baggage: string[];
  fareRules: FareRule[];
  co2EmissionsKg: number | null;
  bookingUrl: string | null;
  seatsRemaining?: number;
}

export interface FlightSearchResponse {
  offers: FlightOffer[];
  source: DataSource;
  requestId?: string;
}

export interface LocationSearchResponse {
  locations: Location[];
  source: DataSource;
}

export interface SearchFormState {
  tripType: TripType;
  origin: Location | null;
  destination: Location | null;
  departureDate: string;
  returnDate: string;
  adults: number;
  children: number;
  cabinClass: CabinClass;
}

export interface FlightFilters {
  stops: StopsFilter;
  airlines: string[];
  minPrice: number;
  maxPrice: number;
  departureWindow: TimeWindow;
  arrivalWindow: TimeWindow;
}
