import QRCode from "qrcode";
import { getSession } from "@/lib/auth";
import { loadTicket } from "@/lib/store";
import { readTicket, rotatingQr } from "@/lib/ticket";

// Devuelve un QR nuevo cada 30 s, solo al dueño del ticket
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const user = await getSession();
  const tok = /^HT-[A-Z0-9]{8}$/.test(code) ? await loadTicket(code) : null;
  if (!user || !tok) return new Response("No autorizado", { status: 403 });
  const t = await readTicket(tok);
  if (t.holder !== user.email) return new Response("No autorizado", { status: 403 });
  const svg = await QRCode.toString(await rotatingQr(code), { type: "svg", margin: 0, color: { dark: "#0B1020", light: "#FFFFFF" } });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store" } });
}
