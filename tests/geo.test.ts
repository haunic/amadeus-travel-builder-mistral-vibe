import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateSegmentsEmissionsKg,
  haversineDistanceKm,
  latLngToVector3,
} from "../src/lib/geo.ts";

test("latLngToVector3 maps the equator and poles onto the sphere", () => {
  const equator = latLngToVector3(0, 0, 2);
  assert.ok(Math.abs(equator[0] - 2) < 1e-10);
  assert.ok(Math.abs(equator[1]) < 1e-10);
  assert.ok(Math.abs(equator[2]) < 1e-10);

  const pole = latLngToVector3(90, 0, 2);
  assert.ok(Math.abs(pole[0]) < 1e-10);
  assert.ok(Math.abs(pole[1] - 2) < 1e-10);
  assert.ok(Math.abs(pole[2]) < 1e-10);
});

test("haversineDistanceKm calculates one degree at the equator", () => {
  const distance = haversineDistanceKm(
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 1 },
  );
  assert.ok(Math.abs(distance - 111.195) < 0.01);
});

test("emissions estimates use segment distance and reject missing coordinates", () => {
  const emissions = estimateSegmentsEmissionsKg([{
    departure: { iataCode: "AAA", coordinates: { latitude: 0, longitude: 0 } },
    arrival: { iataCode: "BBB", coordinates: { latitude: 0, longitude: 1 } },
  }]);
  assert.equal(emissions, 11);

  const missing = estimateSegmentsEmissionsKg([{
    departure: { iataCode: "AAA", coordinates: null },
    arrival: { iataCode: "BBB", coordinates: { latitude: 0, longitude: 1 } },
  }]);
  assert.equal(missing, null);
});
