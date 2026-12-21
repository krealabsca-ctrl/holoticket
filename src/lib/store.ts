import Redis from "ioredis";

// Redis en producción; memoria en desarrollo si no hay REDIS_URL.
const url = process.env.REDIS_URL;
const g = globalThis as unknown as { _redis?: Redis; _mem?: Map<string, { v: string; exp: number }> };
const redis = url ? (g._redis ??= new Redis(url)) : null;
const mem = (g._mem ??= new Map());

const now = () => Date.now();
function memGet(k: string) {
  const e = mem.get(k); if (!e) return null;
  if (e.exp && e.exp < now()) { mem.delete(k); return null; }
  return e.v;
}

export const HOLD_SECONDS = Number(process.env.HOLD_SECONDS ?? 600);
export const MAX_ACTIVE = Number(process.env.MAX_ACTIVE_USERS ?? 1000);

/** Bloqueo atómico de asiento: solo uno gana (SET NX EX). */
export async function holdSeat(eventId: string, seat: string, user: string) {
  const k = `hold:${eventId}:${seat}`;
  if (redis) {
    const ok = await redis.set(k, user, "EX", HOLD_SECONDS, "NX");
    if (ok) return true;
    return (await redis.get(k)) === user;
  }
  const cur = memGet(k);
  if (cur && cur !== user) return false;
  if (!cur) mem.set(k, { v: user, exp: now() + HOLD_SECONDS * 1000 });
  return true;
}

export async function holdOwner(eventId: string, seat: string) {
  const k = `hold:${eventId}:${seat}`;
  return redis ? redis.get(k) : memGet(k);
}

export async function releaseSeat(eventId: string, seat: string, user: string) {
  const k = `hold:${eventId}:${seat}`;
  if ((await holdOwner(eventId, seat)) !== user) return;
  if (redis) await redis.del(k); else mem.delete(k);
}

export async function holdTtl(eventId: string, seat: string) {
  const k = `hold:${eventId}:${seat}`;
  if (redis) return Math.max(0, await redis.ttl(k));
  const e = mem.get(k); return e ? Math.max(0, Math.round((e.exp - now()) / 1000)) : 0;
}

export async function markSold(eventId: string, seat: string) {
  const k = `sold:${eventId}:${seat}`;
  if (redis) return (await redis.set(k, "1", "NX")) === "OK";
  if (memGet(k)) return false; mem.set(k, { v: "1", exp: 0 }); return true;
}
export async function isSold(eventId: string, seat: string) {
  const k = `sold:${eventId}:${seat}`;
  return redis ? !!(await redis.get(k)) : !!memGet(k);
}

/**
 * Sala de espera: máximo MAX_ACTIVE usuarios comprando a la vez.
 * Cada usuario renueva su latido; los inactivos > 60 s se expulsan.
 */
const ACTIVE = "queue:active", WAIT = "queue:wait";
const gz = globalThis as unknown as { _z?: Record<string, Map<string, number>> };
const memZ = gz._z ??= { [ACTIVE]: new Map(), [WAIT]: new Map() };

export async function queueHeartbeat(user: string) {
  const t = now(), stale = t - 60_000;
  if (redis) {
    await redis.zremrangebyscore(ACTIVE, 0, stale);
    // la espera es FIFO por hora de llegada; se descarta a quien dejó de latir
    for (const u of await redis.zrange(WAIT, 0, 49)) if (!(await redis.exists(`hb:${u}`))) await redis.zrem(WAIT, u);
    await redis.set(`hb:${user}`, "1", "EX", 60);
    if (await redis.zscore(ACTIVE, user)) { await redis.zadd(ACTIVE, t, user); return { active: true, position: 0 }; }
    const count = await redis.zcard(ACTIVE);
    const firstWaiting = (await redis.zrange(WAIT, 0, 0))[0];
    if (count < MAX_ACTIVE && (!firstWaiting || firstWaiting === user)) {
      await redis.zrem(WAIT, user); await redis.zadd(ACTIVE, t, user); return { active: true, position: 0 };
    }
    await redis.zadd(WAIT, "NX", t, user);
    return { active: false, position: ((await redis.zrank(WAIT, user)) ?? 0) + 1 };
  }
  const A = memZ[ACTIVE], W = memZ[WAIT];
  for (const m of [A, W]) for (const [u, s] of m) if (s < stale) m.delete(u);
  if (A.has(user)) { A.set(user, t); return { active: true, position: 0 }; }
  const first = W.keys().next().value;
  if (A.size < MAX_ACTIVE && (!first || first === user)) { W.delete(user); A.set(user, t); return { active: true, position: 0 }; }
  W.set(user, t); // Map conserva el orden de llegada
  return { active: false, position: [...W.keys()].indexOf(user) + 1 };
}

export async function isActive(user: string) {
  return redis ? !!(await redis.zscore(ACTIVE, user)) : memZ[ACTIVE].has(user);
}

/** Almacén simple de tickets emitidos (se reemplazará por la tabla Ticket en MySQL). */
export async function saveTicket(code: string, token: string) {
  if (redis) await redis.set(`ticket:${code}`, token); else mem.set(`ticket:${code}`, { v: token, exp: 0 });
}
export async function loadTicket(code: string) {
  return redis ? redis.get(`ticket:${code}`) : memGet(`ticket:${code}`);
}

/** Límite de peticiones: máx `max` en `windowSec` segundos por clave. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const k = `rl:${key}`;
  if (redis) {
    const n = await redis.incr(k);
    if (n === 1) await redis.expire(k, windowSec);
    return n <= max;
  }
  const cur = memGet(k);
  const n = (cur ? Number(cur) : 0) + 1;
  const exp = cur ? mem.get(k)!.exp : now() + windowSec * 1000;
  mem.set(k, { v: String(n), exp });
  return n <= max;
}
