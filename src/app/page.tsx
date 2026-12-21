import Link from "next/link";
import Header from "@/components/Header";
import Weather from "@/components/Weather";
import { EVENT } from "@/lib/stadium";

export default function Home() {
  const d = new Date(EVENT.startsAt);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="mt-6 text-4xl font-black tracking-tight md:text-6xl">Mira tu puesto <span className="text-amber-400">antes</span> de comprar.</h1>
        <p className="mt-3 max-w-xl text-slate-300">Elige zona, fila y asiento, y simula cómo se verá el juego desde ahí.</p>
        <h2 className="mt-10 mb-3 text-sm uppercase tracking-widest text-slate-400">Hoy</h2>
        <Link href={`/evento/${EVENT.id}`} className="block rounded-3xl bg-gradient-to-br from-amber-400/20 to-white/5 p-6 ring-1 ring-amber-400/30 transition hover:ring-amber-400">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-amber-400">⚾ LVBP · Clásico</p>
              <p className="mt-1 text-3xl font-black">{EVENT.home} <span className="text-slate-400">vs</span> {EVENT.away}</p>
              <p className="text-slate-300">{EVENT.venue} · {d.toLocaleString("es-VE", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Caracas" })}</p>
            </div>
            <Weather />
          </div>
          <span className="mt-5 inline-block rounded-xl bg-amber-400 px-5 py-2.5 font-bold text-slate-950">Elegir asiento →</span>
        </Link>
      </main>
    </>
  );
}
