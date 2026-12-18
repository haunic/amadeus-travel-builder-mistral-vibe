"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Location } from "@/lib/types";
import { coordinatesToVector, GLOBE_RADIUS } from "./arc-utils";

export interface OrbitState {
  azimuth: number;
  polar: number;
  zoom: number;
  dragging: boolean;
  x: number;
  y: number;
}

interface CameraRigProps {
  origin: Location | null;
  destination: Location | null;
  reducedMotion: boolean;
  orbit: { current: OrbitState };
  searchNonce: number;
  viewResetNonce: number;
}

const forward = new THREE.Vector3(0, 0, 1);

export function CameraRig({
  origin,
  destination,
  reducedMotion,
  orbit,
  searchNonce,
  viewResetNonce,
}: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const clock = useThree((state) => state.clock);
  const lookTarget = useRef(new THREE.Vector3());
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const routeDirection = useRef(new THREE.Vector3(0, 0, 1));
  const routeQuaternion = useRef(new THREE.Quaternion());
  const offset = useRef(new THREE.Vector3());
  const sweepStart = useRef(-10);

  useEffect(() => {
    sweepStart.current = clock.elapsedTime;
  }, [clock, destination?.iataCode, origin?.iataCode, searchNonce, viewResetNonce]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const controls = orbit.current;
    const sweepElapsed = time - sweepStart.current;
    const sweep = reducedMotion || sweepElapsed > 1.8
      ? 0
      : Math.sin(Math.max(0, sweepElapsed) / 1.8 * Math.PI);

    if (origin && destination) {
      const start = coordinatesToVector(origin, GLOBE_RADIUS);
      const end = coordinatesToVector(destination, GLOBE_RADIUS);
      routeDirection.current.copy(start).add(end);
      if (routeDirection.current.lengthSq() < 0.00001) {
        routeDirection.current.set(0, 1, 0);
      } else {
        routeDirection.current.normalize();
      }
      routeQuaternion.current.setFromUnitVectors(forward, routeDirection.current);
      const angle = start.angleTo(end);
      const distance = THREE.MathUtils.clamp(
        GLOBE_RADIUS * (2.05 + angle * 0.52),
        4.5,
        7.1,
      ) * controls.zoom * (1 + sweep * 0.16);
      const azimuth = controls.azimuth + sweep * 0.5;
      const polar = THREE.MathUtils.clamp(controls.polar - sweep * 0.12, -0.72, 0.88);
      offset.current.set(
        Math.sin(azimuth) * Math.cos(polar),
        Math.sin(polar),
        Math.cos(azimuth) * Math.cos(polar),
      ).multiplyScalar(distance).applyQuaternion(routeQuaternion.current);
      desiredTarget.current.copy(routeDirection.current).multiplyScalar(GLOBE_RADIUS * 0.12);
      desiredPosition.current.copy(desiredTarget.current).add(offset.current);
    } else {
      const azimuth = 0.62 + controls.azimuth + sweep * 0.35 + (reducedMotion ? 0 : time * 0.035);
      const polar = THREE.MathUtils.clamp(
        0.2 + controls.polar - 0.18 + (reducedMotion ? 0 : Math.sin(time * 0.16) * 0.045),
        -0.65,
        0.9,
      );
      const distance = 5.35 * controls.zoom * (1 + sweep * 0.12);
      desiredPosition.current.set(
        Math.sin(azimuth) * Math.cos(polar) * distance,
        Math.sin(polar) * distance,
        Math.cos(azimuth) * Math.cos(polar) * distance,
      );
      desiredTarget.current.set(0, 0, 0);
    }

    const damping = reducedMotion ? 1 : 1 - Math.exp(-delta * (2.7 + sweep * 1.8));
    camera.position.lerp(desiredPosition.current, damping);
    lookTarget.current.lerp(desiredTarget.current, damping);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
