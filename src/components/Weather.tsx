"use client";
import { useEffect, useState } from "react";

const DESC: Record<number, [string, string]> = {
  0: ["☀️", "Despejado"], 1: ["🌤️", "Mayormente despejado"], 2: ["⛅", "Parcialmente nublado"], 3: ["☁️", "Nublado"],
  45: ["🌫️", "Neblina"], 51: ["🌦️", "Llovizna"], 61: ["🌧️", "Lluvia ligera"], 63: ["🌧️", "Lluvia"], 80: ["🌦️", "Chubascos"], 95: ["⛈️", "Tormenta"],
};
type W = { temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number; precipitation_probability?: number };

export default function Weather() {
  const [w, setW] = useState<W | null>(null);
  useEffect(() => { fetch("/api/weather").then((r) => r.json()).then((j) => !j.error && setW(j)).catch(() => {}); }, []);
  if (!w) return <div className="h-[62px] w-56 animate-pulse rounded-2xl bg-white/[0.04] ring-1 ring-white/10" />;
  const [icon, txt] = DESC[w.weather_code] ?? DESC[Object.keys(DESC).map(Number).filter((k) => k <= w.weather_code).pop() ?? 0];
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-[#111a38]/70 px-5 py-3 ring-1 ring-blue-400/20 backdrop-blur">
      <span className="text-3xl drop-shadow-[0_0_12px_rgba(251,191,36,.6)]">{icon}</span>
      <div className="leading-tight">
        <div className="text-2xl font-black">{Math.round(w.temperature_2m)} °C</div>
        <div className="text-xs text-slate-300">{txt}</div>
      </div>
      <div className="h-9 w-px bg-white/15" />
      <div className="space-y-0.5 text-xs text-slate-300">
        <div>💧 {w.relative_humidity_2m}%</div>
        <div>💨 {Math.round(w.wind_speed_10m)} km/h</div>
      </div>
    </div>
  );
}
