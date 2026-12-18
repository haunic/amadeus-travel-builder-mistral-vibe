"use client";

import { Html, Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { latLngToVector3 } from "@/lib/geo";
import type { Location } from "@/lib/types";
import { coordinatesToVector, GLOBE_RADIUS } from "./arc-utils";

type Polygon = [number, number][];

const continents: Polygon[] = [
  [[71, -168], [72, -140], [61, -122], [55, -100], [50, -80], [26, -80], [16, -100], [30, -116], [46, -128], [60, -152]],
  [[13, -81], [9, -60], [-2, -50], [-22, -40], [-55, -68], [-42, -76], [-10, -81]],
  [[36, -17], [37, 10], [31, 34], [12, 51], [-34, 20], [-29, 11], [0, -16]],
  [[70, -10], [76, 55], [72, 178], [55, 178], [45, 140], [28, 122], [9, 104], [7, 78], [24, 56], [36, 29], [46, 10], [59, -10]],
  [[-11, 112], [-12, 153], [-39, 154], [-44, 115]],
  [[82, -55], [76, -22], [60, -44], [69, -70]],
  [[47, -8], [59, -5], [58, 2], [50, 2]],
  [[46, 130], [45, 142], [34, 146], [31, 132]],
];

function pointInPolygon(latitude: number, longitude: number, polygon: Polygon): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const [latA, lngA] = polygon[index];
    const [latB, lngB] = polygon[previous];
    const intersects = lngA > longitude !== lngB > longitude &&
      latitude < (latB - latA) * (longitude - lngA) / (lngB - lngA) + latA;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function createLandGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let latitude = -57; latitude <= 81; latitude += 3) {
    for (let longitude = -180; longitude < 180; longitude += 3) {
      if (!continents.some((polygon) => pointInPolygon(latitude, longitude, polygon))) {
        continue;
      }
      positions.push(...latLngToVector3(latitude, longitude, GLOBE_RADIUS * 1.008));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function LandDots({ reducedMotion }: { reducedMotion: boolean }) {
  const points = useRef<THREE.Points>(null);
  const geometry = useMemo(() => createLandGeometry(), []);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color("#38BDF8") },
      uOpacity: { value: 0.48 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying float vPhase;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vPhase = position.x * 1.7 + position.y * 2.3 + position.z * 1.1;
        gl_PointSize = 2.3 * (6.0 / max(1.0, -viewPosition.z));
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying float vPhase;
      void main() {
        float distanceToCenter = length(gl_PointCoord - vec2(0.5));
        if (distanceToCenter > 0.5) discard;
        float twinkle = 0.78 + 0.22 * sin(uTime * 1.4 + vPhase);
        float alpha = smoothstep(0.5, 0.12, distanceToCenter) * uOpacity * twinkle;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), []);

  useLayoutEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame((state) => {
    if (!points.current || reducedMotion) {
      return;
    }
    const shader = points.current.material as THREE.ShaderMaterial;
    shader.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <points ref={points} geometry={geometry} material={material} />;
}

function useEarthMaterial() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color("#020611") },
      uGlow: { value: new THREE.Color("#0B5E7D") },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-viewPosition.xyz);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uBase;
      uniform vec3 uGlow;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vView)), 2.6);
        float latitudeLanes = pow(max(0.0, sin(vNormal.y * 42.0)), 18.0) * 0.045;
        vec3 color = mix(uBase, uGlow, fresnel * 0.72 + latitudeLanes);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  }), []);
  useLayoutEffect(() => () => material.dispose(), [material]);
  return material;
}

function useAtmosphereMaterial() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color("#38BDF8") },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-viewPosition.xyz);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float intensity = pow(1.0 - abs(dot(vNormal, vView)), 3.2);
        float aurora = 0.88 + 0.12 * sin(vNormal.y * 14.0 + uTime * 0.55);
        gl_FragColor = vec4(uColor, intensity * 0.38 * aurora);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
  }), []);
  useLayoutEffect(() => () => material.dispose(), [material]);
  return material;
}

function LocationPin({
  location,
  color,
  reducedMotion,
}: {
  location: Location;
  color: string;
  reducedMotion: boolean;
}) {
  const pulse = useRef<THREE.Mesh>(null);
  const position = useMemo(() => coordinatesToVector(location, GLOBE_RADIUS * 1.035), [location]);
  const labelPosition = useMemo(() => coordinatesToVector(location, GLOBE_RADIUS * 1.15), [location]);

  useFrame((state) => {
    if (!pulse.current) {
      return;
    }
    const phase = reducedMotion ? 0.35 : (state.clock.elapsedTime * 0.55) % 1;
    pulse.current.scale.setScalar(1 + phase * 2.4);
    const material = pulse.current.material as THREE.MeshBasicMaterial;
    material.opacity = (1 - phase) * 0.3;
  });

  return (
    <group>
      <mesh position={position}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh ref={pulse} position={position}>
        <sphereGeometry args={[0.065, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Html position={labelPosition} center zIndexRange={[15, 0]} style={{ pointerEvents: "none" }}>
        <div className="rounded-md border border-white/15 bg-[#050811]/80 px-2 py-1 font-mono text-[9px] font-semibold tracking-widest shadow-[0_0_18px_rgba(56,189,248,0.2)] backdrop-blur-md" style={{ color }}>
          {location.iataCode}
        </div>
      </Html>
    </group>
  );
}

function InstancedStars({ reducedMotion }: { reducedMotion: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = 240;
  useLayoutEffect(() => {
    if (!mesh.current) {
      return;
    }
    const dummy = new THREE.Object3D();
    let seed = 9317;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let index = 0; index < count; index += 1) {
      const radius = 10 + random() * 18;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      dummy.position.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
      const scale = 0.45 + random() * 1.4;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame((state, delta) => {
    if (!mesh.current || reducedMotion) {
      return;
    }
    mesh.current.rotation.y += delta * 0.004;
    mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.05) * 0.03;
    const material = mesh.current.material as THREE.MeshBasicMaterial;
    material.opacity = 0.34 + Math.sin(state.clock.elapsedTime * 0.7) * 0.1;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <tetrahedronGeometry args={[0.018, 0]} />
      <meshBasicMaterial color="#7DD3FC" transparent opacity={0.42} toneMapped={false} />
    </instancedMesh>
  );
}

function OrbitalRings({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!group.current || reducedMotion) {
      return;
    }
    const time = state.clock.elapsedTime;
    group.current.rotation.z += delta * 0.012;
    group.current.rotation.y = Math.sin(time * 0.08) * 0.08;
    group.current.scale.setScalar(1 + Math.sin(time * 0.45) * 0.006);
  });
  return (
    <group ref={group} rotation={[1.18, 0.2, 0.35]}>
      <mesh>
        <torusGeometry args={[3.05, 0.0025, 4, 160]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[0.4, 0.7, 0]}>
        <torusGeometry args={[3.35, 0.002, 4, 160]} />
        <meshBasicMaterial color="#818CF8" transparent opacity={0.13} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[-0.55, 0.25, 0.4]}>
        <torusGeometry args={[2.78, 0.0018, 4, 160]} />
        <meshBasicMaterial color="#67E8F9" transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Globe({
  origin,
  destination,
  reducedMotion,
}: {
  origin: Location | null;
  destination: Location | null;
  reducedMotion: boolean;
}) {
  const atmosphere = useRef<THREE.Mesh>(null);
  const earthMaterial = useEarthMaterial();
  const atmosphereMaterial = useAtmosphereMaterial();

  useFrame((state) => {
    if (!atmosphere.current || reducedMotion) {
      return;
    }
    const time = state.clock.elapsedTime;
    atmosphere.current.scale.setScalar(1.17 + Math.sin(time * 0.7) * 0.012);
    const shader = atmosphere.current.material as THREE.ShaderMaterial;
    shader.uniforms.uTime.value = time;
  });

  return (
    <group>
      <InstancedStars reducedMotion={reducedMotion} />
      <Sparkles
        count={80}
        scale={[5.8, 5.8, 5.8]}
        size={1.4}
        speed={reducedMotion ? 0 : 0.25}
        opacity={0.28}
        color="#67E8F9"
        noise={0.25}
      />
      <mesh material={earthMaterial}>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
      </mesh>
      <LandDots reducedMotion={reducedMotion} />
      <mesh scale={1.002}>
        <sphereGeometry args={[GLOBE_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.03} depthWrite={false} />
      </mesh>
      <mesh ref={atmosphere} material={atmosphereMaterial} scale={1.17}>
        <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
      </mesh>
      <OrbitalRings reducedMotion={reducedMotion} />
      {origin && <LocationPin location={origin} color="#38BDF8" reducedMotion={reducedMotion} />}
      {destination && <LocationPin location={destination} color="#818CF8" reducedMotion={reducedMotion} />}
    </group>
  );
}
