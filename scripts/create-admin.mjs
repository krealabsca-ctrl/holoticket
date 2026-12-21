// Crea (o asciende) un usuario ADMIN. Uso en el servidor:
//   node scripts/create-admin.mjs correo@dominio.com "Nombre"
// Pide la clave por teclado (no queda en el historial de la terminal).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "node:readline";

const [email, name = "Administrador"] = process.argv.slice(2);
if (!email) { console.error("Uso: node scripts/create-admin.mjs correo \"Nombre\""); process.exit(1); }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl._writeToOutput = (s) => { if (s.includes("Clave")) process.stdout.write(s); };
const password = await new Promise((r) => rl.question("Clave (mín. 10): ", (a) => { rl.close(); console.log(); r(a); }));
if (password.length < 10) { console.error("La clave debe tener al menos 10 caracteres"); process.exit(1); }

const db = new PrismaClient();
const passwordHash = await bcrypt.hash(password, 12);
const u = await db.user.upsert({
  where: { email: email.toLowerCase() },
  update: { role: "ADMIN", passwordHash },
  create: { email: email.toLowerCase(), name, passwordHash, role: "ADMIN" },
});
console.log(`✔ Admin listo: ${u.email}`);
await db.$disconnect();
