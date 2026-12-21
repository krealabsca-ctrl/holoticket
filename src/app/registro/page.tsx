"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell, { Field } from "@/components/AuthShell";
import { safeNext } from "@/lib/safeNext";
import { readJson } from "@/lib/http";

const rules = [
  { t: "10+ caracteres", ok: (p: string) => p.length >= 10 },
  { t: "Una mayúscula", ok: (p: string) => /[A-Z]/.test(p) },
  { t: "Una minúscula", ok: (p: string) => /[a-z]/.test(p) },
  { t: "Un número", ok: (p: string) => /\d/.test(p) },
];

function Form() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setFields({});
    if (pw !== pw2) return setFields({ password2: "Las claves no coinciden" });
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    const r = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: f.name, email: f.email, documentId: f.documentId, phone: f.phone, password: pw, accept: f.accept === "on" }) });
    setBusy(false);
    const j = await readJson(r);
    if (!r.ok) { setErr(j.error ?? "Error"); setFields(j.fields ?? {}); return; }
    router.push(next); router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <Field label="Nombre y apellido" name="name" required autoComplete="name" error={fields.name} />
      <Field label="Correo" name="email" type="email" required autoComplete="email" error={fields.email} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cédula" name="documentId" placeholder="V-12345678" required error={fields.documentId} />
        <Field label="Teléfono (opcional)" name="phone" type="tel" placeholder="04141234567" autoComplete="tel" error={fields.phone} />
      </div>
      <Field label="Clave" type="password" value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="new-password" error={fields.password} />
      <ul className="grid grid-cols-2 gap-1 text-xs">
        {rules.map((r) => <li key={r.t} className={r.ok(pw) ? "text-emerald-400" : "text-slate-500"}>{r.ok(pw) ? "✓" : "○"} {r.t}</li>)}
      </ul>
      <Field label="Repite la clave" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required autoComplete="new-password" error={fields.password2} />
      <label className="flex items-start gap-2 text-sm text-slate-300">
        <input type="checkbox" name="accept" className="mt-1 accent-amber-400" />
        <span>Acepto los términos de uso y la política de privacidad.</span>
      </label>
      {fields.accept && <p className="text-xs text-red-400">{fields.accept}</p>}
      {err && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-amber-400 py-2.5 font-bold text-slate-950 disabled:opacity-60">{busy ? "Creando cuenta…" : "Crear cuenta"}</button>
      <p className="text-center text-sm text-slate-400">¿Ya tienes cuenta? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-amber-400 hover:underline">Inicia sesión</Link></p>
    </form>
  );
}
export default function Registro() {
  return <AuthShell title="Crea tu cuenta" sub="Para comprar y guardar tus tickets."><Suspense><Form /></Suspense></AuthShell>;
}
