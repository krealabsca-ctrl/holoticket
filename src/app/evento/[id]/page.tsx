import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Weather from "@/components/Weather";
import Experience from "@/components/Experience";
import { EVENT } from "@/lib/stadium";

async function EventPageBody({ params }: { params: Promise<{ id: string }> }) {
  if ((await params).id !== EVENT.id) notFound();
  const d = new Date(EVENT.startsAt);
  const heading = (
    <>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-[11px] sm:tracking-[0.25em]">
        LVBP · {d.toLocaleString("es-VE", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Caracas" })}
      </p>
      <h1 className="mt-1 text-xl font-black leading-tight sm:text-2xl tracking-tight drop-shadow-[0_2px_20px_rgba(0,0,0,.8)] md:text-4xl">{EVENT.title}</h1>
      <p className="mt-1 text-sm text-slate-300 max-sm:hidden">{EVENT.venue} · {EVENT.city}</p>
    </>
  );
  return (
    <main className="relative">
      <div className="absolute inset-x-0 top-0 z-40"><Header /></div>
      <Experience heading={heading} weather={<Weather />} />
    </main>
  );
}

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="grid h-screen place-items-center text-slate-400">Cargando…</p>}><EventPageBody params={params} /></Suspense>;
}
