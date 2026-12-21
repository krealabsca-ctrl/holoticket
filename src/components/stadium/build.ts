// Constructores procedurales del Estadio Monumental (three.js puro, sin React).
import * as THREE from "three";
import {
  BASE, BLEACH, DEG, LOWER, MOUND, UPPER, ZONES, alongRow, bowlR, bowlStart, fenceR, polar, rowBearing, rowD, rowY,
  type Deck, type Zone,
} from "@/lib/stadium";

/* ───────────── utilidades ───────────── */

class Geo {
  pos: number[] = []; col: number[] = []; uv: number[] = [];
  private c = new THREE.Color();
  tri(a: number[], b: number[], c: number[], color: THREE.ColorRepresentation, uva = [0, 0], uvb = [0, 0], uvc = [0, 0]) {
    this.c.set(color);
    this.pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b);
    this.uv.push(...uva, ...uvb, ...uvc);
  }
  /** a-b-c-d en orden (contorno) */
  quad(a: number[], b: number[], c: number[], d: number[], color: THREE.ColorRepresentation, uv?: number[][]) {
    const u = uv ?? [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.tri(a, b, c, color, u[0], u[1], u[2]);
    this.tri(a, c, d, color, u[0], u[2], u[3]);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

/** Pseudo-aleatorio determinista */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function samples(from: number, to: number, step: number) {
  const n = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
}

const P = (b: number, D: number, y: number) => {
  const [x, z] = polar(b, bowlR(b, D));
  return [x, y, z];
};

/* ───────────── tribunas (concreto escalonado) ───────────── */

export function buildDeck(deck: Deck, opts: { tread: string; riser: string; wall: string }) {
  const g = new Geo();
  for (let k = 0; k < deck.rows; k++) {
    const D = rowD(deck, k), D2 = D + deck.depth, y = rowY(deck, k), y2 = y + deck.rise;
    const s = bowlStart(deck, D2);
    const bs = samples(s, 360 - s, 0.6);
    for (let i = 0; i < bs.length - 1; i++) {
      const b0 = bs[i], b1 = bs[i + 1];
      // pisada
      g.quad(P(b0, D, y), P(b1, D, y), P(b1, D2, y), P(b0, D2, y), opts.tread);
      // contrahuella
      g.quad(P(b0, D2, y), P(b1, D2, y), P(b1, D2, y2), P(b0, D2, y2), opts.riser);
      if (k === 0 && deck === LOWER) g.quad(P(b0, D, 0), P(b1, D, 0), P(b1, D, y), P(b0, D, y), opts.wall);
    }
    // tapas laterales escalonadas (los extremos de la tribuna)
    for (const b of [s, 360 - s]) {
      const flip = b > 180;
      const a = P(b, D, deck === UPPER ? y - 1.6 : 0), bb = P(b, D2, deck === UPPER ? y - 1.6 : 0), c = P(b, D2, y2), d = P(b, D, y2);
      if (flip) g.quad(a, d, c, bb, opts.riser); else g.quad(a, bb, c, d, opts.riser);
    }
  }
  return g.build();
}

/** Muros: fondo del piso bajo (palcos/suites), losa inferior del piso alto y fachada */
export function buildShell() {
  const concrete = new Geo(); // losas y fachada
  const glass = new Geo(); // banda de suites
  const ribbon = new Geo(); // pantalla LED del piso alto
  // fondo del piso bajo: palcos con vidrio
  {
    const D = rowD(LOWER, LOWER.rows), y0 = rowY(LOWER, LOWER.rows), y1 = UPPER.y0 - 1.6;
    const s = bowlStart(LOWER, D);
    const bs = samples(s, 360 - s, 0.8);
    let u = 0;
    for (let i = 0; i < bs.length - 1; i++) {
      const a = P(bs[i], D, y0), b = P(bs[i + 1], D, y0);
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      glass.quad(a, b, P(bs[i + 1], D, y1), P(bs[i], D, y1), "#ffffff", [[u / 6, 0], [(u + len) / 6, 0], [(u + len) / 6, 1], [u / 6, 1]]);
      u += len;
      // techo del pasillo (concourse) bajo el piso alto
      concrete.quad(P(bs[i], UPPER.D0, y1), P(bs[i + 1], UPPER.D0, y1), P(bs[i + 1], D, y1), P(bs[i], D, y1), "#3a4150");
    }
  }
  // piso alto: fascia LED + losa inferior inclinada + fachada trasera
  {
    const Dend = rowD(UPPER, UPPER.rows), yTop = rowY(UPPER, UPPER.rows);
    const s = bowlStart(UPPER, UPPER.D0);
    const bs = samples(s, 360 - s, 0.6);
    let u = 0;
    for (let i = 0; i < bs.length - 1; i++) {
      const b0 = bs[i], b1 = bs[i + 1];
      const a = P(b0, UPPER.D0, UPPER.y0 - 1.6), b = P(b1, UPPER.D0, UPPER.y0 - 1.6);
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      ribbon.quad(a, b, P(b1, UPPER.D0, UPPER.y0), P(b0, UPPER.D0, UPPER.y0), "#ffffff",
        [[u / 75, 0], [(u + len) / 75, 0], [(u + len) / 75, 1], [u / 75, 1]]);
      u += len;
      // losa inferior (se ve desde el piso bajo)
      const bEnd0 = Math.max(b0, bowlStart(UPPER, Dend)), bEnd1 = Math.min(b1, 360 - bowlStart(UPPER, Dend));
      if (bEnd1 > bEnd0) {
        concrete.quad(P(b1, UPPER.D0, UPPER.y0 - 1.6), P(b0, UPPER.D0, UPPER.y0 - 1.6), P(bEnd0, Dend, yTop - 1.2), P(bEnd1, Dend, yTop - 1.2), "#505868");
        // fachada
        const col = i % 14 < 2 ? "#e2e6ec" : i % 14 < 4 ? "#8f98a6" : "#6b7484";
        concrete.quad(P(bEnd0, Dend, 0), P(bEnd1, Dend, 0), P(bEnd1, Dend, yTop + 1.4), P(bEnd0, Dend, yTop + 1.4), col);
        // barandal superior
        concrete.quad(P(bEnd0, Dend - 0.3, yTop + 1.4), P(bEnd1, Dend - 0.3, yTop + 1.4), P(bEnd1, Dend, yTop + 1.4), P(bEnd0, Dend, yTop + 1.4), "#aab1bb");
      }
    }
  }
  return { concrete: concrete.build(), glass: glass.build(), ribbon: ribbon.build() };
}

/** Tribunas de butacas de los jardines (dos bloques) */
export function buildBleachers() {
  const g = new Geo();
  for (const [from, to] of [[8, 44], [316, 352]]) {
    for (let k = 0; k < BLEACH.rows; k++) {
      const y = BLEACH.y0 + k * BLEACH.rise, y2 = y + BLEACH.rise;
      const bs = samples(from, to, 0.5);
      const R = (b: number, dk = 0) => fenceR(b) + BLEACH.gap + (k + dk) * BLEACH.depth;
      const Q = (b: number, r: number, yy: number) => { const [x, z] = polar(b, r); return [x, yy, z]; };
      for (let i = 0; i < bs.length - 1; i++) {
        const b0 = bs[i], b1 = bs[i + 1];
        g.quad(Q(b0, R(b0), y), Q(b0, R(b0, 1), y), Q(b1, R(b1, 1), y), Q(b1, R(b1), y), "#9aa3ad");
        g.quad(Q(b0, R(b0, 1), y), Q(b0, R(b0, 1), y2), Q(b1, R(b1, 1), y2), Q(b1, R(b1, 1), y), "#7d8692");
        if (k === 0) g.quad(Q(b0, R(b0), 0), Q(b0, R(b0), y), Q(b1, R(b1), y), Q(b1, R(b1), 0), "#1d2b4f");
        if (k === BLEACH.rows - 1) g.quad(Q(b0, R(b0, 1), 0), Q(b1, R(b1, 1), 0), Q(b1, R(b1, 1), y2 + 1.2), Q(b0, R(b0, 1), y2 + 1.2), "#c9ced6");
      }
      for (const b of [from, to]) {
        const a = Q(b, R(b), 0), bb = Q(b, R(b, 1), 0), c = Q(b, R(b, 1), y2), d = Q(b, R(b), y2);
        if (b === from) g.quad(a, d, c, bb, "#7d8692"); else g.quad(a, bb, c, d, "#7d8692");
      }
      // pasillo entre la cerca y la tribuna
      if (k === 0) for (let i = 0; i < bs.length - 1; i++) {
        const b0 = bs[i], b1 = bs[i + 1];
        g.quad(Q(b0, fenceR(b0), 3.15), Q(b1, fenceR(b1), 3.15), Q(b1, R(b1), 3.15), Q(b0, R(b0), 3.15), "#2a3348");
      }
    }
  }
  return g.build();
}

/* ───────────── asientos ───────────── */

export type SeatInfo = { x: number; y: number; z: number; yaw: number; b: number; ring: 0 | 1 | 2; k: number };

const facing = (x: number, z: number) => Math.atan2(0 - x, -24 - z); // mira al infield

export function buildSeats(): SeatInfo[] {
  const out: SeatInfo[] = [];
  const SP = 0.52, BLOCK = 22, AISLE = 1.25;
  const march = (pts: { x: number; z: number; b: number }[], y: number, ring: 0 | 1 | 2, k: number) => {
    let acc = 0.6, n = 0, next = 0.6;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i];
      const seg = Math.hypot(c.x - a.x, c.z - a.z);
      while (next <= acc + seg) {
        const t = (next - acc) / seg;
        const x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t, b = a.b + (c.b - a.b) * t;
        out.push({ x, y, z, yaw: facing(x, z), b, ring, k });
        n++;
        next += n % BLOCK === 0 ? AISLE : SP;
      }
      acc += seg;
    }
  };
  for (const [deck, ring] of [[LOWER, 0], [UPPER, 1]] as const) {
    for (let k = 0; k < deck.rows; k++) {
      const D = rowD(deck, k) + deck.depth * 0.5, y = rowY(deck, k);
      const s = bowlStart(deck, rowD(deck, k) + deck.depth) + 0.3;
      const pts = samples(s, 360 - s, 0.06).map((b) => { const [x, z] = polar(b, bowlR(b, D)); return { x, z, b }; });
      march(pts, y, ring, k);
    }
  }
  for (const [from, to] of [[8.6, 43.4], [316.6, 351.4]]) {
    for (let k = 0; k < BLEACH.rows; k++) {
      const y = BLEACH.y0 + k * BLEACH.rise;
      const pts = samples(from, to, 0.05).map((b) => {
        const [x, z] = polar(b, fenceR(b) + BLEACH.gap + (k + 0.5) * BLEACH.depth); return { x, z, b };
      });
      march(pts, y, 2, k);
    }
  }
  return out;
}

export function seatGeometry() {
  const cushion = new THREE.BoxGeometry(0.46, 0.08, 0.42).translate(0, 0.42, 0.04);
  const back = new THREE.BoxGeometry(0.46, 0.46, 0.06).translate(0, 0.66, -0.2).rotateX(0.0);
  const g = mergeBoxes([cushion, back]);
  return g;
}

export function mergeBoxes(list: THREE.BufferGeometry[]) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g;
}

export const SEAT_BLUES = ["#2f80c8", "#3b8fd6", "#4a9fe0", "#2a6fb3", "#5aaee6"];

/* ───────────── zonas (superficies clicables del plano) ───────────── */

export function buildZoneSurface(z: Zone) {
  const g = new Geo();
  const lift = 1.35;
  if (z.ring === 2) {
    const k1 = BLEACH.rows;
    const bs = samples(z.from, z.to, 0.5);
    for (let i = 0; i < bs.length - 1; i++) {
      const b0 = bs[i], b1 = bs[i + 1];
      const Q = (b: number, kk: number) => {
        const [x, zz] = polar(b, fenceR(b) + BLEACH.gap + kk * BLEACH.depth);
        return [x, BLEACH.y0 + kk * BLEACH.rise + lift, zz];
      };
      g.quad(Q(b0, 0), Q(b0, k1), Q(b1, k1), Q(b1, 0), "#fff");
    }
    return g.build();
  }
  const deck = z.ring === 0 ? LOWER : UPPER;
  const steps = 8, NT = 90;
  const edge = (D: number) => {
    const end = bowlStart(deck, D);
    return [Math.max(rowBearing(z.from, deck.D0, D), end), Math.min(rowBearing(z.to, deck.D0, D), 360 - end)];
  };
  for (let j = 0; j < steps; j++) {
    const ka = (deck.rows * j) / steps, kb = (deck.rows * (j + 1)) / steps;
    const Da = deck.D0 + ka * deck.depth, Db = deck.D0 + kb * deck.depth;
    const ya = deck.y0 + ka * deck.rise + lift, yb = deck.y0 + kb * deck.rise + lift;
    const [a0, a1] = edge(Da), [b0, b1] = edge(Db);
    if (a1 <= a0 || b1 <= b0) continue;
    for (let i = 0; i < NT; i++) {
      const t0 = i / NT, t1 = (i + 1) / NT;
      g.quad(P(a0 + (a1 - a0) * t0, Da, ya), P(a0 + (a1 - a0) * t1, Da, ya), P(b0 + (b1 - b0) * t1, Db, yb), P(b0 + (b1 - b0) * t0, Db, yb), "#fff");
    }
  }
  return g.build();
}

/** Contorno de la zona (para la línea dorada del plano) */
export function zoneOutline(z: Zone): [number, number, number][] {
  const lift = 1.45;
  const pts: [number, number, number][] = [];
  if (z.ring === 2) {
    const Q = (b: number, kk: number) => {
      const [x, zz] = polar(b, fenceR(b) + BLEACH.gap + kk * BLEACH.depth);
      return [x, BLEACH.y0 + kk * BLEACH.rise + lift, zz] as [number, number, number];
    };
    const bs = samples(z.from, z.to, 1);
    bs.forEach((b) => pts.push(Q(b, 0)));
    [...bs].reverse().forEach((b) => pts.push(Q(b, BLEACH.rows)));
    pts.push(pts[0]);
    return pts;
  }
  const deck = z.ring === 0 ? LOWER : UPPER;
  const Dlast = deck.D0 + deck.rows * deck.depth;
  const edge = (D: number) => {
    const end = bowlStart(deck, D);
    return [Math.max(rowBearing(z.from, deck.D0, D), end), Math.min(rowBearing(z.to, deck.D0, D), 360 - end)];
  };
  const at = (b: number, D: number) => {
    const k = (D - deck.D0) / deck.depth;
    return P(b, D, deck.y0 + k * deck.rise + lift) as [number, number, number];
  };
  const [a0, a1] = edge(deck.D0), [b0, b1] = edge(Dlast);
  const N = 60;
  for (let i = 0; i <= N; i++) pts.push(at(a0 + ((a1 - a0) * i) / N, deck.D0));
  for (let j = 1; j <= 8; j++) { const D = deck.D0 + ((Dlast - deck.D0) * j) / 8; pts.push(at(edge(D)[1], D)); }
  for (let i = N; i >= 0; i--) pts.push(at(b0 + ((b1 - b0) * i) / N, Dlast));
  for (let j = 7; j >= 0; j--) { const D = deck.D0 + ((Dlast - deck.D0) * j) / 8; pts.push(at(edge(D)[0], D)); }
  return pts;
}

/** Zona a la que pertenece un asiento 3D */
export function seatZone(s: SeatInfo) {
  if (s.ring === 2) return ZONES.find((z) => z.ring === 2 && s.b >= z.from && s.b <= z.to)?.code;
  const deck = s.ring === 0 ? LOWER : UPPER;
  const D = rowD(deck, s.k) + deck.depth * 0.5;
  const phi2 = s.b > 180 ? 360 - s.b : s.b;
  let fb = s.b;
  if (phi2 < 135) {
    const sAlong = D / Math.tan((phi2 - 45) * DEG);
    const phi = 45 + Math.atan2(deck.D0, sAlong) / DEG;
    fb = s.b <= 180 ? phi : 360 - phi;
  }
  return ZONES.find((z) => z.ring === s.ring && fb >= z.from && fb <= z.to)?.code;
}

export function zoneLabelPoint(z: Zone): [number, number, number] {
  const mid = (z.from + z.to) / 2;
  if (z.ring === 2) {
    const [x, zz] = polar(mid, fenceR(mid) + BLEACH.gap + BLEACH.rows * BLEACH.depth * 0.5);
    return [x, BLEACH.y0 + BLEACH.rows * BLEACH.rise * 0.5 + 4, zz];
  }
  const deck = z.ring === 0 ? LOWER : UPPER;
  const k = Math.round(deck.rows * (z.ring === 0 ? 0.05 : 0.9)), end = bowlStart(deck, deck.D0 + deck.depth) + 1;
  const b = alongRow(deck, k, Math.max(z.from, end), Math.min(z.to, 360 - end), 0.5);
  const p = P(b, rowD(deck, k) + deck.depth * 0.45, deck.y0 + k * deck.rise + (z.ring === 0 ? 1.2 : 9));
  return p as [number, number, number];
}

/* ───────────── techo de aletas blancas ───────────── */

export function buildRoof() {
  const panels = new Geo(), steel = new Geo();
  const Dback = rowD(UPPER, UPPER.rows) + 1.5, Dfront = UPPER.D0 + 3;
  const yBack = rowY(UPPER, UPPER.rows) + 9, yFront = yBack - 3.5;
  const s = bowlStart(UPPER, Dback) - 4;
  // paneles cada ~7.5 m medidos en el borde trasero
  const bs: number[] = [];
  for (let b = s; b <= 360 - s;) {
    bs.push(b);
    const r = bowlR(b, Dback);
    b += Math.max(1.6, (7.5 / r) / DEG);
  }
  const lights: { pos: [number, number, number]; target: [number, number, number] }[] = [];
  for (let i = 0; i < bs.length - 1; i++) {
    const b0 = bs[i], b1 = bs[i + 1];
    const NU = 6, NV = 8;
    const pt = (u: number, v: number) => {
      // gap en forma de V: estrecho adelante, ancho atrás
      const gap = 0.04 + 0.16 * v;
      const bu = b0 + (b1 - b0) * (gap / 2 + u * (1 - gap));
      const D = Dfront + (Dback - Dfront) * v;
      const arch = Math.sin(Math.PI * u) * (0.6 + 1.6 * v);
      const y = yFront + (yBack - yFront) * Math.pow(v, 1.4) + arch;
      return P(bu, D, y);
    };
    for (let a = 0; a < NU; a++) for (let c = 0; c < NV; c++) {
      const u0 = a / NU, u1 = (a + 1) / NU, v0 = c / NV, v1 = (c + 1) / NV;
      panels.quad(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), "#f4f6f9");
    }
    // mástil trasero y tensor
    const bm = b0;
    const base = P(bm, Dback - 0.6, rowY(UPPER, UPPER.rows) + 1.4), top = P(bm, Dback + 1.2, yBack + 4.5);
    tube(steel, base, top, 0.35, "#d7dbe2");
    tube(steel, top, P(bm, Dfront + 6, yFront + 1.5), 0.08, "#c0c6cf");
    if (i % 3 === 1) {
      const bmid = (b0 + b1) / 2;
      lights.push({ pos: P(bmid, Dfront + 0.5, yFront - 0.6) as [number, number, number], target: [0, 0, -40] });
    }
  }
  return { panels: panels.build(), steel: steel.build(), lights };
}

function tube(g: Geo, a: number[], b: number[], r: number, color: string) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A).normalize();
  const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s1 = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(r);
  const s2 = new THREE.Vector3().crossVectors(d, s1).normalize().multiplyScalar(r);
  const corners = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
  for (let i = 0; i < 4; i++) {
    const c0 = corners[i], c1 = corners[(i + 1) % 4];
    g.quad(A.clone().add(c0).toArray(), A.clone().add(c1).toArray(), B.clone().add(c1).toArray(), B.clone().add(c0).toArray(), color);
  }
}

/* ───────────── cerca, postes y pantalla ───────────── */

export function buildWall() {
  const g = new Geo();
  const bs = samples(-45, 45, 0.4);
  const H = 3.2;
  let u = 0;
  for (let i = 0; i < bs.length - 1; i++) {
    const b0 = (bs[i] + 360) % 360, b1 = (bs[i + 1] + 360) % 360;
    const [x0, z0] = polar(b0, fenceR(b0)), [x1, z1] = polar(b1, fenceR(b1));
    const len = Math.hypot(x1 - x0, z1 - z0);
    g.quad([x0, 0, z0], [x1, 0, z1], [x1, H, z1], [x0, H, z0], "#ffffff", [[u / 24, 0], [(u + len) / 24, 0], [(u + len) / 24, 1], [u / 24, 1]]);
    u += len;
  }
  return g.build();
}

/** Línea amarilla sobre la cerca */
export function buildWallCap() {
  const g = new Geo();
  const bs = samples(-45, 45, 0.4);
  for (let i = 0; i < bs.length - 1; i++) {
    const b0 = (bs[i] + 360) % 360, b1 = (bs[i + 1] + 360) % 360;
    const [x0, z0] = polar(b0, fenceR(b0)), [x1, z1] = polar(b1, fenceR(b1));
    const [x2, z2] = polar(b0, fenceR(b0) + 0.35), [x3, z3] = polar(b1, fenceR(b1) + 0.35);
    g.quad([x0, 3.2, z0], [x2, 3.2, z2], [x3, 3.2, z3], [x1, 3.2, z1], "#facc15");
  }
  return g.build();
}

/* ───────────── montañas de Caracas ───────────── */

function noise2(x: number, y: number) {
  const h = (i: number, j: number) => {
    let n = i * 374761393 + j * 668265263; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}
function fbm(x: number, y: number) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < 5; i++) { v += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; }
  return v;
}

export function buildMountains(night: boolean) {
  const g = new Geo();
  const NA = 240, NR = 28, R0 = 420, R1 = 2000;
  const height = (a: number, r: number) => {
    const t = (r - R0) / (R1 - R0);
    // el Ávila al norte (detrás del jardín izquierdo-central) es más alto
    const north = Math.pow(Math.max(0, Math.cos(a - 0.35)), 2);
    const ridge = fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + r / 300) * (120 + 330 * north);
    return Math.max(0, ridge * Math.min(1, t * 2.2) * (1 - t * 0.3) - 30);
  };
  const pt = (i: number, j: number) => {
    const a = (i / NA) * Math.PI * 2, r = R0 + (R1 - R0) * Math.pow(j / NR, 1.3);
    return [Math.sin(a) * r, height(a, r), -Math.cos(a) * r];
  };
  const color = (p: number[]) => {
    const h = p[1];
    if (night) return h < 40 ? "#0d1424" : "#0b1222";
    return h < 25 ? "#7d9257" : h < 120 ? "#5f8447" : "#4e7440";
  };
  for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    g.quad(a, d, c, b, color(c));
  }
  // luces de la ciudad / barrios sobre las laderas bajas
  const lights: number[] = [];
  const lc: number[] = [];
  const rand = rng(7);
  const col = new THREE.Color();
  for (let n = 0; n < 6000; n++) {
    const a = rand() * Math.PI * 2;
    // menos luces hacia el Ávila (norte), más hacia la ciudad
    if (Math.cos(a - 0.35) > 0.55 && rand() < 0.8) continue;
    const r = R0 - 40 + Math.pow(rand(), 1.4) * 1100;
    const hgt = r > R0 ? height(a, r) : 0;
    if (hgt > 110) continue;
    lights.push(Math.sin(a) * r, hgt + 1.5, -Math.cos(a) * r);
    col.set(rand() < 0.75 ? "#ffcf7a" : rand() < 0.5 ? "#ffffff" : "#ff9a4a");
    lc.push(col.r, col.g, col.b);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(lights, 3));
  lg.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3));
  return { terrain: g.build(), lights: lg };
}

/* ───────────── texturas en canvas ───────────── */

export const FIELD = { x0: -150, x1: 150, z0: -168, z1: 46, ppm: 7 };

export function fieldTexture() {
  const W = Math.round((FIELD.x1 - FIELD.x0) * FIELD.ppm), H = Math.round((FIELD.z1 - FIELD.z0) * FIELD.ppm);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!;
  // mundo → canvas
  c.setTransform(FIELD.ppm, 0, 0, FIELD.ppm, -FIELD.x0 * FIELD.ppm, -FIELD.z0 * FIELD.ppm);
  const GRASS_A = "#2f8a3a", GRASS_B = "#3c9a45", DIRT = "#b5653a", DIRT_D = "#a2582f", CHALK = "#f5f5f0";

  // césped de fondo (foul) solo dentro de la huella del estadio
  const foot = new Path2D();
  for (let b = 46; b <= 314; b += 0.5) { const rr = bowlR(b, 40); const [x, z] = polar(b, rr > 0 ? Math.min(rr, 125) : 125); b === 46 ? foot.moveTo(x, z) : foot.lineTo(x, z); }
  for (let t = -44; t <= 44; t += 0.5) { const b = (t + 360) % 360; const [x, z] = polar(b, fenceR(b) + 24); foot.lineTo(x, z); }
  foot.closePath();
  c.clip(foot);
  c.fillStyle = GRASS_A; c.fillRect(FIELD.x0, FIELD.z0, FIELD.x1 - FIELD.x0, FIELD.z1 - FIELD.z0);

  // tierra frente a las tribunas (pista de advertencia en foul)
  c.save();
  c.beginPath();
  for (let b = 52; b <= 308; b += 0.5) { const [x, z] = polar(b, bowlR(b, LOWER.D0)); b === 52 ? c.moveTo(x, z) : c.lineTo(x, z); }
  c.strokeStyle = DIRT; c.lineWidth = 9; c.stroke();
  c.restore();

  // zona de tierra amplia detrás del home
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 17.5, (40) * DEG, (140) * DEG); c.closePath();
  c.fillStyle = DIRT; c.fill();

  // jardín: franjas de corte
  const fair = new Path2D();
  fair.moveTo(0, 0);
  for (let t = -45; t <= 45; t += 0.5) { const b = (t + 360) % 360; const [x, z] = polar(b, fenceR(b)); fair.lineTo(x, z); }
  fair.closePath();
  c.save(); c.clip(fair);
  for (let i = -40; i < 40; i++) {
    c.fillStyle = i % 2 ? GRASS_A : GRASS_B;
    c.save(); c.rotate(45 * DEG); c.fillRect(i * 6.1, -200, 6.1, 400); c.restore();
  }
  // patrón cruzado tenue
  c.globalAlpha = 0.22;
  for (let i = -40; i < 40; i += 2) {
    c.fillStyle = "#1f6f2c";
    c.save(); c.rotate(-45 * DEG); c.fillRect(i * 6.1, -200, 6.1, 400); c.restore();
  }
  c.globalAlpha = 1;
  c.restore();

  // pista de advertencia
  c.save(); c.clip(fair);
  c.beginPath();
  for (let t = -46; t <= 46; t += 0.5) { const b = (t + 360) % 360; const [x, z] = polar(b, fenceR(b) - 2.3); t === -46 ? c.moveTo(x, z) : c.lineTo(x, z); }
  c.strokeStyle = DIRT_D; c.lineWidth = 4.6; c.stroke();
  c.restore();

  // tierra del infield (arco de 95 ft desde la goma)
  c.beginPath();
  c.moveTo(0, 1.5);
  c.arc(0, -MOUND, 29, 195 * DEG, 345 * DEG);
  c.closePath();
  c.fillStyle = DIRT; c.fill();

  // césped del infield
  const g = BASE - 1.6;
  c.save(); c.translate(0, -BASE / Math.SQRT2); c.rotate(45 * DEG);
  c.fillStyle = GRASS_B; c.fillRect(-g / 2 - 0.4, -g / 2 - 0.4, g + 0.8, g + 0.8);
  c.restore();
  // senderos home→1ra y home→3ra
  c.strokeStyle = DIRT; c.lineWidth = 1.8; c.lineCap = "round";
  for (const s of [1, -1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(s * BASE / Math.SQRT2, -BASE / Math.SQRT2); c.stroke(); }
  // recortes de las bases, home y montículo
  const bases: [number, number][] = [[BASE / Math.SQRT2, -BASE / Math.SQRT2], [0, -BASE * Math.SQRT2], [-BASE / Math.SQRT2, -BASE / Math.SQRT2]];
  c.fillStyle = DIRT;
  for (const [x, z] of bases) { c.beginPath(); c.arc(x, z, 3.6, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.arc(0, 0, 4.0, 0, Math.PI * 2); c.fill();
  c.fillStyle = DIRT_D; c.beginPath(); c.arc(0, -MOUND, 2.75, 0, Math.PI * 2); c.fill();

  // líneas de cal
  c.strokeStyle = CHALK; c.lineWidth = 0.14;
  for (const b of [45, 315]) { const [x, z] = polar(b, fenceR(b)); c.beginPath(); c.moveTo(0, 0); c.lineTo(x, z); c.stroke(); }
  // cajas de bateo
  c.lineWidth = 0.08;
  for (const s of [1, -1]) c.strokeRect(s > 0 ? 0.45 : -1.67, -0.9, 1.22, 1.83);
  c.strokeRect(-0.55, 0.9, 1.1, 2.4);
  // círculo de espera
  for (const s of [1, -1]) { c.beginPath(); c.arc(s * 11, 8, 0.8, 0, Math.PI * 2); c.stroke(); }
  // cajas de coach
  for (const s of [1, -1]) c.strokeRect(s > 0 ? 21 : -27, -12 - s * 0, 6, 3);

  // ruido sutil para que no se vea plano
  c.setTransform(1, 0, 0, 1, 0, 0);
  const img = c.getImageData(0, 0, W, H), d = img.data;
  const r = rng(11);
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (r() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function wallTexture() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 136;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#12305e"; c.fillRect(0, 0, 1024, 136);
  const ads = [["HOLOTICKET", "#FBBF24", "#0B1020"], ["MIRA TU PUESTO", "#0B1020", "#ffffff"], ["CARACAS 2026", "#ffffff", "#12305e"], ["⚾ CLÁSICO", "#b91c1c", "#ffffff"]];
  ads.forEach(([t, bg, fg], i) => {
    c.fillStyle = bg; c.fillRect(i * 256 + 6, 14, 244, 108);
    c.fillStyle = fg; c.font = "900 46px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(t, i * 256 + 128, 70, 228);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function ribbonTexture() {
  const cv = document.createElement("canvas"); cv.width = 2048; cv.height = 64;
  const c = cv.getContext("2d")!;
  const gr = c.createLinearGradient(0, 0, 2048, 0);
  gr.addColorStop(0, "#0f1d4a"); gr.addColorStop(0.5, "#1e2f6e"); gr.addColorStop(1, "#0f1d4a");
  c.fillStyle = gr; c.fillRect(0, 0, 2048, 64);
  c.font = "800 34px Inter, Arial, sans-serif"; c.textBaseline = "middle";
  let x = 24;
  const items: [string, string][] = [["HOLOTICKET", ""], ["PALCO HOME", "DESDE $60"], ["PLATEA", "DESDE $35"], ["MEDIO CENTRAL", "DESDE $25"], ["MEDIO", "DESDE $18"], ["JARDINES", "DESDE $10"]];
  for (const [a, b] of items) {
    c.fillStyle = "#ffffff"; c.fillText(a, x, 34); x += c.measureText(a).width + 14;
    if (b) { c.fillStyle = "#FBBF24"; c.fillText(b, x, 34); x += c.measureText(b).width; }
    c.fillStyle = "#FBBF24"; c.fillText("  ·  ", x, 34); x += c.measureText("  ·  ").width;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function suitesTexture() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#1b2233"; c.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 4; i++) {
    const gr = c.createLinearGradient(0, 8, 0, 56);
    gr.addColorStop(0, "#ffd89a"); gr.addColorStop(1, "#8a6a3a");
    c.fillStyle = gr; c.fillRect(i * 64 + 4, 10, 56, 44);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type Score = { away: number[]; home: number[]; inning: number; balls: number; strikes: number; outs: number };

export function scoreboardCanvas() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 440;
  return cv;
}

export function drawScoreboard(cv: HTMLCanvasElement, s: Score, home: string, away: string) {
  const c = cv.getContext("2d")!;
  c.fillStyle = "#050814"; c.fillRect(0, 0, cv.width, cv.height);
  const gr = c.createLinearGradient(0, 0, 0, 80);
  gr.addColorStop(0, "#1e3a8a"); gr.addColorStop(1, "#0b1020");
  c.fillStyle = gr; c.fillRect(0, 0, cv.width, 80);
  c.fillStyle = "#FBBF24"; c.font = "900 50px Inter, Arial, sans-serif"; c.textBaseline = "middle";
  c.fillText("HOLOTICKET", 28, 42);
  c.fillStyle = "#ffffff"; c.font = "700 32px Inter, Arial, sans-serif"; c.textAlign = "right";
  c.fillText("ESTADIO MONUMENTAL", 996, 42);
  c.textAlign = "center";
  const x0 = 330, cw = 58;
  c.font = "700 28px Inter, Arial, sans-serif"; c.fillStyle = "#94a3b8";
  for (let i = 0; i < 9; i++) c.fillText(String(i + 1), x0 + i * cw, 116);
  c.fillText("C", x0 + 9 * cw + 20, 116); c.fillText("H", x0 + 10 * cw + 20, 116);
  const row = (name: string, arr: number[], y: number, col: string) => {
    c.textAlign = "left"; c.fillStyle = col; c.font = "900 40px Inter, Arial, sans-serif";
    c.fillText(name.toUpperCase(), 28, y);
    c.textAlign = "center"; c.font = "800 36px Inter, Arial, sans-serif"; c.fillStyle = "#ffffff";
    for (let i = 0; i < 9; i++) c.fillText(i < arr.length ? String(arr[i]) : "", x0 + i * cw, y);
    c.fillStyle = "#FBBF24";
    c.fillText(String(arr.reduce((a, b) => a + b, 0)), x0 + 9 * cw + 20, y);
    c.fillText(String(arr.reduce((a, b) => a + b, 0) * 2 + 3), x0 + 10 * cw + 20, y);
  };
  row(away, s.away, 172, "#60a5fa");
  row(home, s.home, 236, "#FBBF24");
  c.fillStyle = "#1f2937"; c.fillRect(20, 280, 984, 2);
  c.textAlign = "left"; c.font = "800 34px Inter, Arial, sans-serif";
  const dot = (label: string, n: number, max: number, x: number, color: string) => {
    c.fillStyle = "#94a3b8"; c.fillText(label, x, 336);
    for (let i = 0; i < max; i++) {
      c.beginPath(); c.arc(x + 60 + i * 34, 336, 12, 0, Math.PI * 2);
      c.fillStyle = i < n ? color : "#1f2937"; c.fill();
    }
  };
  dot("B", s.balls, 4, 40, "#22c55e");
  dot("S", s.strikes, 3, 300, "#ef4444");
  dot("O", s.outs, 3, 530, "#FBBF24");
  c.textAlign = "right"; c.fillStyle = "#ffffff"; c.font = "900 40px Inter, Arial, sans-serif";
  c.fillText(`▲ ${s.inning}`, 990, 336);
  c.textAlign = "center"; c.fillStyle = "#64748b"; c.font = "600 24px Inter, Arial, sans-serif";
  c.fillText("Mira tu puesto antes de comprar · holoticket", 512, 404);
}

/** Textura radial para el brillo de los reflectores */
export function glowTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.2, "rgba(255,250,235,0.6)");
  g.addColorStop(0.5, "rgba(255,240,210,0.15)"); g.addColorStop(1, "rgba(255,240,210,0)");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export { ZONES };
