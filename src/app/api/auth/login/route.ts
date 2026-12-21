import bcrypt from "bcryptjs";
import { db, audit } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { clientIp } from "@/lib/request";
import { rateLimit } from "@/lib/store";
import { LoginSchema } from "@/lib/validation";

const MAX_FAILS = 5, LOCK_MIN = 15;
// Hash ficticio para que el tiempo de respuesta sea igual exista o no el usuario
const DUMMY = "$2b$12$Z0V90iyho5Qx1naEm2IUAuVwkvAHseq/0Dwq91KEuq4Tm0RdOBEZ.";

export async function POST(req: Request) {
  try { return await handle(req); }
  catch (e) {
    console.error("[login]", e);
    return Response.json({ error: "Servicio no disponible. Intenta en unos minutos." }, { status: 503 });
  }
}

async function handle(req: Request) {
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 20, 900)))
    return Response.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });

  const p = LoginSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Correo o clave incorrectos" }, { status: 400 });
  const { email, password } = p.data;

  const user = await db.user.findUnique({ where: { email } });
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return Response.json({ error: `Cuenta bloqueada temporalmente por seguridad. Intenta en ${LOCK_MIN} minutos.` }, { status: 423 });
  }
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
  if (!user || !ok) {
    if (user) {
      const fails = user.failedLogins + 1;
      await db.user.update({ where: { id: user.id }, data: {
        failedLogins: fails >= MAX_FAILS ? 0 : fails,
        lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60_000) : null,
      } });
      await audit("user.login_failed", { email, fails }, user.id, ip);
    }
    return Response.json({ error: "Correo o clave incorrectos" }, { status: 401 });
  }
  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await audit("user.login", {}, user.id, ip);
  await createSession({ id: user.id, email: user.email, name: user.name, role: user.role });
  return Response.json({ ok: true });
}
