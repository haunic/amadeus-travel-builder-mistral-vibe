import assert from "node:assert/strict";
import test from "node:test";
import { searchAirports } from "../src/lib/airports.ts";

test("exact IATA codes rank first regardless of letter case", () => {
  for (const code of ["JFK", "LHR", "SFO", "NRT"]) {
    const results = searchAirports(code);
    assert.equal(results[0]?.iataCode, code);
    assert.equal(results[0]?.subType, "AIRPORT");
  }
  assert.equal(searchAirports("jfk")[0]?.iataCode, "JFK");
});

test("city and airport names still produce coordinate-rich suggestions", () => {
  const london = searchAirports("London");
  assert.ok(london.some((location) => location.iataCode === "LHR"));
  assert.ok(london.some((location) => location.iataCode === "LGW"));
  assert.ok(london.every((location) =>
    Number.isFinite(location.latitude) && Number.isFinite(location.longitude),
  ));

  const tokyo = searchAirports("Tokyo");
  assert.ok(tokyo.some((location) => location.iataCode === "HND"));
  assert.ok(tokyo.some((location) => location.iataCode === "NRT"));
});
