"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import SeatPicker from "./SeatPicker";
import { ZONES, seatPosition, type Zone } from "@/lib/stadium";
import type { ViewMode } from "./stadium/StadiumCanvas";
import { EXPERIENCE_CSS } from "./stadium/styles";

const StadiumCanvas = dynamic(() => import("./stadium/StadiumCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center">
      <div className="flex flex-col items-center gap-3 text-slate-400">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-amber-400/30 border-t-amber-400" />
        <span className="text-sm">Construyendo el Monumental en 3D…</span>
      </div>
    </div>
  ),
});

type Hold = { seat: string; zone: Zone; row: string; n: number; price: number; expiresAt: number };

const TABS: { id: ViewMode; label: string; icon: string }[] = [
  { id: "plano", label: "Plano 3D", icon: "M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z M9 4v13 M15 7v13" },
  { id: "vacio", label: "Vista desde mi asiento", icon: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z" },
  { id: "juego", label: "Simular juego", icon: "M12 2a10 10 0 100 20 10 10 0 000-20z M5 5c3 3 3 11 0 14 M19 5c-3 3-3 11 0 14" },
];

function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

export default function Experience({ heading, weather }: { heading?: ReactNode; weather?: ReactNode }) {
  const router = useRouter();
  const [queue, setQueue] = useState<{ active: boolean; position: number } | null>(null);
  const [zone, setZone] = useState<Zone>();
  const [hover, setHover] = useState<string | null>(null);
  const [hold, setHold] = useState<Hold | null>(null);
  const [view, setView] = useState<ViewMode>("plano");
  const [night, setNight] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [intro, setIntro] = useState(true);
  const [sheet, setSheet] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches); // en móvil empieza cerrado
  const [left, setLeft] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Sala de espera: latido cada 15 s
  useEffect(() => {
    let stop = false;
    let restored = false;
    const beat = () => fetch("/api/queue", { method: "POST" }).then((r) => r.json()).then((q) => {
      if (stop) return;
      setQueue(q);
      // Recuperar la reserva si volvemos del login
      if (!restored && q.active) {
        restored = true;
        const s = sessionStorage.getItem("ht_hold");
        if (s) {
          const h = JSON.parse(s) as Hold;
          const z = ZONES.find((x) => x.code === h.zone.code);
          if (h.expiresAt > Date.now() && z) { setHold({ ...h, zone: z }); setZone(z); setView("vacio"); }
        }
      }
    }).catch(() => {});
    beat(); const t = setInterval(beat, 15000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const release = useCallback((h: Hold | null) => {
    if (h) fetch(`/api/hold?seat=${h.seat}`, { method: "DELETE" });
    sessionStorage.removeItem("ht_hold"); setHold(null); setView("plano");
  }, []);

  // Temporizador de compra
  useEffect(() => {
    if (!hold) return;
    const tick = () => {
      const s = Math.max(0, Math.round((hold.expiresAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { setMsg("Se acabó el tiempo. El asiento fue liberado."); release(hold); }
    };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, [hold, release]);

  async function pick(row: string, n: number) {
    if (!zone) return;
    setMsg("");
    if (hold) release(hold);
    const r = await fetch("/api/hold", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ zone: zone.code, row, seat: n }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    const h: Hold = { seat: j.seat, zone, row, n, price: j.price, expiresAt: Date.now() + j.expiresIn * 1000 };
    sessionStorage.setItem("ht_hold", JSON.stringify(h));
    setHold(h); setView("vacio");
  }

  async function buy() {
    if (!hold) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/purchase", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seat: hold.seat }) });
    const j = await r.json(); setBusy(false);
    if (r.status === 401) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    if (!r.ok) { setMsg(j.error); if (r.status === 410) release(null); return; }
    sessionStorage.removeItem("ht_hold");
    router.push(`/ticket/${j.code}`);
  }

  // Asiento a mostrar en 3D: el reservado, o uno representativo de la zona elegida (vista previa)
  const seat = useMemo(() => {
    if (hold) return seatPosition(hold.zone, hold.row.charCodeAt(0) - 65, hold.n);
    if (zone) return seatPosition(zone, Math.floor(zone.rows / 2), Math.ceil(zone.perRow / 2));
    return null;
  }, [hold, zone]);

  const chooseZone = (z?: Zone) => { setZone(z); setMsg(""); setSheet(true); if (!hold) setView("plano"); };
  const skipIntro = () => setIntro(false);

  if (!queue) return <div className="grid h-[100svh] place-items-center text-slate-400">Conectando…</div>;
  if (!queue.active) return (
    <div className="mx-auto mt-32 max-w-md rounded-3xl bg-white/[0.04] p-8 text-center ring-1 ring-white/10">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-400/15 text-amber-400"><Icon d="M6 2h12 M6 22h12 M7 2v4l5 6-5 6v4 M17 2v4l-5 6 5 6v4" className="h-7 w-7" /></div>
      <h2 className="text-xl font-bold">Sala de espera</h2>
      <p className="mt-2 text-slate-300">Hay mucha demanda. Para que la compra sea fluida solo permitimos 1000 personas a la vez.</p>
      <p className="mt-5 text-5xl font-black text-amber-400">#{queue.position}</p>
      <p className="text-sm text-slate-400">Tu lugar en la fila · no cierres esta página</p>
    </div>
  );

  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const hz = ZONES.find((z) => z.code === hover);
  const preview = !hold && view !== "plano";

  return (
    <div className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-[#050913]" onPointerDown={intro ? skipIntro : undefined} onWheel={intro ? skipIntro : undefined}>
      <style href="ht-experience" precedence="default">{EXPERIENCE_CSS}</style>
      <StadiumCanvas panelOpen={sheet} mode={view} zone={zone} seat={view === "plano" ? (hold ? seat : null) : seat} night={night}
        hoverZone={hover} onHoverZone={setHover} onSelectZone={(z: Zone) => chooseZone(z)} resetKey={resetKey}
        intro={intro} onIntroDone={skipIntro} />

      {/* viñeta para que el texto se lea sobre la escena */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(5,9,19,.75))]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[#050913]/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#050913]/90 to-transparent" />

      {/* entrada: "Elige tu puesto" */}
      <div className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-700 ${intro ? "opacity-100" : "opacity-0"}`}>
        <div className="text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.35em] text-white/70">Estadio Monumental · esta noche</p>
          <h2 className="text-4xl font-black uppercase tracking-tight drop-shadow-[0_4px_30px_rgba(0,0,0,.8)] sm:text-7xl md:text-8xl">
            Elige tu <span className="font-serif italic normal-case text-amber-400">puesto</span>
          </h2>
        </div>
        <button onClick={skipIntro} className="pointer-events-auto absolute bottom-10 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/70 hover:text-white">
          Toca para entrar al estadio
        </button>
      </div>

      {/* cabecera del evento */}
      <div className={`pointer-events-none absolute inset-x-0 top-16 flex flex-wrap sm:top-20 items-start justify-between gap-4 px-4 transition-all duration-700 sm:px-8 ${intro ? "-translate-y-4 opacity-0" : "opacity-100"}`}>
        <div className="max-w-xl">
          {heading}
          {view === "plano" && <div className="pointer-events-auto mt-4 hidden w-max md:block">{weather}</div>}
        </div>
      </div>

      {/* barra de vistas abajo al centro */}
      <div className={`absolute inset-x-0 flex flex-col items-center gap-3 px-3 transition-all duration-700 lg:bottom-5 ${sheet ? "max-lg:bottom-[calc(44svh+12px)] lg:pr-[420px]" : "max-lg:bottom-[76px]"} ${intro ? "pointer-events-none translate-y-6 opacity-0" : "opacity-100"}`}>
        <div className={`flex justify-center ${sheet ? "max-lg:hidden" : ""}`}>
        {view === "plano" ? (
          hz ? (
            <div className="rounded-2xl bg-[#0B1020]/85 px-5 py-2.5 text-center ring-1 backdrop-blur" style={{ boxShadow: `inset 0 0 0 1px ${hz.color}88` }}>
              <p className="text-sm font-bold">{hz.name} · <span className="text-amber-400">desde ${hz.price}</span></p>
              <p className="text-xs text-slate-300">{hz.blurb}</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0B1020]/70 px-5 py-2.5 text-center ring-1 ring-white/10 backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.25em]">{zone ? "Asientos dorados disponibles" : "Elige una sección"}</p>
              <p className="text-[11px] text-slate-400">{zone ? "Escoge fila y asiento en el panel" : "Pasa sobre las tribunas para ver precios · arrastra para girar"}</p>
            </div>
          )
        ) : (
          <div className="max-w-xl rounded-2xl bg-[#0B1020]/75 px-4 py-2.5 text-center text-xs text-slate-200 ring-1 ring-white/10 backdrop-blur">
            {view === "juego" && <span className="mr-2 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold tracking-wider">● EN VIVO</span>}
            {preview
              ? <>Vista aproximada desde el centro de <b>{zone?.name}</b>. Elige tu asiento para verla exacta.</>
              : <>Fila <b>{hold?.row}</b> · Asiento <b>{hold?.n}</b> en <b>{hold?.zone.name}</b>. Arrastra para mirar, rueda para acercar.</>}
          </div>
        )}
        </div>
        <div className="flex flex-wrap justify-center gap-1.5 rounded-full bg-[#0B1020]/70 p-1.5 ring-1 ring-white/10 backdrop-blur">
          {TABS.map((t) => (
            <button key={t.id} disabled={t.id !== "plano" && !zone} onClick={() => setView(t.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35
                ${view === t.id ? "bg-amber-400 text-[#0B1020] shadow-[0_0_24px_rgba(251,191,36,.45)]" : "text-white hover:bg-white/10"}`}>
              <Icon d={t.icon} /><span className="max-sm:hidden">{t.label}</span>
            </button>
          ))}
          <span className="mx-1 w-px bg-white/15" />
          <button onClick={() => setNight((n) => !n)} title={night ? "Ver de día" : "Ver de noche"} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
            <Icon d={night ? "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" : "M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6l1.4 1.4 M17 17l1.4 1.4 M5.6 18.4L7 17 M17 7l1.4-1.4 M12 8a4 4 0 100 8 4 4 0 000-8z"} />
          </button>
          <button onClick={() => setResetKey((k) => k + 1)} title="Recentrar la vista" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
            <Icon d="M3 12a9 9 0 109-9 M3 3v6h6" />
          </button>
        </div>
      </div>

      {/* panel lateral flotante (hoja inferior en móvil) */}
      <section className={`ht-glass absolute flex flex-col transition-all duration-700
        max-lg:inset-x-2 max-lg:bottom-2 max-lg:h-[44svh] lg:bottom-6 lg:right-6 lg:top-24 lg:w-[390px]
        ${intro ? "pointer-events-none translate-x-6 opacity-0" : "opacity-100"} ${!sheet ? "max-lg:translate-y-[calc(100%-64px)] lg:translate-x-[calc(100%+24px)]" : ""}`}>
        <button onClick={() => setSheet((x) => !x)} aria-label={sheet ? "Ocultar panel" : "Mostrar panel"}
          className="flex h-14 shrink-0 items-center justify-between gap-3 px-5 lg:hidden">
          <span className="text-sm font-bold">
            {hold ? `${hold.zone.name} · Fila ${hold.row} · ${hold.n}` : zone ? `${zone.name} · elige tu asiento` : "Elige una zona"}
            {!hold && !zone && <span className="ml-2 font-normal text-slate-400">desde ${Math.min(...ZONES.map((z) => z.price))}</span>}
          </span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><Icon d={sheet ? "M6 9l6 6 6-6" : "M18 15l-6-6-6 6"} /></span>
        </button>
        {/* pestaña para ocultar/mostrar el panel en escritorio */}
        <button onClick={() => setSheet((x) => !x)} aria-label={sheet ? "Ocultar panel" : "Mostrar panel"}
          className="absolute -left-11 top-1/2 hidden h-16 w-9 -translate-y-1/2 place-items-center rounded-l-2xl bg-[#0B1020]/80 text-slate-300 ring-1 ring-white/10 backdrop-blur hover:text-white lg:grid">
          <Icon d={sheet ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} />
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {!zone ? (
            <>
              <h3 className="mb-4 flex items-center gap-3 text-lg font-bold">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400/15 text-amber-400"><Icon d="M6 3v18 M18 3v18 M6 12h12" className="h-5 w-5" /></span>
                Elige una zona
              </h3>
              <div className="space-y-2">
                {ZONES.map((z) => (
                  <button key={z.code} onClick={() => chooseZone(z)} onMouseEnter={() => setHover(z.code)} onMouseLeave={() => setHover(null)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 transition
                      ${hover === z.code ? "bg-white/10 ring-amber-400/50" : "bg-white/[0.04] ring-white/10 hover:bg-white/10"}`}>
                    <i className="h-3.5 w-3.5 shrink-0 rounded-full shadow-[0_0_12px_var(--c)]" style={{ background: z.color, ["--c" as string]: z.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{z.name}</span>
                      <span className="block truncate text-xs text-slate-400">{z.blurb}</span>
                    </span>
                    <span className="text-lg font-black text-amber-400">${z.price}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <button onClick={() => chooseZone(undefined)} className="mb-3 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20">
                <Icon d="M15 18l-6-6 6-6" className="h-3.5 w-3.5" /> Todas las zonas
              </button>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-xl font-black"><i className="h-3.5 w-3.5 rounded-full" style={{ background: zone.color }} />{zone.name}</h3>
                  <p className="text-sm text-slate-400">{zone.blurb}</p>
                </div>
                <p className="text-3xl font-black text-amber-400">${zone.price}</p>
              </div>
              {!hold && view === "plano" && (
                <button onClick={() => setView("vacio")} className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold ring-1 ring-white/15 hover:bg-white/15">
                  <Icon d={TABS[1].icon} /> Ver cómo se ve desde aquí
                </button>
              )}
              <SeatPicker zone={zone} chosen={hold?.seat} onPick={pick} />
            </>
          )}
          {msg && <p className="mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{msg}</p>}
        </div>

        {hold && (
          <div className="shrink-0 border-t border-white/10 bg-[#0B1020]/60 p-4 sm:p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400">Admite uno · Reservado</p>
                <p className="text-base font-bold">{hold.zone.name} · Fila {hold.row} · Asiento {hold.n}</p>
              </div>
              <button onClick={() => release(hold)} className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Cancelar">
                <Icon d="M18 6L6 18 M6 6l12 12" />
              </button>
            </div>
            <div className="mt-2 flex items-end justify-between">
              <p className="text-3xl font-black text-amber-400">${hold.price}<span className="text-sm font-normal text-slate-400"> USD</span></p>
              <p className={`font-mono text-lg ${left < 60 ? "animate-pulse text-red-400" : "text-slate-200"}`}>{mm}:{ss}</p>
            </div>
            <button onClick={buy} disabled={busy} className="mt-3 w-full rounded-xl bg-amber-400 py-3 font-bold text-[#0B1020] shadow-[0_0_30px_rgba(251,191,36,.35)] hover:bg-amber-300 disabled:opacity-60">
              {busy ? "Procesando…" : "Quiero este asiento"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
