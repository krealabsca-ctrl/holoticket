"use client";
// Jugadores articulados y simulación de una jugada completa.
import { useFrame } from "@react-three/fiber";
import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { BASE, MOUND } from "@/lib/stadium";

type Kit = { jersey: string; pants: string; cap: string; socks: string; skin: string; trim: string };

export const KITS = {
  // Leones del Caracas (local, a la defensiva): blanco con negro y dorado
  home: { jersey: "#f7f4ea", pants: "#f7f4ea", cap: "#111111", socks: "#111111", skin: "#c68a5e", trim: "#d4a017" },
  // Navegantes del Magallanes (visitante, al bate): azul marino y gris
  away: { jersey: "#1f3a7a", pants: "#c5cad3", cap: "#14295c", socks: "#14295c", skin: "#a8714a", trim: "#d1d5db" },
  ump: { jersey: "#14181f", pants: "#4b5563", cap: "#14181f", socks: "#14181f", skin: "#e0b08a", trim: "#9ca3af" },
} satisfies Record<string, Kit>;

export type Joints = {
  root: THREE.Group; hips: THREE.Group; torso: THREE.Group;
  lHip: THREE.Group; rHip: THREE.Group; lKnee: THREE.Group; rKnee: THREE.Group;
  lSh: THREE.Group; rSh: THREE.Group; lEl: THREE.Group; rEl: THREE.Group; rHand: THREE.Group;
};

const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10);

/** Humanoide de ~1,85 m. Mira hacia +z. */
export const Humanoid = forwardRef<Joints, { kit: Kit; glove?: boolean; bat?: boolean; number?: number }>(function Humanoid({ kit, glove, bat }, ref) {
  const r: Record<string, THREE.Group | null> = {};
  const set = (k: string) => (g: THREE.Group | null) => { r[k] = g; };
  useImperativeHandle(ref, () => r as unknown as Joints);
  const geo = useMemo(() => ({
    thigh: cap(0.088, 0.34).translate(0, -0.25, 0), shin: cap(0.07, 0.34).translate(0, -0.23, 0),
    torso: cap(0.17, 0.32).scale(1.12, 1, 0.68).translate(0, 0.26, 0), pelvis: cap(0.16, 0.06).scale(1.05, 1, 0.75),
    upper: cap(0.055, 0.24).translate(0, -0.17, 0), fore: cap(0.048, 0.22).translate(0, -0.16, 0),
    head: new THREE.SphereGeometry(0.105, 16, 12).scale(0.92, 1.08, 1),
    capTop: new THREE.SphereGeometry(0.112, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    visor: new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.25),
    shoe: new THREE.BoxGeometry(0.1, 0.07, 0.26).translate(0, -0.44, 0.05),
    sock: cap(0.072, 0.12).translate(0, -0.34, 0),
  }), []);
  const m = useMemo(() => ({
    jersey: new THREE.MeshStandardMaterial({ color: kit.jersey, roughness: 0.75 }),
    pants: new THREE.MeshStandardMaterial({ color: kit.pants, roughness: 0.75 }),
    cap: new THREE.MeshStandardMaterial({ color: kit.cap, roughness: 0.6 }),
    socks: new THREE.MeshStandardMaterial({ color: kit.socks, roughness: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ color: kit.skin, roughness: 0.6 }),
    trim: new THREE.MeshStandardMaterial({ color: kit.trim, roughness: 0.5 }),
    shoe: new THREE.MeshStandardMaterial({ color: "#0d0d0d", roughness: 0.4 }),
    glove: new THREE.MeshStandardMaterial({ color: "#7a4a22", roughness: 0.7 }),
    bat: new THREE.MeshStandardMaterial({ color: "#d9b27c", roughness: 0.45 }),
  }), [kit]);
  const leg = (side: 1 | -1, hip: string, knee: string) => (
    <group ref={set(hip)} position={[0.1 * side, 0, 0]}>
      <mesh geometry={geo.thigh} material={m.pants} castShadow />
      <group ref={set(knee)} position={[0, -0.47, 0]}>
        <mesh geometry={geo.shin} material={m.pants} castShadow />
        <mesh geometry={geo.sock} material={m.socks} />
        <mesh geometry={geo.shoe} material={m.shoe} castShadow />
      </group>
    </group>
  );
  const arm = (side: 1 | -1, sh: string, el: string) => (
    <group ref={set(sh)} position={[0.24 * side, 0.5, 0]} rotation-z={0.12 * side}>
      <mesh geometry={geo.upper} material={m.jersey} castShadow />
      <group ref={set(el)} position={[0, -0.33, 0]}>
        <mesh geometry={geo.fore} material={m.skin} castShadow />
        <group ref={side === 1 ? set("rHand") : undefined} position={[0, -0.32, 0]}>
          {glove && side === -1 && <mesh material={m.glove} position={[0, 0, 0.03]} castShadow><boxGeometry args={[0.13, 0.17, 0.08]} /></mesh>}
          {bat && side === 1 && <mesh material={m.bat} position={[0, 0.38, 0.04]} castShadow><cylinderGeometry args={[0.035, 0.016, 0.86, 10]} /></mesh>}
        </group>
      </group>
    </group>
  );
  return (
    <group ref={set("root")}>
      <group ref={set("hips")} position={[0, 0.98, 0]}>
        <mesh geometry={geo.pelvis} material={m.pants} castShadow />
        <mesh material={m.trim} position={[0, 0.07, 0]}><cylinderGeometry args={[0.172, 0.172, 0.04, 16]} /></mesh>
        {leg(1, "rHip", "rKnee")}
        {leg(-1, "lHip", "lKnee")}
        <group ref={set("torso")} position={[0, 0.06, 0]}>
          <mesh geometry={geo.torso} material={m.jersey} castShadow />
          <group position={[0, 0.72, 0]}>
            <mesh geometry={geo.head} material={m.skin} castShadow />
            <mesh geometry={geo.capTop} material={m.cap} position={[0, 0.02, -0.005]} />
            <mesh geometry={geo.visor} material={m.cap} position={[0, 0.02, 0.06]} />
          </group>
          <mesh material={m.skin} position={[0, 0.61, 0]}><cylinderGeometry args={[0.05, 0.06, 0.1, 10]} /></mesh>
          {arm(1, "rSh", "rEl")}
          {arm(-1, "lSh", "lEl")}
        </group>
      </group>
    </group>
  );
});

/* ───────────── poses ───────────── */

function reset(j: Joints) {
  for (const k of ["hips", "torso", "lHip", "rHip", "lKnee", "rKnee", "lSh", "rSh", "lEl", "rEl"] as const) j[k].rotation.set(0, 0, 0);
  j.lSh.rotation.z = -0.12; j.rSh.rotation.z = 0.12;
  j.hips.position.y = 0.98;
}
function run(j: Joints, phase: number, amt = 1) {
  const s = Math.sin(phase), c = Math.cos(phase);
  j.rHip.rotation.x = -0.85 * s * amt; j.lHip.rotation.x = 0.85 * s * amt;
  j.rKnee.rotation.x = (0.9 + 0.7 * Math.max(0, c)) * amt; j.lKnee.rotation.x = (0.9 + 0.7 * Math.max(0, -c)) * amt;
  j.rSh.rotation.x = 0.9 * s * amt; j.lSh.rotation.x = -0.9 * s * amt;
  j.rEl.rotation.x = -1.4 * amt; j.lEl.rotation.x = -1.4 * amt;
  j.torso.rotation.x = 0.28 * amt;
  j.hips.position.y = 0.95 + Math.abs(Math.cos(phase)) * 0.07 * amt;
}
function ready(j: Joints, bounce = 0) {
  j.hips.position.y = 0.8 + bounce;
  j.lHip.rotation.x = -0.75; j.rHip.rotation.x = -0.75; j.lHip.rotation.z = -0.18; j.rHip.rotation.z = 0.18;
  j.lKnee.rotation.x = 1.1; j.rKnee.rotation.x = 1.1;
  j.torso.rotation.x = 0.5;
  j.lSh.rotation.x = -0.7; j.rSh.rotation.x = -0.7; j.lEl.rotation.x = -0.5; j.rEl.rotation.x = -0.5;
}
function crouch(j: Joints) {
  j.hips.position.y = 0.5;
  j.lHip.rotation.x = -1.6; j.rHip.rotation.x = -1.6; j.lHip.rotation.z = -0.45; j.rHip.rotation.z = 0.45;
  j.lKnee.rotation.x = 2.3; j.rKnee.rotation.x = 2.3;
  j.torso.rotation.x = 0.25;
  j.lSh.rotation.x = -1.2; j.lEl.rotation.x = -0.6; j.rSh.rotation.x = -0.3; j.rEl.rotation.x = -0.9;
}

/* ───────────── trayectorias ───────────── */

type V = [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => t * t * (3 - 2 * t);
/** Recorre una lista de [t, x, z] y devuelve posición y rumbo */
function path(keys: [number, number, number][], t: number) {
  if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], moving: false, dir: 0 };
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, x0, z0] = keys[i], [t1, x1, z1] = keys[i + 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      const moving = x0 !== x1 || z0 !== z1;
      return { x: lerp(x0, x1, k), z: lerp(z0, z1, k), moving, dir: Math.atan2(x1 - x0, z1 - z0) };
    }
  }
  const l = keys[keys.length - 1];
  return { x: l[1], z: l[2], moving: false, dir: 0 };
}
const faceHome = (x: number, z: number) => Math.atan2(-x, -z);

const B1: V = [BASE / Math.SQRT2, -BASE / Math.SQRT2], B2: V = [0, -BASE * Math.SQRT2], B3: V = [-BASE / Math.SQRT2, -BASE / Math.SQRT2];
const PERIOD = 10.5;
const T_REL = 1.55, T_HIT = 2.0, T_LAND = 4.5, T_PICK = 5.5, T_THROW = 6.1, T_CATCH = 7.5;
const LAND: V = [30, -86], ROLL: V = [36, -97];

export type PlayEvent = "pitch" | "hit" | "double" | "reset";

export function Game({ onEvent }: { onEvent?: (e: PlayEvent) => void }) {
  const refs = useRef<Record<string, Joints | null>>({});
  const ball = useRef<THREE.Mesh>(null);
  const trailPts = useMemo(() => new Float32Array(30 * 3), []);
  // estela de la pelota (objeto three directo: <line> en JSX choca con el tipo SVG)
  const trailLine = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(trailPts, 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#fde68a", transparent: true, opacity: 0.7, toneMapped: false }));
    l.frustumCulled = false;
    return l;
  }, [trailPts]);
  const trail = useRef<THREE.Line>(trailLine);
  const last = useRef(-1);
  const set = (k: string) => (j: Joints | null) => { refs.current[k] = j; };

  const fielders = useMemo(() => ({
    b1: { home: [16.5, -24] as V, glove: true }, b2: { home: [9, -34] as V, glove: true },
    ss: { home: [-9, -34] as V, glove: true }, b3: { home: [-17, -23] as V, glove: true },
    lf: { home: [-48, -82] as V, glove: true }, cf: { home: [0, -101] as V, glove: true }, rf: { home: [48, -82] as V, glove: true },
  }), []);

  useFrame(({ clock }) => {
    const T = clock.getElapsedTime() % PERIOD;
    const R = refs.current;
    // eventos para el marcador
    const fire = (at: number, e: PlayEvent) => { if (last.current < at && T >= at) onEvent?.(e); };
    if (T < last.current) onEvent?.("reset");
    fire(T_REL, "pitch"); fire(T_HIT, "hit"); fire(7.3, "double");
    last.current = T;

    // ── lanzador
    const p = R.p;
    if (p) {
      reset(p); p.root.position.set(0, 0.25, -MOUND); p.root.rotation.y = 0;
      if (T < T_REL) {
        const k = clamp01(T / T_REL);
        // levantada de pierna y armado
        const kick = Math.sin(Math.min(1, k * 1.6) * Math.PI);
        p.lHip.rotation.x = -1.5 * kick; p.lKnee.rotation.x = 1.6 * kick;
        p.root.rotation.y = -1.2 * kick;
        p.rSh.rotation.x = k > 0.6 ? lerp(0, -2.6, (k - 0.6) / 0.4) : -0.4 * kick;
        p.rEl.rotation.x = -1.2;
        p.lSh.rotation.x = -1.2 * kick;
      } else if (T < T_REL + 0.5) {
        const k = (T - T_REL) / 0.5;
        p.rSh.rotation.x = lerp(-2.6, 1.2, ease(clamp01(k * 2)));
        p.torso.rotation.x = 0.6 * Math.sin(k * Math.PI);
        p.rHip.rotation.x = 0.6 * k; p.rKnee.rotation.x = 0.8 * k;
        p.lHip.rotation.x = -0.6 * (1 - k); p.lKnee.rotation.x = 0.4;
        p.root.position.z = -MOUND + 0.9 * k;
      } else { ready(p); p.root.position.z = -MOUND + 0.9; }
    }

    // ── receptor y umpire
    if (R.c) { reset(R.c); crouch(R.c); R.c.root.position.set(0, 0, 1.25); R.c.root.rotation.y = Math.PI; if (T > 2.3) { reset(R.c); R.c.root.position.set(0, 0, 1.25); R.c.root.rotation.y = Math.PI; R.c.rSh.rotation.x = -0.4; } }
    if (R.u) { reset(R.u); ready(R.u); R.u.root.position.set(0.1, 0, 2.3); R.u.root.rotation.y = Math.PI; R.u.hips.position.y = 0.75; }

    // ── bateador / corredor
    const bt = R.bat;
    if (bt) {
      reset(bt);
      const runKeys: [number, number, number][] = [[T_HIT + 0.25, -0.6, 0.3], [5.2, B1[0] + 0.6, B1[1] - 0.2], [7.25, B2[0] + 0.3, B2[1] + 0.5], [PERIOD, B2[0] + 0.3, B2[1] + 0.5]];
      if (T < T_HIT + 0.25) {
        bt.root.position.set(-0.95, 0, 0.15); bt.root.rotation.y = Math.PI / 2;
        bt.hips.position.y = 0.92; bt.lHip.rotation.z = -0.25; bt.rHip.rotation.z = 0.25; bt.lKnee.rotation.x = 0.2; bt.rKnee.rotation.x = 0.2;
        // posición de bateo: manos atrás del hombro derecho
        const sw = clamp01((T - (T_HIT - 0.15)) / 0.3);
        bt.torso.rotation.y = lerp(-0.5, 1.3, ease(sw));
        bt.rSh.rotation.x = lerp(-2.2, -1.2, sw); bt.rSh.rotation.z = lerp(0.9, -0.2, sw);
        bt.lSh.rotation.x = lerp(-1.9, -1.3, sw); bt.lSh.rotation.z = lerp(0.6, -0.6, sw);
        bt.rEl.rotation.x = lerp(-1.7, -0.2, sw); bt.lEl.rotation.x = lerp(-1.4, -0.1, sw);
        bt.rHand.rotation.x = lerp(1.6, 0.2, sw); bt.rHand.rotation.z = lerp(-0.4, 1.5, sw);
        bt.rHand.visible = true;
      } else {
        const q = path(runKeys, T);
        bt.root.position.set(q.x, 0, q.z);
        bt.rHand.visible = false;
        if (q.moving) { bt.root.rotation.y = q.dir; run(bt, T * 12); }
        else { bt.root.rotation.y = faceHome(q.x, q.z); bt.hips.position.y = 0.95; bt.lSh.rotation.z = -0.3; }
      }
    }

    // ── jugadores de cuadro y jardines
    for (const [k, f] of Object.entries(fielders)) {
      const j = R[k]; if (!j) continue;
      reset(j);
      let keys: [number, number, number][] | null = null;
      if (k === "rf") keys = [[T_HIT + 0.2, ...f.home], [T_PICK, ROLL[0] - 0.8, ROLL[1] + 0.6], [PERIOD - 1.2, ROLL[0] - 0.8, ROLL[1] + 0.6], [PERIOD, ...f.home]];
      if (k === "cf") keys = [[T_HIT + 0.3, ...f.home], [5.9, 28, -95], [PERIOD - 1.2, 28, -95], [PERIOD, ...f.home]];
      if (k === "ss") keys = [[T_HIT + 0.4, ...f.home], [6.6, B2[0] - 0.8, B2[1] - 0.4], [PERIOD - 1, B2[0] - 0.8, B2[1] - 0.4], [PERIOD, ...f.home]];
      if (k === "b2") keys = [[T_HIT + 0.3, ...f.home], [5.6, 22, -58], [PERIOD - 1, 22, -58], [PERIOD, ...f.home]];
      if (k === "b1") keys = [[T_HIT + 0.3, ...f.home], [3.6, B1[0] + 0.5, B1[1] - 0.8], [PERIOD - 1, B1[0] + 0.5, B1[1] - 0.8], [PERIOD, ...f.home]];
      const q = keys ? path(keys, T) : { x: f.home[0], z: f.home[1], moving: false, dir: 0 };
      j.root.position.set(q.x, 0, q.z);
      if (q.moving) { j.root.rotation.y = q.dir; run(j, T * 11 + k.length); }
      else {
        j.root.rotation.y = faceHome(q.x, q.z);
        if (T < T_HIT + 0.3) ready(j, Math.sin(T * 6) * 0.01);
        else if (k === "rf" && T > T_PICK && T < T_THROW + 0.4) {
          // recoge y lanza a segunda
          j.root.rotation.y = Math.atan2(B2[0] - q.x, B2[1] - q.z);
          const k2 = clamp01((T - T_PICK) / (T_THROW - T_PICK));
          j.rSh.rotation.x = T < T_THROW ? lerp(0, -2.7, k2) : 1.2; j.torso.rotation.x = T < T_THROW ? 0.6 * (1 - k2) : 0.5;
        } else if (k === "ss" && T > 6.6 && T < 8.5) {
          j.root.rotation.y = Math.atan2(ROLL[0] - q.x, ROLL[1] - q.z);
          j.lSh.rotation.x = -1.6; j.lEl.rotation.x = -0.4;
        }
      }
    }

    // ── pelota
    const b = ball.current;
    if (b) {
      let x = 0, y = -5, z = 0;
      if (T >= T_REL && T < T_HIT) {
        const k = (T - T_REL) / (T_HIT - T_REL);
        x = lerp(0.35, -0.1, k); y = lerp(2.1, 0.95, k) + Math.sin(k * Math.PI) * 0.25; z = lerp(-MOUND + 1.2, 0.2, k);
      } else if (T >= T_HIT && T < T_LAND) {
        const k = (T - T_HIT) / (T_LAND - T_HIT);
        x = lerp(-0.1, LAND[0], k); z = lerp(0.2, LAND[1], k); y = 0.95 + k * (1 - k) * 4 * 24 - k * 0.95;
      } else if (T >= T_LAND && T < T_PICK) {
        const k = (T - T_LAND) / (T_PICK - T_LAND);
        x = lerp(LAND[0], ROLL[0] - 0.8, k); z = lerp(LAND[1], ROLL[1] + 0.6, k); y = 0.1 + Math.abs(Math.sin(k * Math.PI * 2.5)) * 2.5 * (1 - k);
      } else if (T >= T_PICK && T < T_THROW) {
        x = ROLL[0] - 0.6; z = ROLL[1] + 0.7; y = T < T_PICK + 0.2 ? 0.2 : 1.6;
      } else if (T >= T_THROW && T < T_CATCH) {
        const k = (T - T_THROW) / (T_CATCH - T_THROW);
        x = lerp(ROLL[0] - 0.6, B2[0] - 0.6, k); z = lerp(ROLL[1] + 0.7, B2[1] - 0.2, k); y = 1.8 + k * (1 - k) * 4 * 7;
      } else if (T >= T_CATCH && T < PERIOD - 1) { x = B2[0] - 0.6; z = B2[1] - 0.1; y = 1.0; }
      b.position.set(x, y, z);
      b.visible = y > -1;
      // estela
      const tr = trail.current;
      if (tr) {
        const jump = Math.hypot(trailPts[0] - x, trailPts[1] - y, trailPts[2] - z);
        if (!tr.visible || jump > 6) for (let i = 0; i < trailPts.length; i += 3) { trailPts[i] = x; trailPts[i + 1] = y; trailPts[i + 2] = z; }
        trailPts.copyWithin(3, 0, trailPts.length - 3);
        trailPts[0] = x; trailPts[1] = y; trailPts[2] = z;
        (tr.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        tr.visible = b.visible && T > T_REL + 0.05;
      }
    }
  });

  return (
    <group>
      <Humanoid ref={set("p")} kit={KITS.home} glove />
      <Humanoid ref={set("c")} kit={KITS.home} glove />
      <Humanoid ref={set("u")} kit={KITS.ump} />
      <Humanoid ref={set("bat")} kit={KITS.away} bat />
      {Object.keys(fielders).map((k) => <Humanoid key={k} ref={set(k)} kit={KITS.home} glove />)}
      {/* coaches de base y bateador en espera (visitante) */}
      <StaticPlayer kit={KITS.away} pos={[24, -11]} />
      <StaticPlayer kit={KITS.away} pos={[-24, -11]} />
      <StaticPlayer kit={KITS.away} pos={[-11, 8]} crouching />
      <mesh ref={ball} castShadow>
        <sphereGeometry args={[0.11, 14, 10]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.6} toneMapped={false} />
      </mesh>
      <primitive object={trailLine} />
    </group>
  );
}

function StaticPlayer({ kit, pos, crouching }: { kit: Kit; pos: V; crouching?: boolean }) {
  const j = useRef<Joints>(null);
  useFrame(({ clock }) => {
    const r = j.current; if (!r) return;
    reset(r); r.root.position.set(pos[0], 0, pos[1]); r.root.rotation.y = faceHome(...pos);
    if (crouching) { r.lKnee.rotation.x = 1.4; r.lHip.rotation.x = -1.5; r.rKnee.rotation.x = 2.3; r.rHip.rotation.x = -0.9; r.hips.position.y = 0.55; }
    else r.lSh.rotation.x = Math.sin(clock.getElapsedTime() * 1.3) * 0.2;
  });
  return <Humanoid ref={j} kit={kit} />;
}
