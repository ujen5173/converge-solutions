"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { canvasDpr, glProps, prefersReducedMotion } from "@/lib/perf";

/**
 * A horizontal "data stream": particles drifting steadily across the band at
 * varied depths and speeds, wrapping seamlessly quiet motion for the dark
 * stats section.
 */

const COUNT = 420;
const WIDTH = 18;

const Stream = ({
  color,
  speedScale,
}: {
  color: string;
  speedScale: number;
}) => {
  const geo = useRef<THREE.BufferGeometry>(null);

  const { positions, speeds, phases } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    const phases = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * WIDTH;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
      speeds[i] = (0.25 + Math.random() * 0.9) * speedScale;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [speedScale]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      positions[i3] += speeds[i] * delta;
      if (positions[i3] > WIDTH / 2) positions[i3] = -WIDTH / 2;
      positions[i3 + 1] += Math.sin(t * 0.6 + phases[i]) * 0.0015;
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
        size={0.04}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

const StreamCanvas = () => {
  const reduced = prefersReducedMotion();

  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 50 }}
      dpr={canvasDpr()}
      frameloop={reduced ? "demand" : "always"}
      gl={glProps()}
      className="!absolute inset-0"
    >
      <Stream color="#3b82f6" speedScale={1} />
      <Stream color="#8b5cf6" speedScale={0.65} />
    </Canvas>
  );
};

export default StreamCanvas;
