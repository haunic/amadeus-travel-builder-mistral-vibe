"use client";

import { QuadraticBezierLine } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Coordinates, FlightOffer, Location } from "@/lib/types";
import { createArc } from "./arc-utils";
import type { ArcGeometry } from "./arc-utils";

interface RouteArcProps {
  from: Coordinates;
  to: Coordinates;
  color: string;
  opacity: number;
  lineWidth: number;
  animated: boolean;
  reducedMotion: boolean;
}

interface RouteDefinition extends RouteArcProps {
  id: string;
  offerId?: string;
}

interface RouteNetworkProps {
  origin: Location | null;
  destination: Location | null;
  offers: FlightOffer[];
  hoveredOfferId: string | null;
  reducedMotion: boolean;
}

const forward = new THREE.Vector3(0, 0, 1);
const tangent = new THREE.Vector3();

function Aircraft({ arc, reducedMotion }: { arc: ArcGeometry; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) {
      return;
    }
    const time = state.clock.elapsedTime;
    const progress = reducedMotion ? 0.68 : (time * 0.075 + 0.12) % 1;
    group.current.position.copy(arc.curve.getPointAt(progress));
    tangent.copy(arc.curve.getTangentAt(progress)).normalize();
    group.current.quaternion.setFromUnitVectors(forward, tangent);
    const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 4) * 0.06;
    group.current.scale.setScalar(pulse);
  });

  return (
    <group ref={group}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.018, 0.16, 5]} />
        <meshBasicMaterial color="#E0F2FE" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.018, 0.06, 5]} />
        <meshBasicMaterial color="#7DD3FC" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[0.19, 0.008, 0.035]} />
        <meshBasicMaterial color="#38BDF8" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.025, -0.065]}>
        <boxGeometry args={[0.07, 0.008, 0.025]} />
        <meshBasicMaterial color="#818CF8" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function RouteArc({
  from,
  to,
  color,
  opacity,
  lineWidth,
  animated,
  reducedMotion,
}: RouteArcProps) {
  const arc = useMemo(() => createArc(from, to), [from, to]);
  return (
    <group>
      <QuadraticBezierLine
        start={arc.start}
        mid={arc.mid}
        end={arc.end}
        color={color}
        lineWidth={lineWidth}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
      {lineWidth > 1.5 && (
        <QuadraticBezierLine
          start={arc.start}
          mid={arc.mid}
          end={arc.end}
          color={color}
          lineWidth={lineWidth * 4}
          transparent
          opacity={opacity * 0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      )}
      {animated && <Aircraft arc={arc} reducedMotion={reducedMotion} />}
    </group>
  );
}

function offerRoutes(offer: FlightOffer, allItineraries: boolean): RouteDefinition[] {
  return offer.itineraries.slice(0, allItineraries ? undefined : 1).flatMap((itinerary, itineraryIndex) =>
    itinerary.segments.flatMap((segment, segmentIndex) => {
      if (!segment.departure.coordinates || !segment.arrival.coordinates) {
        return [];
      }
      return [{
        id: `${offer.id}-${itineraryIndex}-${segmentIndex}`,
        offerId: offer.id,
        from: segment.departure.coordinates,
        to: segment.arrival.coordinates,
        color: "#818CF8",
        opacity: 0.18,
        lineWidth: 0.8,
        animated: false,
        reducedMotion: false,
      }];
    }),
  );
}

export function RouteNetwork({
  origin,
  destination,
  offers,
  hoveredOfferId,
  reducedMotion,
}: RouteNetworkProps) {
  const routes = useMemo<RouteDefinition[]>(() => {
    const definitions: RouteDefinition[] = [];
    if (origin && destination) {
      definitions.push({
        id: "active-search-route",
        from: origin,
        to: destination,
        color: "#38BDF8",
        opacity: offers.length > 0 ? 0.3 : 0.78,
        lineWidth: 1.5,
        animated: true,
        reducedMotion,
      });
    }

    offers.slice(0, 7).forEach((offer) => {
      if (offer.id === hoveredOfferId) {
        return;
      }
      offerRoutes(offer, false).forEach((route) => {
        definitions.push({
          ...route,
          id: `secondary-${route.id}`,
          opacity: hoveredOfferId ? 0.055 : 0.17,
          reducedMotion,
        });
      });
    });

    const hovered = offers.find((offer) => offer.id === hoveredOfferId);
    if (hovered) {
      offerRoutes(hovered, true).forEach((route) => {
        definitions.push({
          ...route,
          id: `hovered-${route.id}`,
          color: "#67E8F9",
          opacity: 0.98,
          lineWidth: 2.4,
          animated: true,
          reducedMotion,
        });
      });
    }
    return definitions;
  }, [destination, hoveredOfferId, offers, origin, reducedMotion]);

  return (
    <group>
      {routes.map((route) => <RouteArc key={route.id} {...route} />)}
    </group>
  );
}

export function SearchBurst({
  origin,
  destination,
  burstKey,
  searching,
  reducedMotion,
}: {
  origin: Location | null;
  destination: Location | null;
  burstKey: number;
  searching: boolean;
  reducedMotion: boolean;
}) {
  const points = useRef<THREE.Points>(null);
  const clock = useThree((state) => state.clock);
  const startTime = useRef(-10);
  const count = 36;
  const arc = useMemo(
    () => origin && destination ? createArc(origin, destination) : null,
    [origin, destination],
  );
  const positions = useMemo(() => new Float32Array(count * 3), [count]);

  useEffect(() => {
    startTime.current = clock.elapsedTime;
  }, [burstKey, clock]);

  useFrame((state) => {
    if (!points.current || !arc) {
      return;
    }
    const elapsed = state.clock.elapsedTime - startTime.current;
    const visible = searching || elapsed < 1.5;
    points.current.visible = visible;
    if (!visible) {
      return;
    }

    const attribute = points.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const array = attribute.array as Float32Array;
    for (let index = 0; index < count; index += 1) {
      const progress = reducedMotion
        ? index / (count - 1)
        : (elapsed * 0.58 + index / count) % 1;
      const point = arc.curve.getPointAt(progress);
      const spread = reducedMotion ? 0 : Math.sin(index * 12.3 + elapsed * 8) * 0.025 * (1 - progress);
      array[index * 3] = point.x + spread;
      array[index * 3 + 1] = point.y + spread * 0.6;
      array[index * 3 + 2] = point.z - spread * 0.4;
    }
    attribute.needsUpdate = true;
    const pointMaterial = points.current.material as THREE.PointsMaterial;
    pointMaterial.opacity = searching ? 0.88 : Math.max(0, 1 - elapsed / 1.5);
  });

  if (!arc) {
    return null;
  }
  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#7DD3FC"
        size={0.035}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        toneMapped={false}
      />
    </points>
  );
}
