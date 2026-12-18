"use client";

import { Line, QuadraticBezierLine } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { ComponentRef } from "react";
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
const TRAIL_LENGTH = 28;

function Aircraft({
  arc,
  color,
  reducedMotion,
}: {
  arc: ArcGeometry;
  color: string;
  reducedMotion: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const trail = useRef<ComponentRef<typeof Line>>(null);
  const trailArray = useRef(new Float32Array(TRAIL_LENGTH * 3));
  const history = useRef<THREE.Vector3[]>([]);
  const trailPoints = useMemo(() => Array.from(
    { length: TRAIL_LENGTH },
    (_, index) => arc.curve.getPointAt(Math.max(0, 0.68 - index * 0.018)),
  ), [arc]);

  useFrame((state) => {
    if (!group.current) {
      return;
    }
    const time = state.clock.elapsedTime;
    const progress = reducedMotion ? 0.68 : (time * 0.075 + 0.12) % 1;
    const point = arc.curve.getPointAt(progress);
    group.current.position.copy(point);
    tangent.copy(arc.curve.getTangentAt(progress)).normalize();
    group.current.quaternion.setFromUnitVectors(forward, tangent);
    const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 4) * 0.06;
    group.current.scale.setScalar(pulse);

    if (!trail.current) {
      return;
    }
    const array = trailArray.current;
    if (!reducedMotion) {
      history.current.unshift(point.clone());
      if (history.current.length > TRAIL_LENGTH) {
        history.current.pop();
      }
    }
    for (let index = 0; index < TRAIL_LENGTH; index += 1) {
      const trailPoint = reducedMotion
        ? arc.curve.getPointAt(Math.max(0, progress - index * 0.018))
        : history.current[Math.min(index, history.current.length - 1)] ?? point;
      array[index * 3] = trailPoint.x;
      array[index * 3 + 1] = trailPoint.y;
      array[index * 3 + 2] = trailPoint.z;
    }
    trail.current.geometry.setPositions(array);
  });

  return (
    <>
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
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.025, -0.065]}>
          <boxGeometry args={[0.07, 0.008, 0.025]} />
          <meshBasicMaterial color="#818CF8" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      <Line
        ref={trail}
        points={trailPoints}
        color={color}
        lineWidth={1.2}
        transparent
        opacity={0.38}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
        frustumCulled={false}
      />
    </>
  );
}

function ArcTube({
  arc,
  color,
  opacity,
  radius,
  reducedMotion,
}: {
  arc: ArcGeometry;
  color: string;
  opacity: number;
  radius: number;
  reducedMotion: boolean;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const clock = useThree((state) => state.clock);
  const startTime = useRef(-10);
  const geometry = useMemo(
    () => new THREE.TubeGeometry(arc.curve, 72, radius, 6, false),
    [arc, radius],
  );

  useEffect(() => {
    startTime.current = clock.elapsedTime;
  }, [arc, clock]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (!mesh.current) {
      return;
    }
    const elapsed = state.clock.elapsedTime - startTime.current;
    const progress = reducedMotion ? 1 : THREE.MathUtils.clamp(elapsed / 1.25, 0, 1);
    const eased = 1 - (1 - progress) ** 3;
    const tubeGeometry = mesh.current.geometry;
    const index = tubeGeometry.getIndex();
    const total = index?.count ?? tubeGeometry.getAttribute("position").count;
    tubeGeometry.setDrawRange(0, Math.floor(total * eased / 3) * 3);
    const material = mesh.current.material as THREE.MeshBasicMaterial;
    material.opacity = reducedMotion
      ? opacity
      : opacity * (0.84 + Math.sin(state.clock.elapsedTime * 2.4) * 0.16);
  });

  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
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
      <ArcTube
        arc={arc}
        color={color}
        opacity={opacity * 0.88}
        radius={0.006 + lineWidth * 0.003}
        reducedMotion={reducedMotion}
      />
      <QuadraticBezierLine
        start={arc.start}
        mid={arc.mid}
        end={arc.end}
        color={color}
        lineWidth={lineWidth > 1.5 ? lineWidth * 4 : lineWidth}
        transparent
        opacity={opacity * (lineWidth > 1.5 ? 0.12 : 0.35)}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
      {animated && <Aircraft arc={arc} color={color} reducedMotion={reducedMotion} />}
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
        lineWidth: 1.8,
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
  const count = 64;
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
