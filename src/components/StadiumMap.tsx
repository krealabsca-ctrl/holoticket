"use client";
import { ZONES, type Zone } from "@/lib/stadium";

const CX = 340, CY = 330, R = [78, 122, 166]; // radios de cada anillo
const W = 40;

function pt(deg: number, r: number) {
  const a = (deg * Math.PI) / 180;
  return [CX + Math.sin(a) * r, CY + Math.cos(a) * r];
}
function sector(z: Zone) {
  const r0 = R[z.ring], r1 = r0 + W;
  const [x0, y0] = pt(z.from, r0), [x1, y1] = pt(z.to, r0);
  const [x2, y2] = pt(z.to, r1), [x3, y3] = pt(z.from, r1);
  const large = Math.abs(z.to - z.from) > 180 ? 1 : 0;
  return `M${x0} ${y0} A${r0} ${r0} 0 ${large} 0 ${x1} ${y1} L${x2} ${y2} A${r1} ${r1} 0 ${large} 1 ${x3} ${y3} Z`;
}
export function zoneCenter(z: Zone) {
  return pt((z.from + z.to) / 2, R[z.ring] + W / 2);
}

export default function StadiumMap({ selected, onSelect }: { selected?: string; onSelect: (z: Zone) => void }) {
  const sel = ZONES.find((z) => z.code === selected);
  const [fx, fy] = sel ? zoneCenter(sel) : [CX, 280];
  const scale = sel ? 2.4 : 1;
  return (
    <svg viewBox="0 0 680 560" className="w-full h-auto select-none" role="img" aria-label="Plano del estadio">
      <g style={{ transition: "transform .7s cubic-bezier(.2,.8,.2,1)", transformOrigin: "0 0",
        transform: `translate(${340 - fx * scale}px, ${280 - fy * scale}px) scale(${scale})` }}>
        {/* Campo: outfield (arco) e infield (diamante) */}
        <path d={`M${CX} ${CY} L${pt(-135, 270).join(" ")} A270 270 0 0 1 ${pt(135, 270).join(" ")} Z`} fill="#166534" opacity=".85" />
        <path d={`M${CX} ${CY} L${pt(-135, 95).join(" ")} A95 95 0 0 1 ${pt(135, 95).join(" ")} Z`} fill="#A16207" opacity=".55" />
        <path d={`M${CX} ${CY - 4} l45 -45 l-45 -45 l-45 45 Z`} fill="#15803D" stroke="#fff" strokeWidth="1.5" />
        {[[0, -4], [45, -49], [0, -94], [-45, -49]].map(([dx, dy], i) => (
          <rect key={i} x={CX + dx - 3} y={CY + dy - 3} width="6" height="6" fill="#fff" transform={`rotate(45 ${CX + dx} ${CY + dy})`} />
        ))}
        {ZONES.map((z) => {
          const [tx, ty] = zoneCenter(z);
          const on = z.code === selected;
          return (
            <g key={z.code} className="cursor-pointer" onClick={() => onSelect(z)}>
              <path d={sector(z)} fill={z.color} opacity={sel && !on ? 0.25 : 0.9}
                stroke={on ? "#FBBF24" : "#0B1020"} strokeWidth={on ? 2 : 1}
                className="transition-opacity hover:opacity-100" />
              <text x={tx} y={ty + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0B1020" pointerEvents="none">{z.code}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
