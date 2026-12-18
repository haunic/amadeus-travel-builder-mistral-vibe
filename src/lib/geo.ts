import type { Coordinates, FlightSegment } from "./types";

export type Vector3Tuple = [number, number, number];

export function latLngToVector3(
  latitude: number,
  longitude: number,
  radius: number,
): Vector3Tuple {
  const lat = (latitude * Math.PI) / 180;
  const lng = (longitude * Math.PI) / 180;
  const cosLat = Math.cos(lat);

  return [
    radius * cosLat * Math.cos(lng),
    radius * Math.sin(lat),
    -radius * cosLat * Math.sin(lng),
  ];
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLng = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

export function estimateSegmentsEmissionsKg(
  segments: Pick<FlightSegment, "departure" | "arrival">[],
): number | null {
  if (segments.length === 0) {
    return 0;
  }

  let distance = 0;
  for (const segment of segments) {
    if (!segment.departure.coordinates || !segment.arrival.coordinates) {
      return null;
    }
    distance += haversineDistanceKm(
      segment.departure.coordinates,
      segment.arrival.coordinates,
    );
  }

  return Math.round(distance * 0.095);
}

export function coordinatesEqual(a: Coordinates | null, b: Coordinates | null): boolean {
  if (!a || !b) {
    return false;
  }
  return Math.abs(a.latitude - b.latitude) < 0.0001 &&
    Math.abs(a.longitude - b.longitude) < 0.0001;
}
