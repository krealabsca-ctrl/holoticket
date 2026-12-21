import { connection } from "next/server";
import { db } from "@/lib/db";

// Diagnóstico: https://holoticket.somoskrealab.com/api/health
export async function GET() {
  await connection(); // siempre en vivo, nunca pre-generada
  const env = {
    DATABASE_URL: !!process.env.DATABASE_URL,
    SESSION_SECRET: (process.env.SESSION_SECRET ?? "").length >= 32,
    TICKET_SECRET: (process.env.TICKET_SECRET ?? "").length >= 32,
    REDIS_URL: !!process.env.REDIS_URL,
  };
  let database = "ok";
  try { await db.$queryRaw`SELECT 1`; await db.user.count(); }
  catch (e) {
    const err = e as { code?: string; errorCode?: string; name?: string };
    database = `error ${err.code ?? err.errorCode ?? err.name ?? "desconocido"}`;
    console.error("[health] BD:", e);
  }
  const ok = database === "ok" && env.DATABASE_URL && env.SESSION_SECRET && env.TICKET_SECRET;
  return Response.json({ ok, database, env, node: process.version }, { status: ok ? 200 : 503 });
}
