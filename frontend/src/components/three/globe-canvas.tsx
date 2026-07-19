"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * "From Kathmandu to the world": a point-cloud globe with Kathmandu pulsing
 * at its heart and animated connection arcs carrying packets to client
 * regions. Gentle oscillating rotation keeps Nepal facing the viewer.
 */

const R = 2;

function latLongToVec3(lat: number, lon: number, r: number) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

const KTM = { lat: 27.7, lon: 85.3 };
const DESTINATIONS = [
  { lat: 40.7, lon: -74.0 }, // New York
  { lat: 37.8, lon: -122.4 }, // San Francisco
  { lat: 51.5, lon: -0.1 }, // London
  { lat: -33.9, lon: 151.2 }, // Sydney
  { lat: 25.2, lon: 55.3 }, // Dubai
];

function buildArcs() {
  const start = latLongToVec3(KTM.lat, KTM.lon, R);
  return DESTINATIONS.map((d) => {
    const end = latLongToVec3(d.lat, d.lon, R);
    const mid = start
      .clone()
      .add(end)
      .multiplyScalar(0.5)
      .normalize()
      .multiplyScalar(R + start.distanceTo(end) * 0.32);
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  });
}

function Globe() {
  const group = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const packets = useRef<(THREE.Mesh | null)[]>([]);

  const { spherePositions, arcs, arcPoints, ktm, baseRotation } = useMemo(() => {
    // Fibonacci lattice point globe
    const n = 900;
    const spherePositions = new Float32Array(n * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = golden * i;
      spherePositions[i * 3] = Math.cos(theta) * radius * R;
      spherePositions[i * 3 + 1] = y * R;
      spherePositions[i * 3 + 2] = Math.sin(theta) * radius * R;
    }
    const arcs = buildArcs();
    const arcPoints = arcs.map((curve) => curve.getPoints(48));
    const ktm = latLongToVec3(KTM.lat, KTM.lon, R);
    // Rotate so Kathmandu faces the camera (+z)
    const baseRotation = -Math.atan2(ktm.x, ktm.z);
    return { spherePositions, arcs, arcPoints, ktm, baseRotation };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      // Oscillate around Kathmandu-front, drift with the pointer
      group.current.rotation.y =
        baseRotation + Math.sin(t * 0.12) * 0.45 + state.pointer.x * 0.25;
      group.current.rotation.x = -0.25 - state.pointer.y * 0.15;
    }
    if (pulse.current) {
      const s = 1 + ((t * 0.9) % 1) * 1.6;
      pulse.current.scale.setScalar(s);
      const mat = pulse.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.5 * (1 - ((t * 0.9) % 1));
    }
    packets.current.forEach((mesh, i) => {
      if (!mesh) return;
      const p = (t * 0.1 + i * 0.21) % 1;
      mesh.position.copy(arcs[i].getPoint(p));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(p * Math.PI); // fade in/out at ends
    });
  });

  return (
    <group ref={group}>
      {/* Point globe */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[spherePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#3b82f6"
          size={0.022}
          sizeAttenuation
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </points>

      {/* Connection arcs */}
      {arcPoints.map((pts, i) => (
        <line key={i}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[
                new Float32Array(pts.flatMap((p) => [p.x, p.y, p.z])),
                3,
              ]}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color="#8b5cf6"
            transparent
            opacity={0.35}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </line>
      ))}

      {/* Traveling packets */}
      {arcs.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            packets.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial
            color="#a78bfa"
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {/* Kathmandu marker + pulse */}
      <mesh position={ktm}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshBasicMaterial color="#8b5cf6" />
      </mesh>
      <mesh ref={pulse} position={ktm}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial
          color="#8b5cf6"
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Destination markers */}
      {DESTINATIONS.map((d, i) => (
        <mesh key={i} position={latLongToVec3(d.lat, d.lon, R)}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshBasicMaterial color="#60a5fa" />
        </mesh>
      ))}
    </group>
  );
}

export default function GlobeCanvas() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <Canvas
      camera={{ position: [0, 0, 5.4], fov: 45 }}
      dpr={[1, 1.75]}
      frameloop={reduced ? "demand" : "always"}
      gl={{ antialias: true, alpha: true }}
      className="!absolute inset-0"
    >
      <Globe />
    </Canvas>
  );
}
