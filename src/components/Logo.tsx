import { useId } from "react";

/**
 * Marca HoloTicket: boleto dorado inclinado con la H y una órbita que lo envuelve.
 * Vectorial, para que se vea nítida en cualquier tamaño.
 */
export function LogoMark({ size = 40, glow = true, simple = false, className = "" }: { size?: number; glow?: boolean; simple?: boolean; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = (n: string) => `${n}${id}`;
  // boleto: rectángulo redondeado con muescas a los lados
  const ticket = "M30 15H70A9 9 0 0 1 79 24V43A7 7 0 0 0 79 57V76A9 9 0 0 1 70 85H30A9 9 0 0 1 21 76V57A7 7 0 0 0 21 43V24A9 9 0 0 1 30 15Z";
  // órbita afilada: dos elipses desplazadas (gruesa abajo, fina arriba)
  // la versión simple (favicon) lleva una órbita más gruesa para que se lea a 16 px
  const orbit = simple
    ? "M2 57a48 15 0 1 0 96 0a48 15 0 1 0 -96 0ZM6 53a44 9 0 1 1 88 0a44 9 0 1 1 -88 0Z"
    : "M3 56a47 14 0 1 0 94 0a47 14 0 1 0 -94 0ZM5.5 53.6a44.5 9.8 0 1 1 89 0a44.5 9.8 0 1 1 -89 0Z";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <linearGradient id={g("gold")} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#FFE680" />
          <stop offset="0.45" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#E88A04" />
        </linearGradient>
        <linearGradient id={g("ring")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F59E0B" stopOpacity="0.2" />
          <stop offset="0.35" stopColor="#FFD54A" />
          <stop offset="1" stopColor="#FFF3B0" />
        </linearGradient>
        <linearGradient id={g("gloss")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={g("h")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16203f" />
          <stop offset="1" stopColor="#060a16" />
        </linearGradient>
        <clipPath id={g("back")}><rect x="-20" y="0" width="140" height="56" /></clipPath>
        <clipPath id={g("front")}><rect x="-20" y="56" width="140" height="60" /></clipPath>
        {glow && (
          <filter id={g("glow")} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.2" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0.98  0 1 0 0 0.7  0 0 1 0 0.1  0 0 0 0.55 0" />
            <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        )}
      </defs>
      <g filter={glow ? `url(#${g("glow")})` : undefined}>
        {/* mitad trasera de la órbita */}
        {!simple && <g transform="rotate(-16 50 56)"><path d={orbit} fill={`url(#${g("ring")})`} fillRule="evenodd" clipPath={`url(#${g("back")})`} /></g>}
        <g transform="rotate(-9 50 50)">
          <path d={ticket} fill="#7a4304" transform="translate(1.8 2.6)" />
          <path d={ticket} fill={`url(#${g("gold")})`} />
          {/* H con remates (slab) */}
          <g fill={`url(#${g("h")})`}>
            <rect x="33" y="30" width="10" height="40" /><rect x="57" y="30" width="10" height="40" />
            <rect x="29.5" y="26" width="17" height="6" rx="1" /><rect x="53.5" y="26" width="17" height="6" rx="1" />
            <rect x="29.5" y="68" width="17" height="6" rx="1" /><rect x="53.5" y="68" width="17" height="6" rx="1" />
            <rect x="43" y="44.5" width="14" height="10" />
          </g>
          <path d={ticket} fill={`url(#${g("gloss")})`} />
        </g>
        {/* mitad delantera de la órbita y destello */}
        <g transform="rotate(-16 50 56)"><path d={orbit} fill={`url(#${g("ring")})`} fillRule="evenodd" clipPath={`url(#${g("front")})`} /></g>
        {!simple && <path d="M91 36l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#FFF6C8" />}
      </g>
    </svg>
  );
}

/** Logo completo: marca + "HoloTicket" en Inter, cursiva marcada; tagline opcional */
export default function Logo({ size = 40, dark = true, tagline = false }: { size?: number; dark?: boolean; tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <LogoMark size={size * 1.15} />
      <span className="flex flex-col leading-none">
        <span className="inline-block -skew-x-[10deg] font-black tracking-[-0.04em]" style={{ fontSize: size * 0.62 }}>
          <span className={dark ? "text-white" : "text-[#0B1020]"}>Holo</span>
          <span className="bg-gradient-to-b from-[#FFE680] via-[#FBBF24] to-[#E88A04] bg-clip-text pr-[0.06em] text-transparent">Ticket</span>
        </span>
        {tagline && (
          <span className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.42em] text-slate-300" style={{ fontSize: Math.max(8, size * 0.2) }}>
            Vive el juego en grande
          </span>
        )}
      </span>
    </span>
  );
}
