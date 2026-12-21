import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { _db?: PrismaClient };
export const db = g._db ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g._db = db;

/** Registro de auditoría; nunca rompe el flujo si falla. */
export async function audit(action: string, detail: Record<string, unknown>, userId?: string, ip?: string | null) {
  await db.auditLog.create({ data: { action, detail: detail as object, userId, ip: ip ?? undefined } }).catch(() => {});
}
