"use client";

// The mascot's focus trip as a pop-up book. Everything is built from code, so
// there are no model files. Where the mascot is comes only from the timer
// (`tripAt`), which keeps pausing, resuming and reloading in step.

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { memo, Suspense, useMemo, useRef, useState, type RefObject } from "react";
import { Color, MathUtils, Shape, SRGBColorSpace, TextureLoader, type DirectionalLight, type Group, type Mesh } from "three";
import { FindArt } from "@/components/sticker-art";
import { tripAt, type FindPlace } from "@/lib/finds";
import type { PetStage } from "@/lib/pet";

type Place = Exclude<FindPlace, "rare">;
type Props = {
  /** When the running timer ends, or null while it is paused. */
  endsAt: number | null;
  /** Time left as of the last tick, used while paused. */
  remaining: number;
  total: number;
  place: Place;
  stage: PetStage;
  /** Back home, waiting for or showing the find. */
  home: boolean;
  /** Key of the find, once the server has picked it. */
  find: string | null;
};

const SPEED = 1.7;
const REACH: Record<Place, number> = { edge: 1, deep: 2, ruins: 3 };
const SLOTS = 22;
const GAP = 1.15;
const EYE = "#2E2320";
const WOOD = "#8B5E34";

type Palette = ReturnType<typeof readPalette>;
/** ponytail: read once per trip. A theme change on another page is picked up by the next mount. */
function readPalette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const paper = v("--soft", "#FFEFC4");
  const night = new Color(paper).getHSL({ h: 0, s: 0, l: 0 }).l < 0.45;
  return {
    paper,
    night,
    pet: v("--pet", "#E8A05C"),
    petDark: v("--pet-dark", "#A9683A"),
    belly: v("--pet-belly", "#FFF1DC"),
    accent: v("--accent", "#FFD166"),
    grass: night ? "#33513F" : "#A9CF8E",
    path: night ? "#6B5A48" : "#EBCF9B",
    hills: night ? ["#2C4438", "#24382F"] : ["#C4DDA4", "#B3D3B0"],
    leaf: night ? ["#4B7F55", "#5E8F4E", "#8A7038"] : ["#74B276", "#93C46B", "#E7B04F"],
    pine: night ? ["#2F6149", "#376F55"] : ["#4C8F68", "#5F9E63"],
    stone: night ? "#6F7480" : "#C9C3B4",
  };
}

/** The same number for the same place, so the way back passes the same trees. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

const Paper = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={1} flatShading />;

function RoundTree({ color }: { color: string }) {
  return (
    <group>
      <mesh position-y={0.45} castShadow><cylinderGeometry args={[0.09, 0.13, 0.9, 6]} /><Paper color={WOOD} /></mesh>
      <mesh position-y={1.35} castShadow><icosahedronGeometry args={[0.68, 0]} /><Paper color={color} /></mesh>
      <mesh position={[0.35, 1, 0.2]} castShadow><icosahedronGeometry args={[0.36, 0]} /><Paper color={color} /></mesh>
    </group>
  );
}

function Pine({ color }: { color: string }) {
  return (
    <group>
      <mesh position-y={0.25} castShadow><cylinderGeometry args={[0.09, 0.12, 0.5, 6]} /><Paper color={WOOD} /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position-y={0.85 + i * 0.55} castShadow>
          <coneGeometry args={[0.72 - i * 0.18, 0.85, 7]} /><Paper color={color} />
        </mesh>
      ))}
    </group>
  );
}

function Mushroom() {
  return (
    <group scale={0.8}>
      <mesh position-y={0.18} castShadow><cylinderGeometry args={[0.08, 0.11, 0.36, 7]} /><Paper color="#FFF3DF" /></mesh>
      <mesh position-y={0.34} castShadow><sphereGeometry args={[0.26, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2]} /><Paper color="#D9583F" /></mesh>
    </group>
  );
}

function Column({ color, height }: { color: string; height: number }) {
  return (
    <group>
      <mesh position-y={0.1} castShadow><boxGeometry args={[0.7, 0.2, 0.7]} /><Paper color={color} /></mesh>
      <mesh position-y={0.2 + height / 2} castShadow><cylinderGeometry args={[0.22, 0.25, height, 8]} /><Paper color={color} /></mesh>
      <mesh position-y={0.28 + height} rotation-z={height < 1.5 ? 0.18 : 0} castShadow><boxGeometry args={[0.62, 0.16, 0.62]} /><Paper color={color} /></mesh>
    </group>
  );
}

/** What can stand at a spot in the back row: two for each stretch of the road. */
const Scenery = memo(function Scenery({ c }: { c: Palette }) {
  return (
    <>
      <RoundTree color={c.leaf[0]} />
      <RoundTree color={c.leaf[1]} />
      <RoundTree color={c.leaf[2]} />
      <Pine color={c.pine[0]} />
      <Pine color={c.pine[1]} />
      <Column color={c.stone} height={1.9} />
      <Column color={c.stone} height={0.8} />
    </>
  );
});

/** Small things in front of the path. They never cover the mascot. */
const Tufts = memo(function Tufts({ c }: { c: Palette }) {
  return (
    <>
      <group>
        {[-0.12, 0, 0.12].map((x) => (
          <mesh key={x} position={[x, 0.14, 0]} rotation-z={-x * 2}><coneGeometry args={[0.05, 0.3, 4]} /><Paper color={c.leaf[1]} /></mesh>
        ))}
      </group>
      <Mushroom />
      <mesh position-y={0.08}><dodecahedronGeometry args={[0.18, 0]} /><Paper color={c.stone} /></mesh>
    </>
  );
});

function Home({ c }: { c: Palette }) {
  return (
    <group position={[-1.9, 0, -1.5]} rotation-y={0.35}>
      <mesh position-y={0.8} castShadow><cylinderGeometry args={[0.95, 1.15, 1.6, 9]} /><Paper color="#B98351" /></mesh>
      <mesh position-y={2.1} castShadow><coneGeometry args={[1.45, 1.2, 9]} /><Paper color="#C9593F" /></mesh>
      <mesh position={[0, 0.5, 1.12]} rotation-x={-0.12}><circleGeometry args={[0.42, 16]} /><Paper color="#6B4423" /></mesh>
      <mesh position={[0.66, 1.15, 0.84]} rotation-y={0.66}>
        <circleGeometry args={[0.2, 12]} /><meshBasicMaterial color="#FFD98A" />
      </mesh>
      <mesh position={[0.7, 2.35, -0.2]} castShadow><boxGeometry args={[0.24, 0.8, 0.24]} /><Paper color={c.stone} /></mesh>
    </group>
  );
}

/** The far end of the road, a different one for each place. */
function Landmark({ place, c }: { place: Place; c: Palette }) {
  if (place === "ruins")
    return (
      <group>
        <group position-x={-1}><Column color={c.stone} height={2.2} /></group>
        <group position-x={1}><Column color={c.stone} height={2.2} /></group>
        <mesh position-y={2.75} rotation-z={0.05} castShadow><boxGeometry args={[3, 0.4, 0.7]} /><Paper color={c.stone} /></mesh>
      </group>
    );
  if (place === "deep")
    return (
      <group>
        <mesh position-y={1.6} castShadow><cylinderGeometry args={[0.7, 1.05, 3.2, 9]} /><Paper color="#7A5230" /></mesh>
        <mesh position={[0, 0.75, 1]} rotation-x={-0.1} scale-y={1.4}><circleGeometry args={[0.4, 14]} /><Paper color="#3B2716" /></mesh>
        <mesh position-y={3.4} castShadow><icosahedronGeometry args={[1.5, 0]} /><Paper color={c.pine[0]} /></mesh>
      </group>
    );
  return (
    <group>
      <mesh position-y={0.35} castShadow><cylinderGeometry args={[0.6, 0.75, 0.7, 9]} /><Paper color={WOOD} /></mesh>
      <mesh position-y={0.71} rotation-x={-Math.PI / 2}><circleGeometry args={[0.55, 9]} /><Paper color="#E3BC86" /></mesh>
      <group position-x={1.2}><Mushroom /></group>
    </group>
  );
}

const Eyes = ({ y, z, gap }: { y: number; z: number; gap: number }) => (
  <>
    {[-gap, gap].map((x) => (
      <group key={x} position={[x, y, z]}>
        <mesh><sphereGeometry args={[0.075, 10, 8]} /><meshBasicMaterial color={EYE} /></mesh>
        <mesh position={[0.025, 0.03, 0.06]}><sphereGeometry args={[0.024, 6, 6]} /><meshBasicMaterial color="#fff" /></mesh>
      </group>
    ))}
  </>
);

/** The mascot from `mascot.tsx`, stage by stage. It faces +z. */
const Pet = memo(function Pet({ stage, c, tail, feet }: { stage: PetStage; c: Palette; tail: RefObject<Group | null>; feet: RefObject<Group | null> }) {
  const acorn = stage === "acorn";
  const foot = acorn ? WOOD : c.petDark;
  return (
    <group scale={stage === "kit" ? 0.86 : stage === "scout" ? 0.94 : 1}>
      <group ref={feet}>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.09, 0.08]} scale={[0.75, 0.55, 1.2]} castShadow><sphereGeometry args={[0.17, 9, 7]} /><Paper color={foot} /></mesh>
        ))}
      </group>
      {acorn ? (
        <group>
          <mesh position-y={0.62} scale={[0.46, 0.54, 0.46]} castShadow><sphereGeometry args={[1, 12, 10]} /><Paper color="#E0A96D" /></mesh>
          <mesh position-y={0.85} scale={[0.56, 0.42, 0.56]} castShadow><sphereGeometry args={[1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><Paper color={WOOD} /></mesh>
          <mesh position-y={1.32}><cylinderGeometry args={[0.04, 0.05, 0.2, 6]} /><Paper color="#6B4423" /></mesh>
          <Eyes y={0.65} z={0.43} gap={0.16} />
        </group>
      ) : (
        <group>
          <mesh position-y={0.5} scale={[0.46, 0.46, 0.42]} castShadow><sphereGeometry args={[1, 12, 10]} /><Paper color={c.pet} /></mesh>
          <mesh position={[0, 0.46, 0.16]} scale={[0.3, 0.32, 0.3]}><sphereGeometry args={[1, 12, 10]} /><Paper color={c.belly} /></mesh>
          <mesh position-y={1.14} scale={0.44} castShadow><sphereGeometry args={[1, 14, 11]} /><Paper color={c.pet} /></mesh>
          <mesh position={[0, 1.02, 0.27]} scale={[0.23, 0.16, 0.2]}><sphereGeometry args={[1, 10, 8]} /><Paper color={c.belly} /></mesh>
          <mesh position={[0, 1.1, 0.46]}><sphereGeometry args={[0.045, 8, 6]} /><meshBasicMaterial color={EYE} /></mesh>
          <Eyes y={1.19} z={0.36} gap={0.17} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.27, 1.6, 0]} rotation-z={-s * 0.22} castShadow><coneGeometry args={[0.15, 0.4, 5]} /><Paper color={c.pet} /></mesh>
          ))}
          <group ref={tail} position={[0, 0.3, -0.35]}>
            {/* A big curl: out behind, up, and over at the tip. */}
            {[[0, -0.12, 0.2], [0.2, -0.3, 0.27], [0.5, -0.4, 0.33], [0.85, -0.38, 0.35], [1.15, -0.24, 0.29], [1.3, -0.02, 0.2]].map(([y, z, r]) => (
              <mesh key={y} position={[0, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><Paper color={c.petDark} /></mesh>
            ))}
          </group>
          {stage === "kit" ? null : (
            <group>
              <mesh position-y={0.81} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.32, 0.09, 6, 14]} /><Paper color={c.accent} /></mesh>
              <mesh position={[0.17, 0.62, 0.35]} rotation-z={0.2}><boxGeometry args={[0.13, 0.34, 0.05]} /><Paper color={c.accent} /></mesh>
            </group>
          )}
          {stage === "keeper"
            ? [-2, -1, 0, 1, 2].map((i) => (
                <mesh key={i} position={[i * 0.13, 1.6 - Math.abs(i) * 0.05, 0.16]} rotation-z={-i * 0.25}><coneGeometry args={[0.08, 0.26, 4]} /><Paper color="#5DBB63" /></mesh>
              ))
            : null}
        </group>
      )}
    </group>
  );
});

/** The find on a die-cut card, like the one that lands on the shelf. */
function FindCard({ image, c }: { image: string; c: Palette }) {
  const ref = useRef<Group>(null);
  const age = useRef(0);
  const map = useLoader(TextureLoader, image);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    age.current += Math.min(dt, 0.05);
    const t = MathUtils.clamp(age.current / 1.4, 0, 1);
    const eased = 1 - (1 - t) ** 3;
    g.scale.setScalar(Math.max(0.001, eased));
    g.position.y = 0.9 + eased * 0.55 + Math.sin(clock.elapsedTime * 1.6) * 0.04;
    g.rotation.y = (1 - eased) * Math.PI * 5 + Math.sin(clock.elapsedTime * 0.9) * 0.28;
  });
  return (
    <group ref={ref} position={[1.25, 0.9, 1]} scale={0.001}>
      <mesh castShadow><boxGeometry args={[1.12, 1.12, 0.05]} /><Paper color="#FFFDF7" /></mesh>
      <mesh position-z={0.03}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={map} map-colorSpace={SRGBColorSpace} transparent toneMapped={false} /></mesh>
      <mesh position-z={-0.03} rotation-y={Math.PI}><planeGeometry args={[0.9, 0.9]} /><Paper color={c.accent} /></mesh>
    </group>
  );
}

function Scene({ endsAt, remaining, total, place, stage, home, findImage }: Omit<Props, "find"> & { findImage: string | null }) {
  const [c] = useState(readPalette);
  const world = useRef<Group>(null);
  const back = useRef<Group>(null);
  const front = useRef<Group>(null);
  const hills = useRef<Group>(null);
  const strips = useRef<Group>(null);
  const pet = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const feet = useRef<Group>(null);
  const bundle = useRef<Mesh>(null);
  const dirt = useRef<Group>(null);
  const sun = useRef<DirectionalLight>(null);
  const far = tripAt(total / 2, total).away * SPEED;

  const hill = useMemo(() => {
    const s = new Shape();
    s.moveTo(-4, 0);
    s.quadraticCurveTo(-2, 2.4, 0, 1.5);
    s.quadraticCurveTo(1.8, 3, 4, 0);
    return s;
  }, []);

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const left = endsAt === null ? remaining : endsAt - Date.now();
    const trip = home ? { away: 0, phase: "back" as const } : tripAt(left, total);
    // World positions grow into the thousands, so the world moves and the mascot stays at 0.
    const x = trip.away * SPEED;
    const digging = trip.phase === "dig" && endsAt !== null;
    const running = endsAt !== null && !home && trip.phase !== "dig";
    const dir = trip.phase === "back" ? -1 : 1;

    if (world.current) world.current.position.x = -x;

    // Each row is a ring of slots around the mascot. A slot's cell number decides what stands there.
    const row = (group: Group | null, gap: number, z: (h: number) => number, pick: (h: number, depth: number) => number) => {
      const first = Math.round(x / gap) - SLOTS / 2;
      group?.children.forEach((slot, i) => {
        const cell = first + ((((i - first) % SLOTS) + SLOTS) % SLOTS);
        const h = hash(cell);
        const wx = cell * gap + (hash(cell + 0.5) - 0.5) * 0.6;
        const kind = pick(h, (wx / far) * REACH[place]);
        const clear = group === front.current ? Math.abs(wx) > 0.7 : (wx < -4.5 || wx > 0.8) && (wx < far - 1.4 || wx > far + 3.6);
        // Pages of a pop-up book: things stand up as they come into view and fold away behind.
        const up = MathUtils.smoothstep(6.6 - Math.abs(wx - x), 0, 2);
        slot.visible = clear && up > 0.01;
        slot.position.set(wx, 0, z(hash(cell + 0.25)));
        slot.rotation.set(-(1 - up) * 1.45, h * 6, 0, "XYZ");
        slot.scale.setScalar((0.8 + hash(cell + 0.75) * 0.5) * Math.max(0.01, up));
        slot.children.forEach((child, k) => (child.visible = k === kind));
      });
    };
    row(back.current, GAP, (h) => -1.9 - h * 3.2, (h, depth) =>
      depth < 1 ? Math.floor(h * 3) : depth < 2 ? (h < 0.2 ? 0 : 3 + Math.floor(h * 2)) : h < 0.45 ? 3 : h < 0.72 ? 5 : 6,
    );
    row(front.current, 0.9, (h) => 1.15 + h * 1.1, (h, depth) => (h < 0.55 ? 0 : depth > 1 && h < 0.75 ? 1 : 2));

    // Hills are far away, so they pass at a quarter of the speed.
    hills.current?.children.forEach((m, i, all) => {
      const span = all.length * 4.2;
      m.position.x = ((((i * 4.2 - x * 0.25) % span) + span) % span) - span / 2;
    });
    strips.current?.children.forEach((m, i, all) => {
      const span = all.length * 1.4;
      m.position.x = ((((i * 1.4 - x) % span) + span) % span) - span / 2;
    });

    const p = pet.current;
    if (p) {
      const step = t * 11;
      const hop = running ? Math.abs(Math.sin(step)) * 0.2 : digging ? Math.abs(Math.sin(t * 9)) * 0.05 : Math.sin(t * 2) * 0.012;
      const face = home ? 0.25 : digging ? 0.9 : endsAt === null ? 0.3 * dir : 1.05 * dir;
      p.position.y = hop;
      p.rotation.y = MathUtils.damp(p.rotation.y, face, 7, dt);
      p.rotation.x = MathUtils.damp(p.rotation.x, digging ? 0.55 : running ? 0.16 : 0, 7, dt);
      p.scale.y = 1 + (running ? Math.sin(step * 2) * 0.04 : Math.sin(t * 2) * 0.015);
      feet.current?.children.forEach((f, i) => {
        const swing = running ? Math.sin(step + i * Math.PI) : 0;
        f.position.z = 0.08 + swing * 0.2;
        f.position.y = 0.09 + Math.max(0, swing) * 0.08;
      });
      if (tail.current) tail.current.rotation.x = Math.sin(t * (running ? 11 : 1.8)) * (running ? 0.14 : 0.06) - (running ? 0.18 : 0);
    }

    // The find travels home wrapped up. Nobody knows what it is yet, not even the server.
    if (bundle.current) {
      const carried = trip.phase === "back" && !findImage;
      const s = MathUtils.damp(bundle.current.scale.x, carried ? 1 : 0.001, 8, dt);
      bundle.current.scale.setScalar(s);
      bundle.current.position.y = (stage === "acorn" ? 1.62 : 1.98) + (pet.current?.position.y ?? 0) * 1.3;
      bundle.current.rotation.set(0.2, t * 0.4, Math.sin(t * 5) * 0.08);
    }
    if (dirt.current) {
      dirt.current.visible = digging;
      dirt.current.children.forEach((m, i) => {
        const u = (t * 1.5 + i / 7) % 1;
        m.position.set(0.75 + (hash(i) - 0.3) * u * 1.3, 0.1 + u * (1 - u) * 3.4, 0.45 + (hash(i + 0.5) - 0.5) * u);
      });
    }

    // The camera leads the way it is going, and comes close to see the find.
    const show = home && findImage;
    camera.position.x = MathUtils.damp(camera.position.x, show ? 0.5 : dir * 0.7 + Math.sin(t * 0.25) * 0.35, 2, dt);
    camera.position.y = MathUtils.damp(camera.position.y, show ? 1.7 : 2.3, 2, dt);
    camera.position.z = MathUtils.damp(camera.position.z, show ? 6.2 : 8.2, 2, dt);
    camera.lookAt(camera.position.x * 0.8, show ? 1.05 : 1.15, 0);
    if (sun.current) {
      const depth = (x / far) * REACH[place];
      sun.current.intensity = MathUtils.lerp(2.6, c.night ? 1.9 : 1.7, MathUtils.clamp(depth - 0.8, 0, 1));
    }
  });

  return (
    <>
      <fog attach="fog" args={[c.paper, 9, 17]} />
      <hemisphereLight args={[c.night ? "#B9C4F0" : "#FFFFFF", c.grass, c.night ? 1.9 : 1.7]} />
      <directionalLight
        ref={sun}
        position={[-3, 6, 5]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      />

      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[40, 16]} /><Paper color={c.grass} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow><planeGeometry args={[40, 1.5]} /><Paper color={c.path} /></mesh>
      <group ref={strips}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} rotation-x={-Math.PI / 2} position={[0, 0.02, (hash(i) - 0.5) * 1.1]}>
            <circleGeometry args={[0.06 + hash(i + 0.5) * 0.06, 6]} /><Paper color={c.night ? "#54463A" : "#D6B47C"} />
          </mesh>
        ))}
      </group>
      <group ref={hills} position={[0, -0.2, -6.6]}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position-z={-(i % 2) * 0.8} scale-y={0.8 + hash(i) * 0.5}><shapeGeometry args={[hill]} /><Paper color={c.hills[i % 2]} /></mesh>
        ))}
      </group>

      <group ref={world}>
        <Home c={c} />
        <group position={[far + 1.2, 0, -1.7]}><Landmark place={place} c={c} /></group>
        <group ref={back}>{Array.from({ length: SLOTS }, (_, i) => <group key={i}><Scenery c={c} /></group>)}</group>
        <group ref={front}>{Array.from({ length: SLOTS }, (_, i) => <group key={i}><Tufts c={c} /></group>)}</group>
      </group>

      <group ref={pet} rotation-y={1.05}><Pet stage={stage} c={c} tail={tail} feet={feet} /></group>
      <mesh ref={bundle} scale={0.001} castShadow><icosahedronGeometry args={[0.24, 0]} /><Paper color="#D9B27C" /></mesh>
      <group ref={dirt} visible={false}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}><tetrahedronGeometry args={[0.08, 0]} /><Paper color={WOOD} /></mesh>
        ))}
      </group>
      {home && findImage ? <Suspense><FindCard image={findImage} c={c} /></Suspense> : null}
    </>
  );
}

export default function TripScene({ find, ...props }: Props) {
  const [findImage, setFindImage] = useState<string | null>(null);
  // The browser stops calling frames in a hidden tab, so nothing is drawn there.
  return (
    // Out of the flow, because a canvas has a fixed width and would keep the page from narrowing.
    <div className="absolute inset-0" aria-hidden>
      <Canvas flat shadows="percentage" dpr={[1, 1.75]} camera={{ position: [0.7, 2.3, 8.2], fov: 32 }}>
        <Scene {...props} findImage={find ? findImage : null} />
      </Canvas>
      {find ? (
        // The shelf's own drawing, turned into a picture for the card.
        <div
          key={find}
          hidden
          ref={(el) => {
            const svg = el?.querySelector("svg");
            if (svg) setFindImage(`data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
          }}
        >
          <FindArt item={find} size={512} />
        </div>
      ) : null}
    </div>
  );
}
