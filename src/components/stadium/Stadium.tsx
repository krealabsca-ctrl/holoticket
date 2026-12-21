"use client";
// Estadio Monumental Simón Bolívar (La Rinconada) en 3D, construido de forma procedural.
import { useFrame } from "@react-three/fiber";
import { Sky, Stars } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BASE, EVENT, MOUND, fenceR, polar } from "@/lib/stadium";
import {
  FIELD, SEAT_BLUES, buildBleachers, buildDeck, buildMountains, buildRoof, buildSeats, buildShell,
  buildWall, buildWallCap, drawScoreboard, fieldTexture, glowTexture, mergeBoxes, ribbonTexture,
  rng, scoreboardCanvas, seatGeometry, seatZone, suitesTexture, wallTexture, type Score, type SeatInfo,
} from "./build";
import { LOWER, UPPER } from "@/lib/stadium";

/* Caché de módulo: la geometría pesada se calcula una sola vez por sesión */
let SEATS: SeatInfo[] | null = null;
export const getSeats = () => (SEATS ??= buildSeats());

type Geos = ReturnType<typeof makeGeos>;
let GEOS: Geos | null = null;
function makeGeos() {
  return {
    lower: buildDeck(LOWER, { tread: "#a3abb5", riser: "#838c98", wall: "#16264a" }),
    upper: buildDeck(UPPER, { tread: "#a3abb5", riser: "#838c98", wall: "#16264a" }),
    shell: buildShell(),
    bleachers: buildBleachers(),
    roof: buildRoof(),
    wall: buildWall(),
    wallCap: buildWallCap(),
  };
}
const getGeos = () => (GEOS ??= makeGeos());

/* ───────────── campo ───────────── */

function Field() {
  const tex = useMemo(() => fieldTexture(), []);
  const w = FIELD.x1 - FIELD.x0, h = FIELD.z1 - FIELD.z0;
  const bases: [number, number][] = [[BASE / Math.SQRT2, -BASE / Math.SQRT2], [0, -BASE * Math.SQRT2], [-BASE / Math.SQRT2, -BASE / Math.SQRT2]];
  const plate = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.216, 0); s.lineTo(0.216, 0); s.lineTo(0.216, 0.216); s.lineTo(0, 0.432); s.lineTo(-0.216, 0.216); s.closePath();
    return s;
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(FIELD.x0 + FIELD.x1) / 2, 0, (FIELD.z0 + FIELD.z1) / 2]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.95} metalness={0} alphaTest={0.5} />
      </mesh>
      {/* montículo */}
      <mesh position={[0, 0.12, -MOUND]} receiveShadow castShadow>
        <cylinderGeometry args={[1.6, 2.75, 0.25, 40]} />
        <meshStandardMaterial color="#a2582f" roughness={1} />
      </mesh>
      <mesh position={[0, 0.255, -MOUND]}><boxGeometry args={[0.61, 0.02, 0.15]} /><meshStandardMaterial color="#fff" /></mesh>
      {bases.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]} rotation-y={Math.PI / 4} castShadow><boxGeometry args={[0.38, 0.1, 0.38]} /><meshStandardMaterial color="#ffffff" /></mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0.2]} rotation-z={Math.PI}>
        <shapeGeometry args={[plate]} /><meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* backstop: malla detrás del home */}
      <mesh position={[0, 6, 17.2]}>
        <planeGeometry args={[34, 12]} />
        <meshStandardMaterial color="#111" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[-17, -8.5, 0, 8.5, 17].map((x) => (
        <mesh key={x} position={[x, 6, 17.2]}><cylinderGeometry args={[0.08, 0.08, 12]} /><meshStandardMaterial color="#333" /></mesh>
      ))}
      <Dugouts />
      <FoulPoles />
    </group>
  );
}

function Dugouts() {
  return (
    <>
      {[1, -1].map((s) => {
        // a lo largo de la línea, a ~14 m de ella, entre 22 y 38 m desde home
        const u = new THREE.Vector2(s * Math.SQRT1_2, -Math.SQRT1_2), n = new THREE.Vector2(s * Math.SQRT1_2, Math.SQRT1_2);
        const c = u.clone().multiplyScalar(29).add(n.clone().multiplyScalar(15.2));
        const yaw = Math.atan2(n.x, n.y);
        return (
          <group key={s} position={[c.x, 0, c.y]} rotation-y={yaw}>
            <mesh position={[0, -0.6, 0.6]}><boxGeometry args={[16, 1.4, 3]} /><meshStandardMaterial color="#0c1222" /></mesh>
            <mesh position={[0, 1.15, 0.5]} castShadow><boxGeometry args={[16.4, 0.25, 3.4]} /><meshStandardMaterial color={s > 0 ? "#111827" : "#1e3a8a"} /></mesh>
            <mesh position={[0, 0.45, -1.15]}><boxGeometry args={[16.4, 0.9, 0.15]} /><meshStandardMaterial color="#1f2937" /></mesh>
          </group>
        );
      })}
    </>
  );
}

function FoulPoles() {
  return (
    <>
      {[45, 315].map((b) => {
        const [x, z] = polar(b, fenceR(b) + 0.3);
        return (
          <group key={b} position={[x, 0, z]}>
            <mesh position={[0, 14, 0]}><cylinderGeometry args={[0.18, 0.22, 28]} /><meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.25} /></mesh>
          </group>
        );
      })}
    </>
  );
}

/* ───────────── estructura ───────────── */

function Structure({ night }: { night: boolean }) {
  const g = getGeos();
  const wallTex = useMemo(() => wallTexture(), []);
  const ribTex = useMemo(() => ribbonTexture(), []);
  const suiteTex = useMemo(() => suitesTexture(), []);
  useFrame((_, dt) => { ribTex.offset.x -= dt * 0.04; });
  const concrete = <meshStandardMaterial vertexColors roughness={0.92} />;
  return (
    <group>
      <mesh geometry={g.lower} castShadow receiveShadow>{concrete}</mesh>
      <mesh geometry={g.upper} castShadow receiveShadow>{concrete}</mesh>
      <mesh geometry={g.bleachers} castShadow receiveShadow>{concrete}</mesh>
      <mesh geometry={g.shell.concrete} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.shell.glass}>
        <meshStandardMaterial map={suiteTex} emissiveMap={suiteTex} emissive="#ffffff" emissiveIntensity={night ? 0.9 : 0.15} roughness={0.25} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.shell.ribbon}>
        <meshStandardMaterial map={ribTex} emissiveMap={ribTex} emissive="#ffffff" emissiveIntensity={night ? 1.6 : 0.7} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh geometry={g.roof.panels} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.55} side={THREE.DoubleSide} emissive="#e8eef8" emissiveIntensity={night ? 0.12 : 0} />
      </mesh>
      <mesh geometry={g.roof.steel} castShadow><meshStandardMaterial vertexColors metalness={0.6} roughness={0.4} /></mesh>
      <mesh geometry={g.wall} receiveShadow><meshStandardMaterial map={wallTex} side={THREE.DoubleSide} roughness={0.7} /></mesh>
      <mesh geometry={g.wallCap}><meshStandardMaterial vertexColors side={THREE.DoubleSide} /></mesh>
      <BattersEye />
    </group>
  );
}

function BattersEye() {
  const shape = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    const bs = Array.from({ length: 21 }, (_, i) => -8 + (16 * i) / 20);
    for (let i = 0; i < bs.length - 1; i++) {
      const a = (bs[i] + 360) % 360, b = (bs[i + 1] + 360) % 360;
      const [x0, z0] = polar(a, fenceR(a) + 0.4), [x1, z1] = polar(b, fenceR(b) + 0.4);
      const [x2, z2] = polar(a, fenceR(a) + 14), [x3, z3] = polar(b, fenceR(b) + 14);
      pos.push(x0, 6, z0, x1, 6, z1, x3, 9, z3, x0, 6, z0, x3, 9, z3, x2, 9, z2);
      pos.push(x2, 0, z2, x3, 0, z3, x3, 9, z3, x2, 0, z2, x3, 9, z3, x2, 9, z2);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={shape}><meshStandardMaterial color="#0f2a1a" side={THREE.DoubleSide} roughness={1} /></mesh>;
}

/* ───────────── asientos y público ───────────── */

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), tmpC = new THREE.Color();

let SEAT_ZONES: (string | undefined)[] | null = null;
const DIM = new THREE.Color("#0B1020");

function Seats({ hideNear, focus }: { hideNear?: THREE.Vector3; focus?: string }) {
  const seats = getSeats();
  const zones = (SEAT_ZONES ??= seats.map(seatZone));
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => seatGeometry(), []);
  useLayoutEffect(() => {
    const m = ref.current!;
    seats.forEach((s, i) => {
      tmpQ.setFromAxisAngle(up, s.yaw);
      tmpV.set(s.x, s.y, s.z);
      const scale = hideNear && hideNear.distanceToSquared(tmpV) < 0.04 ? 0 : 1;
      tmpS.setScalar(scale);
      m.setMatrixAt(i, tmpM.compose(tmpV, tmpQ, tmpS));
    });
    tmpS.setScalar(1);
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [seats, hideNear]);
  useLayoutEffect(() => {
    const m = ref.current!;
    const r = rng(3);
    seats.forEach((s, i) => {
      // mosaico de azules como en el Monumental
      const blk = Math.floor(s.b / 6) + s.k * 0.35;
      const idx = Math.abs(Math.floor(blk + (s.ring === 1 ? 2 : 0) + r() * 0.6)) % SEAT_BLUES.length;
      tmpC.set(SEAT_BLUES[idx]);
      if (focus) {
        // zona elegida: asientos libres en dorado, vendidos apagados; el resto en penumbra
        if (zones[i] === focus) tmpC.set(((i * 2654435761) >>> 0) % 5 === 0 ? "#3a4152" : "#FBBF24");
        else tmpC.lerp(DIM, 0.55);
      }
      m.setColorAt(i, tmpC);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [seats, zones, focus]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, seats.length]} receiveShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.55} metalness={0.05} />
    </instancedMesh>
  );
}

const SHIRTS = ["#FBBF24", "#111827", "#FBBF24", "#1e3a8a", "#ffffff", "#111827", "#1d4ed8", "#dc2626", "#f59e0b", "#e5e7eb", "#0f172a", "#2563eb"];
const HAIRS = ["#1a1410", "#2b1d14", "#0d0d0d", "#3d2a1c", "#5a4030", "#1a1410"];
const SKINS = ["#f1c7a5", "#d9a47a", "#b97d56", "#8d5a3b", "#5c3a24", "#e8b896"];

function Crowd({ density, hideNear }: { density: number; hideNear?: THREE.Vector3 }) {
  const seats = getSeats();
  const chosen = useMemo(() => {
    const r = rng(19);
    return seats.filter((s) => {
      const keep = r() < density * (s.ring === 1 ? 0.92 : 1);
      if (!keep) return false;
      if (!hideNear) return true;
      // deja libre tu asiento y los de justo delante para que la vista no quede tapada
      const dx = s.x - hideNear.x, dz = s.z - hideNear.z;
      return dx * dx + dz * dz > 1.7 || s.y > hideNear.y + 0.1;
    });
  }, [seats, density, hideNear]);
  const bodyGeo = useMemo(() => mergeBoxes([
    new THREE.CapsuleGeometry(0.17, 0.3, 3, 8).scale(1.15, 1, 0.72).translate(0, 0.8, -0.05),
    new THREE.CapsuleGeometry(0.075, 0.36, 2, 6).rotateX(Math.PI / 2).translate(0.1, 0.5, 0.12),
    new THREE.CapsuleGeometry(0.075, 0.36, 2, 6).rotateX(Math.PI / 2).translate(-0.1, 0.5, 0.12),
    new THREE.CapsuleGeometry(0.055, 0.32, 2, 6).rotateZ(0.12).translate(0.23, 0.78, 0.03),
    new THREE.CapsuleGeometry(0.055, 0.32, 2, 6).rotateZ(-0.12).translate(-0.23, 0.78, 0.03),
    new THREE.CylinderGeometry(0.05, 0.06, 0.08, 6).translate(0, 1.04, -0.04),
  ]), []);
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.105, 12, 9).scale(0.92, 1.08, 1).translate(0, 1.15, -0.04), []);
  const hairGeo = useMemo(() => new THREE.SphereGeometry(0.112, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.95, 1.05, 1.02).translate(0, 1.165, -0.055).rotateX(0), []);
  const body = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null), hair = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const r = rng(23);
    chosen.forEach((s, i) => {
      tmpQ.setFromAxisAngle(up, s.yaw + (r() - 0.5) * 0.5);
      tmpV.set(s.x + (r() - 0.5) * 0.06, s.y, s.z + (r() - 0.5) * 0.06);
      tmpS.setScalar(0.92 + r() * 0.16);
      tmpM.compose(tmpV, tmpQ, tmpS);
      body.current!.setMatrixAt(i, tmpM); head.current!.setMatrixAt(i, tmpM); hair.current!.setMatrixAt(i, tmpM);
      body.current!.setColorAt(i, tmpC.set(SHIRTS[Math.floor(r() * SHIRTS.length)]));
      head.current!.setColorAt(i, tmpC.set(SKINS[Math.floor(r() * SKINS.length)]));
      // pelo o gorra (a veces gorra del equipo)
      const cap = r();
      hair.current!.setColorAt(i, tmpC.set(cap < 0.18 ? "#FBBF24" : cap < 0.3 ? "#1e3a8a" : cap < 0.36 ? "#b91c1c" : HAIRS[Math.floor(r() * HAIRS.length)]));
    });
    tmpS.setScalar(1);
    for (const m of [body.current!, head.current!, hair.current!]) {
      m.count = chosen.length;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [chosen]);
  // el público "respira": leve movimiento vertical en bloques
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const y = Math.sin(t * 2.1) * 0.015;
    if (body.current) body.current.position.y = y;
    if (head.current) head.current.position.y = y;
    if (hair.current) hair.current.position.y = y;
  });
  return (
    <>
      <instancedMesh ref={body} args={[bodyGeo, undefined, seats.length]} frustumCulled={false}><meshStandardMaterial roughness={0.8} /></instancedMesh>
      <instancedMesh ref={head} args={[headGeo, undefined, seats.length]} frustumCulled={false}><meshStandardMaterial roughness={0.7} /></instancedMesh>
      <instancedMesh ref={hair} args={[hairGeo, undefined, seats.length]} frustumCulled={false}><meshStandardMaterial roughness={0.9} /></instancedMesh>
    </>
  );
}

/* ───────────── pizarra ───────────── */

export function Scoreboard({ score }: { score: Score }) {
  const cv = useMemo(() => scoreboardCanvas(), []);
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [cv]);
  useEffect(() => { drawScoreboard(cv, score, EVENT.home, EVENT.away); tex.needsUpdate = true; }, [cv, tex, score]);
  const [x, z] = polar(0, 152);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 26, 0]}><boxGeometry args={[50, 22, 2]} /><meshStandardMaterial color="#0b0f1a" /></mesh>
      <mesh position={[0, 26, 1.02]}>
        <planeGeometry args={[48, 20.6]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {[-16, 16].map((px) => <mesh key={px} position={[px, 7.5, 0]}><boxGeometry args={[2, 15, 2]} /><meshStandardMaterial color="#3b4252" /></mesh>)}
    </group>
  );
}

/* ───────────── reflectores ───────────── */

function LightBanks({ night }: { night: boolean }) {
  const { lights } = getGeos().roof;
  const glow = useMemo(() => glowTexture(), []);
  const towers = useMemo(() => [32, 328].map((b) => { const [x, z] = polar(b, 142); return [x, z] as const; }), []);
  return (
    <group>
      {lights.map((l, i) => {
        const o = new THREE.Object3D(); o.position.set(...l.pos); o.lookAt(0, 0, -40);
        return (
          <group key={i} position={l.pos} quaternion={o.quaternion}>
            <mesh><boxGeometry args={[5, 1.6, 0.4]} /><meshStandardMaterial color="#1f2937" emissive="#fffbe8" emissiveIntensity={night ? 3 : 0.2} toneMapped={false} /></mesh>
            {night && <sprite scale={[16, 16, 1]} position={[0, 0, 0.6]}><spriteMaterial map={glow} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>}
          </group>
        );
      })}
      {towers.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 24, 0]}><cylinderGeometry args={[0.6, 1, 48, 8]} /><meshStandardMaterial color="#9ca3af" metalness={0.5} roughness={0.5} /></mesh>
          <group position={[0, 50, 0]} rotation-y={Math.atan2(-x, -40 - z)}>
            <mesh rotation-x={0.3}><boxGeometry args={[12, 7, 0.6]} /><meshStandardMaterial color="#1f2937" emissive="#fffbe8" emissiveIntensity={night ? 3 : 0.15} toneMapped={false} /></mesh>
            {night && <sprite scale={[34, 34, 1]} position={[0, 0, 1]}><spriteMaterial map={glow} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>}
          </group>
        </group>
      ))}
    </group>
  );
}

/* ───────────── entorno ───────────── */

function Surroundings({ night }: { night: boolean }) {
  const m = useMemo(() => buildMountains(night), [night]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, 0]} receiveShadow>
        <circleGeometry args={[2000, 64]} />
        <meshStandardMaterial color={night ? "#0c111c" : "#55654a"} roughness={1} />
      </mesh>
      {/* estacionamientos y vialidad alrededor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.4, -20]}>
        <ringGeometry args={[150, 230, 64]} />
        <meshStandardMaterial color={night ? "#141a27" : "#7b8088"} roughness={1} />
      </mesh>
      <mesh geometry={m.terrain}><meshStandardMaterial vertexColors roughness={1} flatShading side={THREE.DoubleSide} /></mesh>
      {night && (
        <points geometry={m.lights}>
          <pointsMaterial vertexColors size={2.6} sizeAttenuation transparent opacity={0.9} depthWrite={false} toneMapped={false} />
        </points>
      )}
    </group>
  );
}

function Lighting({ night }: { night: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    const l = sun.current; if (!l) return;
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -170; c.right = 170; c.top = 170; c.bottom = -170; c.near = 10; c.far = 600;
    c.updateProjectionMatrix();
    l.target.position.set(0, 0, -45); l.target.updateMatrixWorld();
  }, [night]);
  return night ? (
    <>
      <color attach="background" args={["#050913"]} />
      <fog attach="fog" args={["#070b18", 400, 1900]} />
      <Stars radius={1200} depth={200} count={2500} factor={18} fade speed={0.3} />
      <hemisphereLight args={["#bcd2ff", "#1a2214", 0.55]} />
      <ambientLight intensity={0.25} />
      {/* luz combinada de los reflectores */}
      <directionalLight ref={sun} position={[-60, 160, 80]} intensity={2.4} color="#f4f7ff" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04} />
      <directionalLight position={[70, 120, -160]} intensity={1.1} color="#fff6e6" />
      <directionalLight position={[0, 90, 120]} intensity={0.5} color="#e8f0ff" />
    </>
  ) : (
    <>
      <Sky sunPosition={[-120, 90, 160]} turbidity={6} rayleigh={1.2} mieCoefficient={0.004} mieDirectionalG={0.85} distance={5000} />
      <fog attach="fog" args={["#bcd3ea", 700, 2600]} />
      <hemisphereLight args={["#cfe4ff", "#4a5a3a", 0.8]} />
      <directionalLight ref={sun} position={[-120, 150, 160]} intensity={2.6} color="#fff4e2" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04} />
    </>
  );
}

/* ───────────── escena completa ───────────── */

export default function Stadium({ night = true, crowd = 0, hideNear, score, focus }: {
  night?: boolean; crowd?: number; hideNear?: THREE.Vector3; score?: Score; focus?: string;
}) {
  return (
    <group>
      <Lighting night={night} />
      <Surroundings night={night} />
      <Field />
      <Structure night={night} />
      <Seats hideNear={hideNear} focus={focus} />
      {crowd > 0 && <Crowd density={crowd} hideNear={hideNear} />}
      <Scoreboard score={score ?? { away: [0, 1, 0], home: [0, 0, 2], inning: 4, balls: 1, strikes: 2, outs: 1 }} />
      <LightBanks night={night} />
    </group>
  );
}
