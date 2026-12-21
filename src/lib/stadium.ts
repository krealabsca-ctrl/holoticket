// Datos de demo del Estadio Monumental Simón Bolívar. Luego vendrán de MySQL.
//
// Convención de ángulos ("bearing", en grados):
//   0   = hacia el center field
//   90  = línea de 1ra base (lado derecho visto desde home)
//   180 = detrás de home plate
//   270 = línea de 3ra base
// Coordenadas 3D en metros: home plate en el origen, el campo hacia -z, 1ra base hacia +x.
export type Zone = {
  code: string; name: string; color: string; price: number;
  /** arco de la zona en grados (bearing) medido en la primera fila; from < to, puede pasar por 180 */
  from: number; to: number;
  /** 0 = piso bajo, 1 = piso alto, 2 = butacas de los jardines */
  ring: 0 | 1 | 2;
  rows: number; perRow: number;
  blurb: string;
};

export const EVENT = {
  id: "leones-vs-magallanes",
  title: "Clásico: Leones vs Magallanes",
  home: "Leones", away: "Magallanes",
  venue: "Estadio Monumental Simón Bolívar",
  city: "La Rinconada, Caracas",
  lat: 10.4189, lng: -66.9586,
  startsAt: "2026-12-20T19:00:00-04:00",
};

export const ZONES: Zone[] = [
  { code: "PB", name: "Palco Home", color: "#FBBF24", price: 60, from: 100, to: 260, ring: 0, rows: 6, perRow: 14, blurb: "Detrás del home, de dugout a dugout" },
  { code: "P1", name: "Platea 1ra base", color: "#3B82F6", price: 35, from: 56, to: 100, ring: 0, rows: 8, perRow: 16, blurb: "Piso bajo, lado del dugout local" },
  { code: "P3", name: "Platea 3ra base", color: "#38BDF8", price: 35, from: 260, to: 304, ring: 0, rows: 8, perRow: 16, blurb: "Piso bajo, lado del dugout visitante" },
  { code: "MC", name: "Medio central", color: "#A855F7", price: 25, from: 108, to: 252, ring: 1, rows: 10, perRow: 18, blurb: "Piso alto detrás del home, bajo techo" },
  { code: "M1", name: "Medio derecho", color: "#10B981", price: 18, from: 63, to: 108, ring: 1, rows: 10, perRow: 18, blurb: "Piso alto por 1ra base, bajo techo" },
  { code: "M3", name: "Medio izquierdo", color: "#14B8A6", price: 18, from: 252, to: 297, ring: 1, rows: 10, perRow: 18, blurb: "Piso alto por 3ra base, bajo techo" },
  { code: "JD", name: "Butacas jardín derecho", color: "#EF4444", price: 10, from: 10, to: 42, ring: 2, rows: 12, perRow: 20, blurb: "Butacas detrás del right field, para cazar jonrones" },
  { code: "JI", name: "Butacas jardín izquierdo", color: "#F97316", price: 10, from: 318, to: 350, ring: 2, rows: 12, perRow: 20, blurb: "Butacas detrás del left field, el ambiente más bullero" },
];

export const rowLabel = (i: number) => String.fromCharCode(65 + i);
export const seatId = (zone: string, row: string, n: number) => `${zone}-${row}-${n}`;

/* ───────────────────────── Geometría real del estadio ───────────────────────── */

export const DEG = Math.PI / 180;
export const BASE = 27.43; // 90 pies
export const MOUND = 18.44; // 60'6"

/** Punto a distancia r en el bearing b → [x, z] */
export function polar(b: number, r: number): [number, number] {
  return [Math.sin(b * DEG) * r, -Math.cos(b * DEG) * r];
}

/** Cerca del jardín: 325 ft (99 m) en las esquinas y 400 ft (122 m) en el center */
export function fenceR(b: number) {
  const t = b > 180 ? b - 360 : b; // -45..45
  return 99 + 23 * Math.cos(2 * t * DEG);
}

/** |ángulo| respecto al center field (0..180) */
export const phiOf = (b: number) => (b > 180 ? 360 - b : b);

/**
 * Curva de una fila de la tribuna: paralela a la línea de foul a distancia D,
 * y que se cierra detrás del home. Devuelve el radio para ese bearing.
 */
export function bowlR(b: number, D: number) {
  const phi = phiOf(b);
  if (phi <= 135) return D / Math.sin((phi - 45) * DEG);
  const u = (phi - 135) / 45;
  return D + 2.5 * u * u;
}

export type Deck = {
  D0: number; y0: number; rows: number; depth: number; rise: number; rMax: number;
};

// Piso bajo, piso alto (voladizo sobre el bajo) y butacas de los jardines (en el Monumental todo son butacas, no hay gradas corridas)
export const LOWER: Deck = { D0: 17, y0: 1.1, rows: 24, depth: 0.86, rise: 0.4, rMax: 106 };
export const UPPER: Deck = { D0: 35, y0: 16.6, rows: 26, depth: 0.82, rise: 0.54, rMax: 124 };
export const BLEACH = { gap: 3.2, y0: 3.6, rows: 20, depth: 0.86, rise: 0.46 };

/** Primer bearing (lado 1ra base) en el que existe la fila de distancia D */
export function bowlStart(deck: Deck, D: number) {
  return 45 + Math.asin(Math.min(1, D / deck.rMax)) / DEG;
}

/**
 * Los cortes de sección son perpendiculares a las filas (no radiales desde home):
 * dado el bearing de un límite medido en la primera fila (D0), devuelve el bearing
 * equivalente en la fila de distancia D.
 */
export function rowBearing(b: number, D0: number, D: number) {
  const phi = phiOf(b);
  if (phi >= 135 || phi <= 45) return b;
  const s = D0 / Math.tan((phi - 45) * DEG);
  const phi2 = 45 + Math.atan2(D, s) / DEG;
  return b <= 180 ? phi2 : 360 - phi2;
}

export const rowD = (deck: Deck, k: number) => deck.D0 + k * deck.depth;
export const rowY = (deck: Deck, k: number) => deck.y0 + k * deck.rise;

/** Posición 3D de la tribuna (frente de la fila k) en el bearing b */
export function bowlPoint(deck: Deck, k: number, b: number) {
  const r = bowlR(b, rowD(deck, k) + deck.depth * 0.45);
  const [x, z] = polar(b, r);
  return { x, y: rowY(deck, k), z };
}

export function bleacherPoint(k: number, b: number) {
  const r = fenceR(b) + BLEACH.gap + k * BLEACH.depth + BLEACH.depth * 0.45;
  const [x, z] = polar(b, r);
  return { x, y: BLEACH.y0 + k * BLEACH.rise, z };
}

/** Asiento físico (posición del cojín) para un asiento del selector de la zona */
export function seatPosition(z: Zone, rowIdx: number, n: number) {
  const t = (n - 0.5) / z.perRow;
  let from = z.from, to = z.to;
  if (z.ring !== 2) {
    // recorta a donde realmente existe la tribuna
    const deck = z.ring === 0 ? LOWER : UPPER;
    const s = bowlStart(deck, deck.D0 + deck.depth) + 1;
    from = Math.max(from, s); to = Math.min(to, 360 - s);
  }
  const b = from + (to - from) * t;
  if (z.ring === 2) {
    const k = Math.round(((rowIdx + 0.5) / z.rows) * (BLEACH.rows - 1));
    return bleacherPoint(k, b);
  }
  const deck = z.ring === 0 ? LOWER : UPPER;
  const k = Math.round(((rowIdx + 0.5) / z.rows) * (deck.rows - 2));
  return bowlPoint(deck, k, alongRow(deck, k, from, to, t));
}

/** Bearing en la fila k que está a la fracción t del largo de la zona [from, to] */
export function alongRow(deck: Deck, k: number, from: number, to: number, t: number) {
  const D = rowD(deck, k) + deck.depth * 0.45;
  const a = rowBearing(from, deck.D0, D), b = rowBearing(to, deck.D0, D);
  const N = 120, pts: number[] = [0];
  let prev = polar(a, bowlR(a, D));
  for (let i = 1; i <= N; i++) {
    const bb = a + ((b - a) * i) / N, p = polar(bb, bowlR(bb, D));
    pts.push(pts[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p;
  }
  const target = pts[N] * t;
  let i = 1; while (i < N && pts[i] < target) i++;
  const f = (target - pts[i - 1]) / Math.max(1e-6, pts[i] - pts[i - 1]);
  return a + ((b - a) * (i - 1 + f)) / N;
}

export function zoneOfBearing(b: number, ring: 0 | 1 | 2) {
  return ZONES.find((z) => z.ring === ring && b >= z.from && b <= z.to);
}

// Asientos ya vendidos (pseudo-aleatorio estable para la demo)
export function isSoldDemo(id: string) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5 === 0;
}
