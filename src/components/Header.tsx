import Link from "next/link";
import { Suspense } from "react";
import Logo from "./Logo";
import LogoutButton from "./LogoutButton";
import { getSession } from "@/lib/auth";

async function UserBadge() {
  const s = await getSession();
  if (s) return (
    <span className="flex items-center gap-2">
      <span className="rounded-full bg-white/5 px-4 py-2 text-sm text-slate-300 ring-1 ring-white/10">{s.name || s.email}</span>
      <LogoutButton />
    </span>
  );
  return (
    <span className="flex items-center gap-2">
      <Link href="/login" className="flex items-center gap-2 rounded-full bg-[#111a38]/80 px-5 py-2 text-sm font-semibold ring-1 ring-blue-400/30 transition hover:ring-amber-400/60">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-5 0-9 2.5-9 5.5V22h18v-2.5C21 16.5 17 14 12 14z" /></svg>
        Iniciar sesión
      </Link>
      <Link href="/registro" className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">Registrarse</Link>
    </span>
  );
}

export default function Header() {
  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
      <Link href="/" aria-label="HoloTicket, inicio"><Logo size={32} /></Link>
      <Suspense fallback={<span />}><UserBadge /></Suspense>
    </header>
  );
}
