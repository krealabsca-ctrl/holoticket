"use client";
// Lienzo 3D único: entrada cinematográfica, plano interactivo, vista desde el asiento y simulación del juego.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls, Line } from "@react-three/drei";
import type CameraControlsImpl from "camera-controls";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { ZONES, type Zone } from "@/lib/stadium";
import Stadium from "./Stadium";
import { Game, type PlayEvent } from "./Players";
import { buildZoneSurface, zoneLabelPoint, zoneOutline, type Score } from "./build";

export type ViewMode = "plano" | "vacio" | "juego";
type Pt = { x: number; y: number; z: number };

const OVERVIEW = { pos: [0, 150, 175] as const, target: [0, 0, -40] as const };

/* Recorrido de entrada: sales del dugout de 3ra, pisas el terreno y la cámara sube a la vista aérea */
const INTRO_SECONDS = 8;
const INTRO_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-29.6, 0.55, -11.4), new THREE.Vector3(-26.5, 1.65, -14.6), new THREE.Vector3(-18, 1.75, -12),
  new THREE.Vector3(-6, 3, -2), new THREE.Vector3(8, 28, 50), new THREE.Vector3(...OVERVIEW.pos),
], false, "centripetal");
const INTRO_TGT = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-8, 2.2, -32), new THREE.Vector3(-2, 1.8, -36), new THREE.Vector3(0, 1.6, -40),
  new THREE.Vector3(0, 3, -60), new THREE.Vector3(0, 0, -50), new THREE.Vector3(...OVERVIEW.target),
], false, "centripetal");
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Rig({ mode, zone, seat, resetKey, intro, onIntroDone, panelOpen }: {
  mode: ViewMode; zone?: Zone; seat?: Pt | null; resetKey: number; intro: boolean; onIntroDone: () => void; panelOpen: boolean;
}) {
  const width = useThree((s) => s.size.width);
  const tall = useThree((s) => s.size.width / s.size.height < 0.9); // móvil en vertical: alejar la cámara
  const cc = useRef<CameraControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const lastInput = useRef(0);
  const introStart = useRef(0);
  const p = useMemo(() => new THREE.Vector3(), []), t = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const c = cc.current; if (!c) return;
    const onStart = () => { lastInput.current = performance.now(); };
    c.addEventListener("controlstart", onStart);
    return () => c.removeEventListener("controlstart", onStart);
  }, []);

  useEffect(() => {
    const c = cc.current; if (!c) return;
    // ACTION se toma de la clase de la instancia (camera-controls viene con drei, sin dependencia extra)
    const ACTION = (c.constructor as typeof CameraControlsImpl).ACTION;
    c.enabled = !intro;
    if (intro) { camera.fov = 58; camera.near = 0.1; camera.updateProjectionMatrix(); c.setFocalOffset(0, 0, 0, false); return; }
    c.smoothTime = 0.55;
    if (mode === "plano" || !seat) {
      // plano de recorte cercano grande en vista aérea = buena precisión de profundidad
      camera.fov = 45; camera.near = 1; camera.updateProjectionMatrix();
      c.minDistance = 25; c.maxDistance = 520; c.minPolarAngle = 0.12; c.maxPolarAngle = 1.38;
      c.azimuthRotateSpeed = 0.6; c.polarRotateSpeed = 0.6; c.dollySpeed = 0.6;
      c.mouseButtons.left = ACTION.ROTATE; c.mouseButtons.right = ACTION.TRUCK; c.mouseButtons.wheel = ACTION.DOLLY; c.mouseButtons.middle = ACTION.DOLLY;
      c.touches.one = ACTION.TOUCH_ROTATE; c.touches.two = ACTION.TOUCH_DOLLY_TRUCK; c.touches.three = ACTION.TOUCH_TRUCK;
      c.zoomTo(1, true);
      // en escritorio el panel tapa la derecha: desplazamos el encuadre para que el estadio quede a la vista
      const shift = panelOpen && width >= 1024 ? 0.16 : 0;
      if (zone) {
        const [tx, ty, tz] = zoneLabelPoint(zone);
        const tgt = new THREE.Vector3(tx, ty - 3, tz), center = new THREE.Vector3(0, 0, -40);
        const back = center.clone().sub(tgt).setY(0).normalize();
        const far = tall ? 1.6 : 1;
        // piso alto: cámara por debajo del techo, mirando hacia la tribuna
        const [dist, up] = zone.ring === 1 ? [95, 12] : [105, 78];
        const pos = tgt.clone().addScaledVector(back, dist * far).add(new THREE.Vector3(0, up * far, 0));
        c.setLookAt(pos.x, pos.y, pos.z, tgt.x, tgt.y, tgt.z, true);
        c.setFocalOffset(shift * 120, 0, 0, true);
      } else {
        const f = tall ? 1.55 : 1;
        c.setLookAt(OVERVIEW.pos[0], OVERVIEW.pos[1] * f, OVERVIEW.target[2] + (OVERVIEW.pos[2] - OVERVIEW.target[2]) * f, ...OVERVIEW.target, true);
        c.setFocalOffset(shift * 230, tall ? 55 : 0, 0, true);
      }
    } else {
      camera.fov = 62; camera.near = 0.08; camera.updateProjectionMatrix();
      c.setFocalOffset(0, 0, 0, true);
      const eye = new THREE.Vector3(seat.x, seat.y + 1.22, seat.z);
      const dir = new THREE.Vector3(0, 1.5, -22).sub(eye).normalize();
      const tgt = eye.clone().addScaledVector(dir, 0.05);
      c.minDistance = 0.01; c.maxDistance = 0.2;
      c.minPolarAngle = 0.35; c.maxPolarAngle = 2.3;
      c.azimuthRotateSpeed = -0.32; c.polarRotateSpeed = -0.32;
      c.mouseButtons.left = ACTION.ROTATE; c.mouseButtons.right = ACTION.NONE; c.mouseButtons.wheel = ACTION.ZOOM; c.mouseButtons.middle = ACTION.NONE;
      c.touches.one = ACTION.TOUCH_ROTATE; c.touches.two = ACTION.TOUCH_ZOOM; c.touches.three = ACTION.NONE;
      c.minZoom = 1; c.maxZoom = 4.5;
      c.smoothTime = 0.9;
      c.setLookAt(eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, true);
    }
  }, [mode, zone, seat, camera, resetKey, intro, panelOpen, width >= 1024, tall]);

  useFrame((_, dt) => {
    const c = cc.current; if (!c) return;
    if (intro) {
      const now = performance.now();
      if (!introStart.current) introStart.current = now;
      const raw = Math.min(1, (now - introStart.current) / 1000 / INTRO_SECONDS);
      const k = easeInOut(raw);
      INTRO_POS.getPoint(k, p); INTRO_TGT.getPoint(k, t);
      c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
      if (raw >= 1) onIntroDone();
      return;
    }
    // giro lento del plano cuando nadie lo toca
    if (mode === "plano" && !zone && performance.now() - lastInput.current > 6000) c.rotate(dt * 0.03, 0, false);
  });

  return <CameraControls ref={cc} makeDefault />;
}

function ZoneOverlays({ active, selected, hover, onHover, onSelect }: {
  active: boolean; selected?: string; hover?: string | null; onHover: (c: string | null) => void; onSelect: (z: Zone) => void;
}) {
  const geos = useMemo(() => ZONES.map((z) => ({ z, geo: buildZoneSurface(z), line: zoneOutline(z) })), []);
  return (
    <group visible={active}>
      {geos.map(({ z, geo, line }) => {
        const on = z.code === selected, hov = z.code === hover;
        const dim = !!selected && !on;
        return (
          <group key={z.code}>
            <mesh geometry={geo} renderOrder={2}
              onPointerOver={(e) => { if (!active) return; e.stopPropagation(); onHover(z.code); document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { if (!active) return; onHover(null); document.body.style.cursor = ""; }}
              onClick={(e) => { if (!active || e.delta > 6) return; e.stopPropagation(); onSelect(z); }}>
              <meshBasicMaterial color={z.color} transparent depthWrite={false} side={THREE.DoubleSide}
                opacity={on || dim ? 0 : hov ? 0.42 : 0.16} toneMapped={false}
                polygonOffset polygonOffsetFactor={-2} />
            </mesh>
            {/* contorno dorado de la sección, como en las taquillas premium */}
            <Line points={line} color={on || hov ? "#FBBF24" : "#e9d9a6"} lineWidth={on || hov ? 2.6 : 1.1}
              transparent opacity={!active || dim ? 0 : on || hov ? 1 : 0.55} depthTest={false} renderOrder={3} />
          </group>
        );
      })}
    </group>
  );
}

/** Proyecta los puntos de las etiquetas a la pantalla y mueve los botones del DOM (sin re-render) */
function LabelProjector({ refs, active }: { refs: RefObject<(HTMLElement | null)[]>; active: boolean }) {
  const pts = useMemo(() => ZONES.map((z) => new THREE.Vector3(...zoneLabelPoint(z))), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const els = refs.current; if (!els) return;
    pts.forEach((p, i) => {
      const el = els[i]; if (!el) return;
      v.copy(p).project(camera);
      const visible = active && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.style.visibility = visible ? "visible" : "hidden";
      if (visible) el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%,-50%)`;
    });
  });
  return null;
}

function SeatMarker({ p }: { p: Pt }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.getElapsedTime();
    g.current.position.y = p.y + 4 + Math.sin(t * 3) * 0.5;
    g.current.rotation.y = t * 1.5;
  });
  return (
    <group>
      <group ref={g} position={[p.x, p.y + 4, p.z]}>
        <mesh rotation-x={Math.PI}><coneGeometry args={[1.1, 2.6, 4]} /><meshStandardMaterial color="#FBBF24" emissive="#FBBF24" emissiveIntensity={1.2} toneMapped={false} /></mesh>
      </group>
      <mesh position={[p.x, p.y + 0.6, p.z]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.8, 1.3, 32]} /><meshBasicMaterial color="#FBBF24" toneMapped={false} /></mesh>
    </group>
  );
}

const START_SCORE: Score = { away: [0, 1, 0], home: [0, 0, 2], inning: 4, balls: 1, strikes: 2, outs: 1 };

type Props = {
  mode: ViewMode; zone?: Zone; seat?: Pt | null; night: boolean;
  hoverZone?: string | null; onHoverZone: (c: string | null) => void; onSelectZone: (z: Zone) => void;
  resetKey?: number; intro?: boolean; onIntroDone?: () => void; panelOpen?: boolean;
};

function Scene(props: Props & { labelRefs: RefObject<(HTMLElement | null)[]> }) {
  const { mode, zone, seat, night, hoverZone, onHoverZone, onSelectZone, resetKey, intro = false, onIntroDone, labelRefs } = props;
  const hide = useMemo(() => (seat && mode !== "plano" ? new THREE.Vector3(seat.x, seat.y, seat.z) : undefined), [seat, mode]);
  const [score, setScore] = useState<Score>(START_SCORE);
  // el marcador reacciona a la jugada: conteo a cero tras el batazo
  const onEvent = (e: PlayEvent) => {
    if (e === "hit") setScore((s) => ({ ...s, balls: 0, strikes: 0 }));
    if (e === "reset") setScore(START_SCORE);
  };
  const planoActive = mode === "plano" && !intro;
  return (
    <>
      <Stadium night={night} crowd={mode === "juego" ? 0.9 : 0} hideNear={hide} score={score} focus={planoActive ? zone?.code : undefined} />
      {mode === "juego" && <Game onEvent={onEvent} />}
      <ZoneOverlays active={planoActive} selected={zone?.code} hover={hoverZone} onHover={onHoverZone} onSelect={onSelectZone} />
      <LabelProjector refs={labelRefs} active={planoActive} />
      {planoActive && seat && <SeatMarker p={seat} />}
      <Rig mode={mode} zone={zone} seat={seat} resetKey={resetKey ?? 0} intro={intro} onIntroDone={onIntroDone ?? (() => {})} panelOpen={props.panelOpen ?? true} />
    </>
  );
}

export default function StadiumCanvas(props: Props) {
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const { zone, hoverZone, onHoverZone, onSelectZone } = props;
  return (
    <div className="absolute inset-0">
      <Canvas shadows dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [...OVERVIEW.pos], fov: 45, near: 1, far: 6000 }}
        onPointerMissed={() => onHoverZone(null)}>
        <Suspense fallback={null}><Scene {...props} labelRefs={labelRefs} /></Suspense>
      </Canvas>
      {/* etiquetas de zona: capa DOM sobre el lienzo, movida por LabelProjector */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {ZONES.map((z, i) => {
          const on = z.code === zone?.code, hov = z.code === hoverZone, dim = !!zone && !on;
          return (
            <button key={z.code} ref={(el) => { labelRefs.current[i] = el; }} style={{ ["--c" as string]: z.color, visibility: "hidden" }}
              onClick={() => onSelectZone(z)} onMouseEnter={() => onHoverZone(z.code)} onMouseLeave={() => onHoverZone(null)}
              className={`ht-zone-pill pointer-events-auto absolute left-0 top-0 ${on || hov ? "is-on" : ""} ${dim ? "is-hidden" : ""}`}>
              <b>{z.code}</b><span>${z.price}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
