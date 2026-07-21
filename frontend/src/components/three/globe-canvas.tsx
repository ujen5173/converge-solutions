"use client";

import { Html, OrbitControls } from "@react-three/drei";
import {
  Canvas,
  type ThreeEvent,
  useFrame,
  useThree,
} from "@react-three/fiber";
import { type RefObject, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { GLOBE_ALL, type GlobeLocation } from "@/lib/globe-locations";
import { budget, canvasDpr, glProps, prefersReducedMotion } from "@/lib/perf";

/**
 * "From Kathmandu to the world": a dot-matrix Earth with Kathmandu pulsing at
 * its heart and animated arcs carrying packets to the regions we deliver to.
 *
 * Interaction model:
 * - drag to spin the camera (OrbitControls, damped)
 * - the globe itself idles with a slow spin of its own, which stops the moment
 *   a pin is selected so the selection never drifts out from under the cursor
 * - hover a pin for its name, click it to focus — the globe eases that city
 *   round to face the camera and the parent renders a detail card
 *
 * Selection state is owned by the parent, not this canvas: the detail card is
 * real DOM sitting beside the canvas, which is far easier to make readable,
 * responsive, and keyboard-reachable than anything drawn inside WebGL.
 */

const R = 2;

/* Coarse land mask. Each box is [latMin, latMax, lonMin, lonMax]; a lattice
   point is "land" if it falls inside any box. Blocky up close, but at dot
   density the continents read clearly — and it costs no texture download.
   Boxes are kept small enough that coastlines land roughly where an atlas
   would put them; that fidelity is what makes the pins look plotted rather
   than sprinkled. */
const LAND: [number, number, number, number][] = [
  // North America
  [55, 71, -168, -141], // Alaska
  [60, 73, -141, -95],
  [68, 80, -110, -62], // Arctic archipelago
  [49, 60, -130, -58],
  [32, 49, -125, -102],
  [30, 49, -102, -75],
  [25, 45, -82, -67],
  [23, 32, -116, -110], // Baja
  [20, 32, -110, -97],
  [15, 22, -105, -88],
  [8, 18, -92, -83], // Central America
  // Greenland + Iceland
  [60, 83, -52, -20],
  [63, 67, -24, -13],
  // South America
  [0, 12, -79, -60],
  [-15, 2, -75, -35],
  [-25, -15, -70, -38],
  [-35, -25, -72, -48],
  [-45, -35, -73, -57],
  [-55, -45, -75, -65],
  // Africa
  [12, 37, -17, 10],
  [15, 33, 10, 35],
  [4, 15, -17, 45],
  [-12, 5, 8, 42],
  [-28, -12, 11, 41],
  [-35, -28, 16, 33],
  [-25, -12, 43, 50], // Madagascar
  // Europe
  [36, 45, -10, 30],
  [43, 55, -5, 25],
  [50, 62, -8, 30],
  [55, 71, 4, 32], // Scandinavia
  [51, 55, -11, -6], // Ireland
  // Asia
  [50, 72, 30, 180],
  [40, 60, 30, 140],
  [30, 45, 35, 80],
  [13, 32, 35, 60], // Arabia
  [8, 32, 68, 90], // India
  [8, 25, 92, 110], // Indochina
  [20, 42, 100, 122], // China
  [30, 46, 126, 146], // Korea + Japan
  [5, 19, 118, 127], // Philippines
  // Oceania
  [-10, 7, 95, 141], // Indonesia
  [-11, -2, 131, 151], // New Guinea
  [-38, -11, 113, 153], // Australia
  [-47, -34, 166, 179], // New Zealand
  // Antarctica
  [-90, -65, -180, 180],
];

function isLand(lat: number, lon: number) {
  return LAND.some(
    ([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d,
  );
}

function latLongToVec3(lat: number, lon: number, r: number) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

const HQ = GLOBE_ALL[0];
const CITIES = GLOBE_ALL.slice(1);

/** Shortest signed angular distance from `a` to `b`, so spins never unwind. */
function shortestAngle(a: number, b: number) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/** Frame-rate independent damping — a fixed alpha runs 2x fast at 120Hz. */
function damp(alphaAt60: number, delta: number) {
  return 1 - Math.pow(1 - alphaAt60, Math.min(delta, 0.1) * 60);
}

/** Fresnel rim-light shell that reads as atmosphere. */
const ATMOSPHERE = {
  vertex: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.6);
      gl_FragColor = vec4(mix(vec3(0.23, 0.51, 0.96), vec3(0.55, 0.36, 0.96), rim), rim * 0.85);
    }
  `,
};

const Marker = ({
  city,
  hovered,
  selected,
  occluder,
  onOver,
  onOut,
  onClick,
}: {
  city: GlobeLocation;
  hovered: boolean;
  selected: boolean;
  /** The opaque core, so a label on the far side stays hidden. */
  occluder: RefObject<THREE.Mesh>;
  onOver: () => void;
  onOut: () => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) => {
  const pos = useMemo(
    () => latLongToVec3(city.lat, city.lon, R),
    [city.lat, city.lon],
  );
  const ring = useRef<THREE.Mesh>(null);
  const active = hovered || selected;

  // The selected pin gets its own expanding halo so it stays findable after
  // the pointer moves away to read the detail card.
  useFrame((state) => {
    if (!ring.current) return;
    const t = state.clock.elapsedTime;
    const cycle = (t * 0.9) % 1;
    ring.current.scale.setScalar(selected ? 1 + cycle * 2.4 : 0.001);
    const mat = ring.current.material as THREE.MeshBasicMaterial;
    mat.opacity = selected ? 0.5 * (1 - cycle) : 0;
  });

  return (
    <group position={pos}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          onOver();
        }}
        onPointerOut={onOut}
        onClick={(e) => {
          e.stopPropagation();
          onClick(e);
        }}
      >
        {/* Generous invisible hit area — the visible dot is far too small to
            hover reliably on a rotating sphere. */}
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh scale={selected ? 2 : hovered ? 1.7 : 1}>
        <sphereGeometry args={[0.038, 12, 12]} />
        <meshBasicMaterial color={active ? "#e9d5ff" : "#60a5fa"} />
      </mesh>
      <mesh ref={ring}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshBasicMaterial
          color="#c4b5fd"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* Hover label only. Once a pin is selected the DOM card below carries
          the same name and a great deal more, so keeping the in-scene chip up
          just stacks two labels for one city. */}
      {hovered && !selected && (
        <Html
          center
          occlude={[occluder]}
          distanceFactor={5}
          zIndexRange={[20, 0]}
          className="pointer-events-none"
        >
          <div className="bg-navy-950/90 px-2.5 py-1.5 border border-white/15 rounded-lg whitespace-nowrap">
            <p className="font-display font-semibold text-[11px] text-white leading-none">
              {city.name}
            </p>
            <p className="mt-1 text-[9px] text-white/55 leading-none">
              {city.note}
            </p>
          </div>
        </Html>
      )}
    </group>
  );
};

const Globe = ({
  selected,
  onSelect,
  reduced,
}: {
  selected: number | null;
  onSelect: (index: number | null) => void;
  reduced: boolean;
}) => {
  const group = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null!);
  const packets = useRef<(THREE.Mesh | null)[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const { gl } = useThree();

  // A drag that happens to end on a pin should spin the globe, not select the
  // pin. r3f synthesises `click` from any pointerup over an object, so the
  // press origin has to be compared by hand.
  const press = useRef({ x: 0, y: 0 });
  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    press.current = { x: e.clientX, y: e.clientY };
  };
  const wasDrag = (e: ThreeEvent<MouseEvent>) =>
    Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 6;

  const { land, landColors, ocean, arcs, arcPoints, hq, graticule } =
    useMemo(() => {
      // Fibonacci lattice, split into land and ocean point clouds. Density is
      // budgeted: this is a static buffer, but every point still costs fill
      // rate on an additively-blended, depth-write-disabled draw.
      const n = budget(9000);
      const landPts: number[] = [];
      const landCols: number[] = [];
      const oceanPts: number[] = [];
      const golden = Math.PI * (3 - Math.sqrt(5));
      // Two-tone land: warmer near the equator, cooler toward the poles. Reads
      // as shading rather than a flat stencil, which is most of what made the
      // old single-colour mask look like a sticker.
      const warm = new THREE.Color("#a5f3fc");
      const cool = new THREE.Color("#5b9cf0");

      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 2;
        const radius = Math.sqrt(1 - y * y);
        const theta = golden * i;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        const lat = (Math.asin(y) * 180) / Math.PI;
        // Inverse of latLongToVec3's mapping, so the mask lines up with markers
        const lon = (Math.atan2(z, -x) * 180) / Math.PI - 180;
        const norm = lon < -180 ? lon + 360 : lon;
        if (isLand(lat, norm)) {
          landPts.push(x * R, y * R, z * R);
          const c = warm.clone().lerp(cool, Math.min(Math.abs(lat) / 75, 1));
          landCols.push(c.r, c.g, c.b);
        } else {
          oceanPts.push(x * R, y * R, z * R);
        }
      }

      // Graticule: equator plus two tropics. Three faint rings are enough to
      // give the sphere an axis to read against as it turns.
      const graticule = [0, 30, -30].map((lat) => {
        const pts: number[] = [];
        for (let d = 0; d <= 128; d++) {
          const p = latLongToVec3(lat, (d / 128) * 360 - 180, R * 1.002);
          pts.push(p.x, p.y, p.z);
        }
        return new Float32Array(pts);
      });

      const start = latLongToVec3(HQ.lat, HQ.lon, R);
      const arcs = CITIES.map((c) => {
        const end = latLongToVec3(c.lat, c.lon, R);
        const mid = start
          .clone()
          .add(end)
          .multiplyScalar(0.5)
          .normalize()
          .multiplyScalar(R + start.distanceTo(end) * 0.34);
        return new THREE.QuadraticBezierCurve3(start, mid, end);
      });

      return {
        land: new Float32Array(landPts),
        landColors: new Float32Array(landCols),
        ocean: new Float32Array(oceanPts),
        arcs,
        arcPoints: arcs.map((c) => c.getPoints(56)),
        hq: start,
        graticule,
      };
    }, []);

  /* Rotation that brings a pin round to face the camera.

     Only the globe rotates — the camera stays wherever the visitor dragged it,
     so the target has to be expressed relative to the current camera azimuth
     rather than to world +Z. Otherwise clicking a pin after orbiting would
     swing it to the far side. */
  const focus = useMemo(() => {
    if (selected === null) return null;
    const p = latLongToVec3(
      GLOBE_ALL[selected].lat,
      GLOBE_ALL[selected].lon,
      R,
    );
    return p;
  }, [selected]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const g = group.current;

    if (g && !reduced) {
      if (focus) {
        // Azimuth of the camera in the XZ plane, then the pin's own azimuth.
        const camAz = Math.atan2(
          state.camera.position.x,
          state.camera.position.z,
        );
        const targetY = camAz - Math.atan2(focus.x, focus.z);
        // After the Y spin the pin sits at (0, y, hypot(x, z)); tilt X until
        // its latitude lands on the camera's eye line.
        const targetX = Math.atan2(focus.y, Math.hypot(focus.x, focus.z));
        const k = damp(0.07, delta);
        g.rotation.y += shortestAngle(g.rotation.y, targetY) * k;
        g.rotation.x += shortestAngle(g.rotation.x, targetX) * k;
      } else {
        // Idle spin, eased so releasing a selection doesn't jolt the globe.
        g.rotation.y += delta * 0.09;
        g.rotation.x += shortestAngle(g.rotation.x, 0) * damp(0.04, delta);
      }
    }

    if (pulse.current) {
      const s = 1 + ((t * 0.8) % 1) * 2.2;
      pulse.current.scale.setScalar(s);
      const mat = pulse.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 * (1 - ((t * 0.8) % 1));
    }

    // Arc index i maps to GLOBE_ALL index i + 1 (HQ occupies slot 0).
    const lit = (i: number) => hovered === i + 1 || selected === i + 1;
    const anyLit = hovered !== null || selected !== null;
    packets.current.forEach((mesh, i) => {
      if (!mesh) return;
      const p = (t * 0.11 + i * 0.17) % 1;
      mesh.position.copy(arcs[i].getPoint(p));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const dim = anyLit && !lit(i) ? 0.15 : 1;
      mat.opacity = Math.sin(p * Math.PI) * dim;
      mesh.scale.setScalar(lit(i) ? 1.8 : 1);
    });
  });

  const anyLit = hovered !== null || selected !== null;

  return (
    <group
      ref={group}
      onPointerDown={onPointerDown}
      onPointerMissed={() => onSelect(null)}
    >
      {/* Ocean scaffold — faint, so the sphere still reads when land is sparse */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[ocean, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#3b64c8"
          size={0.013}
          sizeAttenuation
          transparent
          opacity={0.3}
          depthWrite={false}
        />
      </points>

      {/* Continents */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[land, 3]} />
          <bufferAttribute attach="attributes-color" args={[landColors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          vertexColors
          size={0.026}
          sizeAttenuation
          transparent
          opacity={0.92}
          depthWrite={false}
        />
      </points>

      {/* Equator + tropics */}
      {graticule.map((pts, i) => (
        <line key={i}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[pts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            color="#7dd3fc"
            transparent
            opacity={i === 0 ? 0.14 : 0.07}
            depthWrite={false}
          />
        </line>
      ))}

      {/* Solid core hides the far side's dots, so the globe reads as a sphere.
          It doubles as the occluder for the city labels. */}
      <mesh ref={core}>
        <sphereGeometry args={[R * 0.985, 48, 48]} />
        <meshBasicMaterial color="#081231" />
      </mesh>

      {/* Atmosphere */}
      <mesh scale={1.14}>
        <sphereGeometry args={[R, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMOSPHERE.vertex}
          fragmentShader={ATMOSPHERE.fragment}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Routes */}
      {arcPoints.map((pts, i) => {
        const on = hovered === i + 1 || selected === i + 1;
        return (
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
              color={on ? "#c4b5fd" : "#8b5cf6"}
              transparent
              opacity={!anyLit ? 0.4 : on ? 0.95 : 0.1}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </line>
        );
      })}

      {/* Packets in flight */}
      {arcs.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            packets.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshBasicMaterial
            color="#a78bfa"
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {/* Kathmandu — same affordances as any other pin, plus its own label */}
      <group position={hq}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(0);
          }}
          onPointerOut={() => setHovered((h) => (h === 0 ? null : h))}
          onClick={(e) => {
            e.stopPropagation();
            if (!wasDrag(e)) onSelect(selected === 0 ? null : 0);
          }}
        >
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh scale={selected === 0 || hovered === 0 ? 1.4 : 1}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
        <mesh ref={pulse}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshBasicMaterial
            color="#8b5cf6"
            transparent
            opacity={0.4}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <Html
          center
          occlude={[core]}
          distanceFactor={5}
          className="pointer-events-none"
        >
          <div className="-translate-y-5 bg-violet-brand/90 px-2 py-1 rounded-md font-display font-semibold text-[10px] text-white uppercase tracking-[0.14em] whitespace-nowrap">
            {HQ.name}
          </div>
        </Html>
      </group>

      {CITIES.map((c, i) => (
        <Marker
          key={c.name}
          city={c}
          hovered={hovered === i + 1}
          selected={selected === i + 1}
          occluder={core}
          onOver={() => {
            setHovered(i + 1);
            gl.domElement.style.cursor = "pointer";
          }}
          onOut={() => {
            setHovered((h) => (h === i + 1 ? null : h));
            gl.domElement.style.cursor = "";
          }}
          onClick={(e) => {
            if (!wasDrag(e)) onSelect(selected === i + 1 ? null : i + 1);
          }}
        />
      ))}
    </group>
  );
};

const GlobeCanvas = ({
  selected,
  onSelect,
}: {
  selected: number | null;
  onSelect: (index: number | null) => void;
}) => {
  const reduced = prefersReducedMotion();

  return (
    <Canvas
      camera={{ position: [0, 0.7, 7.2], fov: 45 }}
      dpr={canvasDpr()}
      frameloop={reduced ? "demand" : "always"}
      gl={glProps()}
      className="!absolute inset-0"
    >
      <Globe selected={selected} onSelect={onSelect} reduced={reduced} />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        // Heavier damping than the old 0.06: the globe now carries its own idle
        // spin, so the camera should glide to a stop rather than keep coasting
        // on top of it.
        dampingFactor={0.08}
        rotateSpeed={0.42}
        // The globe spins itself; a camera auto-orbit on top of that produced a
        // compound drift that never settled.
        autoRotate={false}
        // Keep the poles from swinging into view; the mask is coarse up there.
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.78}
      />
    </Canvas>
  );
};

export default GlobeCanvas;
