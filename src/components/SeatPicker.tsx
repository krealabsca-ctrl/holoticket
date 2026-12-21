"use client";
import { rowLabel, seatId, isSoldDemo, type Zone } from "@/lib/stadium";

export default function SeatPicker({ zone, chosen, onPick }: { zone: Zone; chosen?: string; onPick: (row: string, n: number) => void }) {
  return (
    <div>
      <div className="mx-auto mb-3 h-1.5 w-3/4 rounded-full bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
      <p className="mb-3 text-center text-[11px] uppercase tracking-widest text-slate-400">Hacia el campo</p>
      <div className="pb-1">
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: zone.rows }, (_, r) => {
            const row = rowLabel(r);
            return (
              <div key={row} className="grid items-center gap-[3px]" style={{ gridTemplateColumns: `16px repeat(${zone.perRow}, minmax(0, 1fr)) 16px` }}>
                <span className="text-center text-[10px] font-semibold text-slate-500">{row}</span>
                {Array.from({ length: zone.perRow }, (_, i) => {
                  const n = i + 1, id = seatId(zone.code, row, n);
                  const sold = isSoldDemo(id), on = id === chosen;
                  return (
                    <button key={n} disabled={sold} onClick={() => onPick(row, n)}
                      title={sold ? "Vendido" : `Fila ${row} · Asiento ${n}`}
                      className={`relative aspect-square max-h-7 w-full rounded-t-[40%] rounded-b-[12%] text-[8px] font-bold leading-none transition
                        ${sold ? "cursor-not-allowed bg-white/[0.06] text-transparent"
                          : on ? "scale-110 bg-amber-400 text-[#0B1020] shadow-[0_0_14px_rgba(251,191,36,.8)]"
                          : "text-white/80 hover:-translate-y-0.5 hover:bg-amber-300 hover:text-[#0B1020]"}`}
                      style={!sold && !on ? { background: `color-mix(in srgb, ${zone.color} 70%, #0B1020)` } : undefined}>
                      {n}
                    </button>
                  );
                })}
                <span className="text-center text-[10px] font-semibold text-slate-500">{row}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex justify-center gap-5 text-xs text-slate-400">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded" style={{ background: `color-mix(in srgb, ${zone.color} 70%, #0B1020)` }} />Libre</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-amber-400" />Tu selección</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-white/10" />Vendido</span>
      </div>
    </div>
  );
}
