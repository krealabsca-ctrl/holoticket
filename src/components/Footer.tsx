import fs from "node:fs";
import path from "node:path";

// Coloca el logo en public/brand/krealab.svg (o .png) y aparecerá aquí automáticamente.
const LOGO = ["krealab.svg", "krealab.png"].find((f) => fs.existsSync(path.join(process.cwd(), "public/brand", f)));

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10 py-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-sm text-slate-400">
        <span>© 2026 HoloTicket</span>
        <a href="https://somoskrealab.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white" aria-label="Desarrollado por Krealab">
          <span>Desarrollado por</span>
          {LOGO
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={`/brand/${LOGO}`} alt="Krealab" className="h-8 w-auto" />
            : <span className="font-semibold text-white">Krealab</span>}
        </a>
      </div>
    </footer>
  );
}
