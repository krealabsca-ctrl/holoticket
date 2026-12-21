import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const key = () => new TextEncoder().encode(process.env.SESSION_SECRET!);
const COOKIE = "ht_session";

export async function createSession(user: { id: string; email: string; name?: string; role?: string }) {
  const token = await new SignJWT({ email: user.email, name: user.name, role: user.role ?? "CUSTOMER" })
    .setProtectedHeader({ alg: "HS256" }).setSubject(user.id)
    .setIssuedAt().setExpirationTime("2h").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 2,
  });
}

export async function getSession() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    return { id: payload.sub!, email: String(payload.email), name: String(payload.name ?? ""), role: String(payload.role ?? "CUSTOMER") };
  } catch { return null; }
}

/** Identificador anónimo del visitante (para cola y bloqueos antes de iniciar sesión). */
export async function visitorId() {
  const c = await cookies();
  let v = c.get("ht_vid")?.value;
  if (!v) {
    v = crypto.randomUUID();
    c.set("ht_vid", v, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 86400 });
  }
  return v;
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
