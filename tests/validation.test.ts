import assert from "node:assert/strict";
import test from "node:test";
import { parseFlightSearchCriteria } from "../src/lib/amadeus/validation.ts";

function validParams(): URLSearchParams {
  return new URLSearchParams({
    origin: "JFK",
    destination: "LHR",
    originType: "AIRPORT",
    destinationType: "AIRPORT",
    departureDate: "2026-06-10",
    returnDate: "2026-06-20",
    tripType: "round-trip",
    adults: "2",
    children: "1",
    cabinClass: "ECONOMY",
    currency: "USD",
  });
}

test("valid round-trip criteria are normalized", () => {
  const result = parseFlightSearchCriteria(validParams(), "2026-01-01");
  assert(result.success);
  assert.equal(result.data.originCode, "JFK");
  assert.equal(result.data.returnDate, "2026-06-20");
  assert.equal(result.data.adults + result.data.children, 3);
});

test("one-way searches do not require a return date", () => {
  const params = validParams();
  params.set("tripType", "one-way");
  params.delete("returnDate");
  const result = parseFlightSearchCriteria(params, "2026-01-01");
  assert(result.success);
  assert.equal(result.data.returnDate, null);
});

test("invalid routes, dates, cabins, and passenger counts are rejected", () => {
  const sameAirport = validParams();
  sameAirport.set("destination", "JFK");
  assert.equal(parseFlightSearchCriteria(sameAirport, "2026-01-01").success, false);

  const pastDate = validParams();
  pastDate.set("departureDate", "2025-12-31");
  assert.equal(parseFlightSearchCriteria(pastDate, "2026-01-01").success, false);

  const invalidReturn = validParams();
  invalidReturn.set("returnDate", "2026-06-01");
  assert.equal(parseFlightSearchCriteria(invalidReturn, "2026-01-01").success, false);

  const invalidCabin = validParams();
  invalidCabin.set("cabinClass", "SPACE");
  assert.equal(parseFlightSearchCriteria(invalidCabin, "2026-01-01").success, false);

  const tooManyPassengers = validParams();
  tooManyPassengers.set("adults", "9");
  tooManyPassengers.set("children", "1");
  assert.equal(parseFlightSearchCriteria(tooManyPassengers, "2026-01-01").success, false);
});
