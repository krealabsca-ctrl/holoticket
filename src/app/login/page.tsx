"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell, { Field } from "@/components/AuthShell";
import { safeNext } from "@/lib/safeNext";
import { readJson } from "@/lib/http";

function Form() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
    setBusy(false);
    if (!r.ok) return setErr((await readJson(r)).error ?? "Error");
    router.push(next); router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Correo" name="email" type="email" required autoComplete="email" />
      <Field label="Clave" name="password" type="password" required autoComplete="current-password" />
      {err && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-amber-400 py-2.5 font-bold text-slate-950 disabled:opacity-60">{busy ? "Entrando…" : "Entrar y continuar"}</button>
      <p className="text-center text-sm text-slate-400">¿No tienes cuenta? <Link href={`/registro?next=${encodeURIComponent(next)}`} className="text-amber-400 hover:underline">Regístrate</Link></p>
    </form>
  );
}
export default function Login() {
  return <AuthShell title="Iniciar sesión" sub="Tu asiento sigue reservado mientras corre el tiempo."><Suspense><Form /></Suspense></AuthShell>;
}
