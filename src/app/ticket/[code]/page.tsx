import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import RotatingQr from "@/components/RotatingQr";
import { getSession } from "@/lib/auth";
import { loadTicket } from "@/lib/store";
import { readTicket } from "@/lib/ticket";

async function TicketPageBody({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getSession();
  if (!user) redirect(`/login?next=/ticket/${code}`);
  const tok = /^HT-[A-Z0-9]{8}$/.test(code) ? await loadTicket(code) : null;
  if (!tok) notFound();
  const t = await readTicket(tok);
  if (t.holder !== user.email) notFound();
  const d = new Date(t.startsAt);
  const fecha = d.toLocaleDateString("es-VE", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Caracas" });
  const hora = d.toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit", timeZone: "America/Caracas" });

  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 pb-16">
        <p className="mb-4 text-center text-lg">🎉 ¡Compra exitosa! Este es tu ticket.</p>
        {/* Ticket estilo físico: cuerpo + talón con perforación */}
        <div className="mx-auto flex max-w-3xl flex-col overflow-hidden rounded-2xl text-[#0B1020] shadow-2xl md:flex-row">
          <div className="relative flex-1 bg-[#F59E0B] p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black tracking-widest">HOLOTICKET</span>
              <span className="rounded bg-[#0B1020] px-2 py-0.5 text-xs font-bold text-amber-400">ADMITE 1</span>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase opacity-70">LVBP · Temporada 2026-27</p>
            <h2 className="text-3xl font-black leading-tight">{t.event.replace("Clásico: ", "")}</h2>
            <p className="text-sm font-medium">{t.venue}</p>
            <div className="mt-5 grid grid-cols-4 gap-2 rounded-xl bg-[#0B1020] p-3 text-center text-white">
              {[["Puerta", t.zone.startsWith("G") ? "C" : t.zone.startsWith("M") ? "B" : "A"], ["Sección", t.zone], ["Fila", t.row], ["Asiento", t.seat]].map(([k, v]) => (
                <div key={k}><p className="text-[10px] uppercase text-slate-400">{k}</p><p className="text-2xl font-black text-amber-400">{v}</p></div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
              <p><b>Fecha:</b> {fecha} · {hora}</p>
              <p><b>Zona:</b> {t.zoneName}</p>
              <p><b>Precio:</b> ${t.price} USD</p>
            </div>
            <p className="mt-2 text-xs opacity-80">Titular: {t.holder}</p>
          </div>
          <div className="relative border-t-4 border-dashed border-[#0B1020]/40 bg-[#FFFBEB] p-6 md:w-64 md:border-l-4 md:border-t-0">
            <span className="absolute -left-3 -top-3 hidden h-6 w-6 rounded-full bg-[#0B1020] md:block" />
            <span className="absolute -bottom-3 -left-3 hidden h-6 w-6 rounded-full bg-[#0B1020] md:block" />
            <p className="text-center text-xs font-bold uppercase">Talón de acceso</p>
            <div className="my-3"><RotatingQr code={t.code} /></div>
            <p className="text-center font-mono text-sm font-bold">{t.code}</p>
            <p className="text-center text-[10px]">{t.zone} · Fila {t.row} · Asiento {t.seat}</p>
          </div>
        </div>
      </main>
    </>
  );
}

export default function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<p className="p-10 text-center text-slate-400">Cargando…</p>}><TicketPageBody params={params} /></Suspense>;
}
