"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { budget, canvasDpr, glProps, prefersReducedMotion } from "@/lib/perf";

/**
 * The "convergence" hero: 2,400 scattered particles converge into an ordered
 * network sphere on load the brand story in motion. Nearby nodes link up as
 * the structure forms; the whole system drifts with the cursor and recedes as
 * the visitor scrolls the hero away.
 */

/** Overall size of the sphere in the hero. Below ~0.6 the links get too fine to read. */
const HERO_SCALE = 0.72;

const CLUSTER = 420; // candidate nodes for linking
const MAX_LINKS = 130;
const BLUE = new THREE.Color("#60a5fa");
const VIOLET = new THREE.Color("#a78bfa");

/**
 * Particle budget scaled to the device. The per-frame loop below is pure JS on
 * the main thread — it is the single most expensive thing on the home page, and
 * it competes with Lenis and every ScrollTrigger for the same 16ms. Sizing it
 * by capability rather than viewport width keeps mid-range laptops smooth.
 */
function particleCount() {
  return budget(2400);
}

function buildSystem(COUNT: number) {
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
  const cluster = Math.min(CLUSTER, COUNT);
  outer: for (let i = 0; i < cluster; i++) {
    for (let j = i + 1; j < cluster; j++) {
      const dx = target[i * 3] - target[j * 3];
      const dy = target[i * 3 + 1] - target[j * 3 + 1];
      const dz = target[i * 3 + 2] - target[j * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < 0.55) {
        links.push([i, j]);
        if (links.length >= MAX_LINKS) break outer;
      }
    }
  }
  return { start, target, colors, phase, links, count: COUNT };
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

type PointerRef = React.RefObject<{ x: number; y: number }>;

/**
 * Pointer tracked on the window but normalized through the canvas's own
 * bounding box. Two reasons it can't use r3f's `state.pointer`: the hero's
 * content column sits above the canvas and swallows its pointer events, and
 * the canvas is inset within the hero so window-relative coords would be
 * offset from scene space. Normalizing per move keeps the cursor and the
 * particles in the same place. Touch devices keep the scene centred.
 */
function useCanvasPointer(): PointerRef {
  const { gl } = useThree();
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.current.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [gl]);

  return pointer;
}

/**
 * Frame-rate independent damping factor. A fixed per-frame lerp alpha moves
 * ~2x faster on a 120Hz display than on 60Hz; this normalizes by delta.
 */
function damp(alphaAt60: number, delta: number) {
  return 1 - Math.pow(1 - alphaAt60, Math.min(delta, 0.1) * 60);
}

/* Scratch vectors for the per-frame pointer projection — allocating these
   inside useFrame would churn the GC 60x a second. */
const _ray = new THREE.Vector3();
const _world = new THREE.Vector3();
const _local = new THREE.Vector3();
/* Camera's right/up axes, expressed in the group's local space (see useFrame). */
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/** Smoothstep ramp used to ease effects in instead of switching them on. */
function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

const ConvergingNetwork = ({
  reduced,
  winPointer,
}: {
  reduced: boolean;
  winPointer: PointerRef;
}) => {
  const system = useMemo(() => buildSystem(particleCount()), []);
  const COUNT = system.count;
  const pointsGeo = useRef<THREE.BufferGeometry>(null);
  const linesGeo = useRef<THREE.BufferGeometry>(null);
  const pointsMat = useRef<THREE.PointsMaterial>(null);
  const linesMat = useRef<THREE.LineBasicMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const progress = useRef({ p: reduced ? 1 : 0 });
  const scroll = useScrollFade();
  /** Eased trackers so scroll jumps and cursor flicks never snap the scene. */
  const eased = useRef({ s: 0, px: 0, py: 0 });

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

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = progress.current.p;
    const { start, target, phase, links } = system;

    // Ease scroll + pointer toward their targets so nothing snaps
    const e = eased.current;
    const kScroll = damp(0.09, delta);
    // Tighter than the scroll easing: at 0.08 the repulsion visibly trailed the
    // cursor by a good ten frames, which read as the effect being misaligned
    // rather than smoothed.
    const kPointer = damp(0.18, delta);
    e.s += (scroll.current - e.s) * kScroll;
    e.px += (winPointer.current.x - e.px) * kPointer;
    e.py += (winPointer.current.y - e.py) * kPointer;
    const s = e.s;

    // Pointer in the *group's own* coordinate space.
    //
    // The previous approach — scaling NDC by state.viewport and undoing only
    // `group.rotation.y` by hand — drifted away from the real cursor for three
    // reasons: the parent <Rig> also rotates the scene on X and Y, the group is
    // pushed right on desktop, and state.viewport is captured for a fixed
    // camera distance while this scene dollies the camera on scroll. Casting
    // the pointer to the z=0 world plane and letting three.js do the inverse
    // transform accounts for all of them exactly.
    if (group.current) {
      _ray.set(e.px, e.py, 0.5).unproject(state.camera);
      _ray.sub(state.camera.position).normalize();
      const dist = -state.camera.position.z / _ray.z;
      _world.copy(state.camera.position).addScaledVector(_ray, dist);
      group.current.worldToLocal(_local.copy(_world));

      /* Screen axes, pulled back into local space.

         Knowing where the pointer is in local space is only half the problem:
         the repulsion below has to measure distance *as the visitor sees it*.
         Comparing local x/y did not do that. The group spins (rotation.y grows
         with time, and <Rig> tilts it on both axes), so the local x/y plane is
         not the screen plane — the influence zone was a cylinder around the
         local z-axis, and it swept around the scene as the sphere turned. The
         push therefore drifted off the cursor and hit particles nowhere near
         it, which is exactly the inaccuracy that was visible.

         Taking the camera's right/up vectors and rotating them into local space
         gives a basis that tracks the screen no matter how the group is
         oriented. Two dot products per particle then measure true horizontal
         and vertical screen offset. */
      group.current.getWorldQuaternion(_quat).invert();
      _right.set(1, 0, 0).applyQuaternion(state.camera.quaternion);
      _up.set(0, 1, 0).applyQuaternion(state.camera.quaternion);
      _right.applyQuaternion(_quat);
      _up.applyQuaternion(_quat);
    }
    const px = _local.x;
    const py = _local.y;
    const pz = _local.z;
    const rx = _right.x;
    const ry = _right.y;
    const rz = _right.z;
    const ux = _up.x;
    const uy = _up.y;
    const uz = _up.z;
    const R = 1.35;
    const R2 = R * R;
    // Ramp repulsion in as the network forms instead of popping on at p>0.55
    const repel = 0.85 * smoothstep(0.5, 0.75, p) * (1 - s);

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
        // Offset from the pointer, resolved onto the screen axes: `a` is how
        // far right of the cursor the particle appears, `b` how far above it.
        // Depth along the view direction is deliberately ignored, so the whole
        // depth of the sphere parts around the cursor rather than only the
        // shell nearest the camera.
        const ox = x - px;
        const oy = y - py;
        const oz = z - pz;
        const a = ox * rx + oy * ry + oz * rz;
        const b = ox * ux + oy * uy + oz * uz;
        const d2 = a * a + b * b;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1e-4;
          const f = 1 - d / R;
          const push = (f * f * repel) / d;
          // Push back out along the same screen axes, so the displacement is
          // always perpendicular to the view — never toward or away from it.
          x += (a * rx + b * ux) * push;
          y += (a * ry + b * uy) * push;
          z += (a * rz + b * uz) * push;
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
      // The canvas is full-bleed so the whole hero reacts to the cursor, but
      // on desktop the copy owns the left column push the sphere right so
      // it sits beside the text rather than behind it.
      const offset =
        state.size.width >= 1024 ? state.viewport.width * 0.21 : 0;
      group.current.position.x += (offset - group.current.position.x) * kScroll;
      state.camera.position.z = 6 + s * 2.2;
    }
  });

  // Scaled down as a whole rather than by shrinking the target radius: the
  // cursor-repulsion radius, the core meshes and the link distances all live in
  // this group's local space, so one scale keeps them in proportion.
  return (
    <group ref={group} scale={HERO_SCALE}>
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
};

const Core = ({ progress }: { progress: React.RefObject<{ p: number }> }) => {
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
};

const Rig = ({
  children,
  pointer,
}: {
  children: React.ReactNode;
  pointer: PointerRef;
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = damp(0.04, delta);
    ref.current.rotation.y +=
      (pointer.current.x * 0.16 - ref.current.rotation.y) * k;
    ref.current.rotation.x +=
      (-pointer.current.y * 0.12 - ref.current.rotation.x) * k;
  });
  return <group ref={ref}>{children}</group>;
};

/** Owns the single shared pointer so both the rig and the particles agree. */
const Scene = ({ reduced }: { reduced: boolean }) => {
  const pointer = useCanvasPointer();
  return (
    <Rig pointer={pointer}>
      <ConvergingNetwork reduced={reduced} winPointer={pointer} />
    </Rig>
  );
};

const HeroCanvas = ({ paused = false }: { paused?: boolean }) => {
  const reduced = prefersReducedMotion();

  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 48 }}
      dpr={canvasDpr()}
      // "never" halts the loop without discarding the scene; "demand" renders
      // one frame and then idles, which is all a reduced-motion visitor needs.
      frameloop={paused ? "never" : reduced ? "demand" : "always"}
      gl={glProps()}
      className="!absolute inset-0"
    >
      <Scene reduced={reduced} />
    </Canvas>
  );
};

export default HeroCanvas;
