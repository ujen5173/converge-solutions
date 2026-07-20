"use client";

import { Float } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

import { canvasDpr, glProps, prefersReducedMotion } from "@/lib/perf";

/**
 * Floating wireframe polyhedra for interior page heroes slow independent
 * rotation, gentle float, mouse parallax. Deliberately sparse and dim so the
 * type stays the hero.
 */

const SHAPES: {
  geometry:
    | "icosahedron"
    | "octahedron"
    | "torusKnot"
    | "dodecahedron"
    | "tetrahedron";
  position: [number, number, number];
  scale: number;
  color: string;
  opacity: number;
}[] = [
  {
    geometry: "icosahedron",
    position: [3.6, 0.6, -1.2],
    scale: 1.1,
    color: "#3b82f6",
    opacity: 0.3,
  },
  {
    geometry: "torusKnot",
    position: [1.9, -1.3, -0.6],
    scale: 0.5,
    color: "#8b5cf6",
    opacity: 0.28,
  },
  {
    geometry: "octahedron",
    position: [4.8, -0.9, -2],
    scale: 0.8,
    color: "#60a5fa",
    opacity: 0.22,
  },
  {
    geometry: "dodecahedron",
    position: [2.6, 1.7, -2.4],
    scale: 0.65,
    color: "#a78bfa",
    opacity: 0.2,
  },
  {
    geometry: "tetrahedron",
    position: [-3.9, 1.2, -2.6],
    scale: 0.7,
    color: "#3b82f6",
    opacity: 0.16,
  },
  {
    geometry: "icosahedron",
    position: [-2.6, -1.6, -3],
    scale: 0.45,
    color: "#8b5cf6",
    opacity: 0.15,
  },
];

const ShapeGeometry = ({
  kind,
}: {
  kind: (typeof SHAPES)[number]["geometry"];
}) => {
  switch (kind) {
    case "icosahedron":
      return <icosahedronGeometry args={[1, 0]} />;
    case "octahedron":
      return <octahedronGeometry args={[1, 0]} />;
    case "torusKnot":
      return <torusKnotGeometry args={[0.9, 0.28, 72, 12]} />;
    case "dodecahedron":
      return <dodecahedronGeometry args={[1, 0]} />;
    case "tetrahedron":
      return <tetrahedronGeometry args={[1, 0]} />;
  }
};

const Shape = ({
  shape,
  index,
}: {
  shape: (typeof SHAPES)[number];
  index: number;
}) => {
  const mesh = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!mesh.current) return;
    const t = state.clock.elapsedTime;
    mesh.current.rotation.x = t * (0.08 + index * 0.02);
    mesh.current.rotation.y = t * (0.1 - index * 0.015);
  });

  return (
    <Float
      speed={1.2 + index * 0.2}
      rotationIntensity={0.4}
      floatIntensity={0.9}
      floatingRange={[-0.25, 0.25]}
    >
      <mesh ref={mesh} position={shape.position} scale={shape.scale}>
        <ShapeGeometry kind={shape.geometry} />
        <meshBasicMaterial
          color={shape.color}
          wireframe
          transparent
          opacity={shape.opacity}
        />
      </mesh>
    </Float>
  );
};

const Rig = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y +=
      (state.pointer.x * 0.1 - ref.current.rotation.y) * 0.04;
    ref.current.rotation.x +=
      (-state.pointer.y * 0.08 - ref.current.rotation.x) * 0.04;
  });
  return <group ref={ref}>{children}</group>;
};

const ShapesCanvas = () => {
  const reduced = prefersReducedMotion();

  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 50 }}
      dpr={canvasDpr()}
      frameloop={reduced ? "demand" : "always"}
      gl={glProps()}
      className="!absolute inset-0"
    >
      <Rig>
        {SHAPES.map((shape, i) => (
          <Shape key={i} shape={shape} index={i} />
        ))}
      </Rig>
    </Canvas>
  );
};

export default ShapesCanvas;
