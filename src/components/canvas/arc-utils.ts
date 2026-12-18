import * as THREE from "three";
import { latLngToVector3 } from "@/lib/geo";
import type { Coordinates } from "@/lib/types";

export const GLOBE_RADIUS = 2.15;

export interface ArcGeometry {
  curve: THREE.QuadraticBezierCurve3;
  start: THREE.Vector3;
  mid: THREE.Vector3;
  end: THREE.Vector3;
}

export function coordinatesToVector(
  coordinates: Coordinates,
  radius = GLOBE_RADIUS * 1.015,
): THREE.Vector3 {
  return new THREE.Vector3(...latLngToVector3(
    coordinates.latitude,
    coordinates.longitude,
    radius,
  ));
}

export function createArc(from: Coordinates, to: Coordinates): ArcGeometry {
  const start = coordinatesToVector(from);
  const end = coordinatesToVector(to);
  const mid = start.clone().add(end);
  if (mid.lengthSq() < 0.00001) {
    mid.set(0, 1, 0);
  } else {
    mid.normalize();
  }
  const angle = start.angleTo(end);
  mid.multiplyScalar(GLOBE_RADIUS + 0.22 + angle * 0.42);
  return {
    curve: new THREE.QuadraticBezierCurve3(start, mid, end),
    start,
    mid,
    end,
  };
}
