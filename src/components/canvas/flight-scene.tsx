"use client";

import { AdaptiveDpr, AdaptiveEvents, Preload } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import type { FlightOffer, Location } from "@/lib/types";
import { CameraRig } from "./camera-rig";
import type { OrbitState } from "./camera-rig";
import { Globe } from "./globe";
import { RouteNetwork, SearchBurst } from "./route-arc";

export interface FlightSceneProps {
  origin: Location | null;
  destination: Location | null;
  offers: FlightOffer[];
  hoveredOfferId: string | null;
  searchNonce: number;
  viewResetNonce: number;
  searching: boolean;
  reducedMotion: boolean;
}

export function FlightScene({
  origin,
  destination,
  offers,
  hoveredOfferId,
  searchNonce,
  viewResetNonce,
  searching,
  reducedMotion,
}: FlightSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const orbit = useRef<OrbitState>({
    azimuth: 0,
    polar: 0.18,
    zoom: 1,
    dragging: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    orbit.current.azimuth = 0;
    orbit.current.polar = 0.18;
    orbit.current.zoom = 1;
  }, [origin?.iataCode, destination?.iataCode, viewResetNonce]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }
    const pointerDown = (event: PointerEvent) => {
      orbit.current.dragging = true;
      orbit.current.x = event.clientX;
      orbit.current.y = event.clientY;
      element.setPointerCapture(event.pointerId);
      element.style.cursor = "grabbing";
    };
    const pointerMove = (event: PointerEvent) => {
      if (!orbit.current.dragging) {
        return;
      }
      const deltaX = event.clientX - orbit.current.x;
      const deltaY = event.clientY - orbit.current.y;
      orbit.current.x = event.clientX;
      orbit.current.y = event.clientY;
      orbit.current.azimuth -= deltaX * 0.005;
      orbit.current.polar = THREE.MathUtils.clamp(
        orbit.current.polar + deltaY * 0.004,
        -0.72,
        0.88,
      );
    };
    const pointerUp = (event: PointerEvent) => {
      orbit.current.dragging = false;
      if (element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId);
      }
      element.style.cursor = "grab";
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      orbit.current.zoom = THREE.MathUtils.clamp(
        orbit.current.zoom + event.deltaY * 0.00065,
        0.72,
        1.55,
      );
    };

    element.style.cursor = "grab";
    element.style.touchAction = "none";
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerUp);
    element.addEventListener("pointercancel", pointerUp);
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerUp);
      element.removeEventListener("pointercancel", pointerUp);
      element.removeEventListener("wheel", wheel);
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        camera={{ position: [4.2, 1.2, 4.2], fov: 42, near: 0.1, far: 80 }}
        dpr={[1, 2]}
        performance={{ min: 0.5 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.setClearColor("#050811", 1);
        }}
      >
        <color attach="background" args={["#050811"]} />
        <fog attach="fog" args={["#050811", 8, 25]} />
        <Suspense fallback={null}>
          <CameraRig
            origin={origin}
            destination={destination}
            reducedMotion={reducedMotion}
            orbit={orbit}
            searchNonce={searchNonce}
            viewResetNonce={viewResetNonce}
          />
          <Globe origin={origin} destination={destination} reducedMotion={reducedMotion} />
          <RouteNetwork
            origin={origin}
            destination={destination}
            offers={offers}
            hoveredOfferId={hoveredOfferId}
            reducedMotion={reducedMotion}
          />
          <SearchBurst
            origin={origin}
            destination={destination}
            burstKey={searchNonce}
            searching={searching}
            reducedMotion={reducedMotion}
          />
          <AdaptiveDpr pixelated />
          <AdaptiveEvents />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
}
