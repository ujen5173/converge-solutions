"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * The "convergence" hero: 2,400 scattered particles converge into an ordered
 * network sphere on load the brand story in motion. Nearby nodes link up as
 * the structure forms; the whole system drifts with the cursor and recedes as
 * the visitor scrolls the hero away.
 */

const COUNT = 2400;
const CLUSTER = 420; // candidate nodes for linking
const MAX_LINKS = 130;
const BLUE = new THREE.Color("#60a5fa");
const VIOLET = new THREE.Color("#a78bfa");

function buildSystem() {
  const start = new Float32Array(COUNT * 3);
  const target = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const phase = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    // Start: chaotic wide cloud
    const r0 = 10 * Math.cbrt(Math.random());
    const t0 = Math.random() * Math.PI * 2;
    const p0 = Math.acos(2 * Math.random() - 1);
    start[i * 3] = r0 * Math.sin(p0) * Math.cos(t0);
    start[i * 3 + 1] = r0 * Math.sin(p0) * Math.sin(t0) * 0.75;
    start[i * 3 + 2] = r0 * Math.cos(p0);

    // Target: ordered sphere shell with slight jitter
    const r1 = 2.3 + (Math.random() - 0.5) * 0.22;
    const t1 = Math.random() * Math.PI * 2;
    const p1 = Math.acos(2 * Math.random() - 1);
    target[i * 3] = r1 * Math.sin(p1) * Math.cos(t1);
    target[i * 3 + 1] = r1 * Math.sin(p1) * Math.sin(t1);
    target[i * 3 + 2] = r1 * Math.cos(p1);

    const c = Math.random() < 0.62 ? BLUE : VIOLET;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    phase[i] = Math.random() * Math.PI * 2;
  }

  // Pre-compute links between nearby target nodes
  const links: [number, number][] = [];
  outer: for (let i = 0; i < CLUSTER; i++) {
    for (let j = i + 1; j < CLUSTER; j++) {
      const dx = target[i * 3] - target[j * 3];
      const dy = target[i * 3 + 1] - target[j * 3 + 1];
      const dz = target[i * 3 + 2] - target[j * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < 0.55) {
        links.push([i, j]);
        if (links.length >= MAX_LINKS) break outer;
      }
    }
  }
  return { start, target, colors, phase, links };
}

function useScrollFade() {
  const scroll = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      scroll.current = Math.min(window.scrollY / window.innerHeight, 1);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scroll;
}

function ConvergingNetwork({ reduced }: { reduced: boolean }) {
  const system = useMemo(buildSystem, []);
  const pointsGeo = useRef<THREE.BufferGeometry>(null);
  const linesGeo = useRef<THREE.BufferGeometry>(null);
  const pointsMat = useRef<THREE.PointsMaterial>(null);
  const linesMat = useRef<THREE.LineBasicMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const progress = useRef({ p: reduced ? 1 : 0 });
  const scroll = useScrollFade();

  const positions = useMemo(
    () => new Float32Array(system.start),
    [system.start],
  );
  const linePositions = useMemo(
    () => new Float32Array(system.links.length * 6),
    [system.links.length],
  );

  useEffect(() => {
    if (reduced) return;
    const tween = gsap.to(progress.current, {
      p: 1,
      duration: 3.2,
      delay: 0.35,
      ease: "power3.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [reduced]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = progress.current.p;
    const s = scroll.current;
    const { start, target, phase, links } = system;

    // Pointer in world space (z=0 plane) for local particle repulsion
    const theta = group.current?.rotation.y ?? 0;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const px = (state.pointer.x * state.viewport.width) / 2;
    const py = (state.pointer.y * state.viewport.height) / 2;
    const R = 1.35;
    const R2 = R * R;
    const repel = p > 0.55 ? 0.85 * (1 - s) : 0; // only after formation, fades on scroll

    for (let i = 0; i < COUNT; i++) {
      const w = 0.05 * Math.sin(t * 0.7 + phase[i]); // gentle breathing
      const scale = 1 + s * 0.55; // disperse as the hero scrolls away
      const i3 = i * 3;
      let x = (start[i3] + (target[i3] - start[i3]) * p) * scale + w * 0.4;
      let y =
        (start[i3 + 1] + (target[i3 + 1] - start[i3 + 1]) * p) * scale + w;
      let z =
        (start[i3 + 2] + (target[i3 + 2] - start[i3 + 2]) * p) * scale +
        w * 0.4;

      if (repel > 0) {
        // Rotate into world space, push away from the cursor, rotate back
        const wx = x * cosT + z * sinT;
        const dx = wx - px;
        const dy = y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1e-4;
          const f = 1 - d / R;
          const push = f * f * repel;
          const ox = (dx / d) * push;
          const oy = (dy / d) * push;
          x += ox * cosT;
          z += ox * sinT;
          y += oy;
        }
      }

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
    }
    if (pointsGeo.current) {
      pointsGeo.current.attributes.position.needsUpdate = true;
    }

    for (let l = 0; l < links.length; l++) {
      const [i, j] = links[l];
      for (let a = 0; a < 3; a++) {
        linePositions[l * 6 + a] = positions[i * 3 + a];
        linePositions[l * 6 + 3 + a] = positions[j * 3 + a];
      }
    }
    if (linesGeo.current) {
      linesGeo.current.attributes.position.needsUpdate = true;
    }

    // Links and points fade with formation progress and scroll
    if (linesMat.current) {
      linesMat.current.opacity = Math.max(0, (p - 0.7) / 0.3) * 0.3 * (1 - s);
    }
    if (pointsMat.current) {
      pointsMat.current.opacity = 0.75 * (1 - s * 0.85);
    }
    if (group.current) {
      group.current.rotation.y = t * 0.05;
      state.camera.position.z = 6 + s * 2.2;
    }
  });

  return (
    <group ref={group}>
      <points>
        <bufferGeometry ref={pointsGeo}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute
            attach="attributes-color"
            args={[system.colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={pointsMat}
          vertexColors
          size={0.03}
          sizeAttenuation
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <lineSegments>
        <bufferGeometry ref={linesGeo}>
          <bufferAttribute
            attach="attributes-position"
            args={[linePositions, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          ref={linesMat}
          color="#3b82f6"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <Core progress={progress} />
    </group>
  );
}

function Core({ progress }: { progress: React.RefObject<{ p: number }> }) {
  const outer = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = progress.current?.p ?? 1;
    if (outer.current) {
      outer.current.rotation.x = t * 0.12;
      outer.current.rotation.y = t * 0.18;
      outer.current.scale.setScalar(Math.max(p, 0.001));
    }
    if (inner.current) {
      inner.current.rotation.x = -t * 0.2;
      inner.current.rotation.z = t * 0.15;
      inner.current.scale.setScalar(
        Math.max(p, 0.001) * (1 + Math.sin(t * 0.8) * 0.05),
      );
    }
  });

  return (
    <group>
      <mesh ref={outer}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshBasicMaterial
          color="#3b82f6"
          wireframe
          transparent
          opacity={0.3}
        />
      </mesh>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.7, 1]} />
        <meshBasicMaterial
          color="#8b5cf6"
          wireframe
          transparent
          opacity={0.38}
        />
      </mesh>
    </group>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y +=
      (state.pointer.x * 0.16 - ref.current.rotation.y) * 0.04;
    ref.current.rotation.x +=
      (-state.pointer.y * 0.12 - ref.current.rotation.x) * 0.04;
  });
  return <group ref={ref}>{children}</group>;
}

export default function HeroCanvas() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 48 }}
      dpr={[1, 1.75]}
      frameloop={reduced ? "demand" : "always"}
      gl={{ antialias: true, alpha: true }}
      className="!absolute inset-0"
    >
      <Rig>
        <ConvergingNetwork reduced={reduced} />
      </Rig>
    </Canvas>
  );
}
