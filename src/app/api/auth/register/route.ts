import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { db, audit } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { clientIp } from "@/lib/request";
import { rateLimit } from "@/lib/store";
import { RegisterSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try { return await handle(req); }
  catch (e) {
    console.error("[register]", e);
    return Response.json({ error: "Servicio no disponible. Intenta en unos minutos." }, { status: 503 });
  }
}

async function handle(req: Request) {
  const ip = await clientIp();
  if (!(await rateLimit(`register:${ip}`, 5, 3600)))
    return Response.json({ error: "Demasiados registros desde tu red. Intenta en una hora." }, { status: 429 });

  const p = RegisterSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    const fields = Object.fromEntries(p.error.issues.map((i) => [i.path[0], i.message]));
    return Response.json({ error: "Revisa los datos", fields }, { status: 400 });
  }
  const { name, email, documentId, phone, password } = p.data;
  try {
    const user = await db.user.create({
      data: { name, email, documentId, phone: phone || null, passwordHash: await bcrypt.hash(password, 12) },
    });
    await audit("user.register", { email }, user.id, ip);
    await createSession({ id: user.id, email: user.email, name: user.name, role: user.role });
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const f = String((e.meta?.target as string[] | string) ?? "");
      return Response.json({ error: "Ya existe una cuenta", fields: f.includes("document")
        ? { documentId: "Esta cédula ya está registrada" } : { email: "Este correo ya está registrado" } }, { status: 409 });
    }
    console.error("[register] BD:", e);
    return Response.json({ error: "No pudimos crear la cuenta. Intenta de nuevo." }, { status: 500 });
  }
}
