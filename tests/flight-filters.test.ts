import assert from "node:assert/strict";
import test from "node:test";
import { filterAndSortOffers } from "../src/lib/flight-filters.ts";
import type { FlightFilters, FlightOffer, FlightSegment } from "../src/lib/types.ts";

function segment(id: string, airline: string, departureTime: string, arrivalTime: string): FlightSegment {
  return {
    id,
    marketingAirline: airline,
    marketingAirlineName: airline === "AA" ? "American Airlines" : "British Airways",
    flightNumber: "100",
    departure: { iataCode: "JFK", coordinates: null },
    arrival: { iataCode: "LHR", coordinates: null },
    departureTime,
    arrivalTime,
    durationMinutes: 60,
    cabinClass: "ECONOMY",
  };
}

function offer(
  id: string,
  price: number,
  duration: number,
  stops: number,
  airline = "BA",
  departureHour = 8,
  arrivalHour = 16,
): FlightOffer {
  const pad = (value: number) => value.toString().padStart(2, "0");
  const segments = Array.from({ length: stops + 1 }, (_, index) => segment(
    `${id}-${index}`,
    airline,
    index === 0 ? `2027-01-01T${pad(departureHour)}:00:00Z` : "2027-01-01T12:00:00Z",
    index === stops ? `2027-01-01T${pad(arrivalHour)}:00:00Z` : "2027-01-01T13:00:00Z",
  ));
  return {
    id,
    merchantCode: airline,
    airlineCode: airline,
    airlineName: airline === "AA" ? "American Airlines" : "British Airways",
    price: { total: price, currency: "USD" },
    itineraries: [{ durationMinutes: duration, segments, checkedBags: [] }],
    cabinClass: "ECONOMY",
    baggage: [],
    fareRules: [],
    co2EmissionsKg: null,
    bookingUrl: null,
  };
}

const filters: FlightFilters = {
  stops: "all",
  airlines: [],
  minPrice: 0,
  maxPrice: 1000,
  departureWindow: "any",
  arrivalWindow: "any",
};

const offers = [
  offer("balanced", 500, 300, 1),
  offer("cheap", 300, 400, 0, "AA", 20, 23),
  offer("fast", 400, 200, 2),
];

test("cheapest and fastest sorting use price and total duration", () => {
  assert.deepEqual(
    filterAndSortOffers(offers, filters, "cheapest").map((item) => item.id),
    ["cheap", "fast", "balanced"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, filters, "fastest").map((item) => item.id),
    ["fast", "balanced", "cheap"],
  );
  assert.equal(filterAndSortOffers(offers, filters, "best").length, 3);
});

test("stop, airline, price, and time filters compose", () => {
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, stops: "direct" }, "best").map((item) => item.id),
    ["cheap"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, stops: "two-plus" }, "best").map((item) => item.id),
    ["fast"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, airlines: ["AA"] }, "best").map((item) => item.id),
    ["cheap"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, minPrice: 350, maxPrice: 450 }, "best").map((item) => item.id),
    ["fast"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, departureWindow: "evening" }, "best").map((item) => item.id),
    ["cheap"],
  );
  assert.deepEqual(
    filterAndSortOffers(offers, { ...filters, arrivalWindow: "morning" }, "best").map((item) => item.id),
    [],
  );
});
