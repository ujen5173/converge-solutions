"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * An undulating particle ocean for CTA bands two interleaved point planes
 * (blue + violet) rolling in slow sine waves, tilted away from the camera.
 */

const COLS = 90;
const ROWS = 22;
const SPACING = 0.34;

function WavePlane({
  color,
  phase,
  yOffset,
}: {
  color: string;
  phase: number;
  yOffset: number;
}) {
  const geo = useRef<THREE.BufferGeometry>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(COLS * ROWS * 3);
    let i = 0;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        arr[i++] = (c - COLS / 2) * SPACING;
        arr[i++] = yOffset;
        arr[i++] = (r - ROWS / 2) * SPACING;
      }
    }
    return arr;
  }, [yOffset]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    let i = 0;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const x = positions[i];
        const z = positions[i + 2];
        positions[i + 1] =
          yOffset +
          Math.sin(x * 0.55 + t * 0.9 + phase) * 0.28 +
          Math.cos(z * 0.7 + t * 0.6 + phase) * 0.22;
        i += 3;
      }
    }
    if (geo.current) geo.current.attributes.position.needsUpdate = true;
  });

  return (
    <points>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.045}
        sizeAttenuation
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function WaveCanvas() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <Canvas
      camera={{ position: [0, 2.6, 7], fov: 50, rotation: [-0.42, 0, 0] }}
      dpr={[1, 1.5]}
      frameloop={reduced ? "demand" : "always"}
      gl={{ antialias: true, alpha: true }}
      className="!absolute inset-0"
    >
      <WavePlane color="#3b82f6" phase={0} yOffset={0} />
      <WavePlane color="#8b5cf6" phase={1.7} yOffset={-0.4} />
    </Canvas>
  );
}
