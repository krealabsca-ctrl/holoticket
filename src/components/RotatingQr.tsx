"use client";
import { useEffect, useState } from "react";

export default function RotatingQr({ code }: { code: string }) {
  const [n, setN] = useState(0), [left, setLeft] = useState(30);
  useEffect(() => {
    const t = setInterval(() => setLeft((l) => { if (l <= 1) { setN((x) => x + 1); return 30; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/qr?code=${code}&n=${n}`} alt="Código QR de acceso" className="h-36 w-36 rounded bg-white p-2" />
      <p className="mt-1 text-[10px] text-slate-500">Se renueva en {left}s · capturas no válidas</p>
    </div>
  );
}
