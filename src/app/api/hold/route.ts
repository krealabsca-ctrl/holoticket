import { z } from "zod";
import { visitorId } from "@/lib/auth";
import { EVENT, ZONES, isSoldDemo, seatId } from "@/lib/stadium";
import { holdSeat, releaseSeat, holdTtl, isActive, isSold, HOLD_SECONDS } from "@/lib/store";

const Body = z.object({
  zone: z.string().max(4), row: z.string().regex(/^[A-Z]$/), seat: z.number().int().min(1).max(60),
});

export async function POST(req: Request) {
  const vid = await visitorId();
  if (!(await isActive(vid))) return Response.json({ error: "Estás en la sala de espera" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const zone = ZONES.find((z) => z.code === p.data.zone);
  if (!zone || p.data.seat > zone.perRow) return Response.json({ error: "Asiento inexistente" }, { status: 400 });
  const id = seatId(zone.code, p.data.row, p.data.seat);
  if (isSoldDemo(id) || (await isSold(EVENT.id, id))) return Response.json({ error: "Asiento vendido" }, { status: 409 });
  if (!(await holdSeat(EVENT.id, id, vid))) return Response.json({ error: "Otra persona lo está comprando" }, { status: 409 });
  return Response.json({ seat: id, price: zone.price, expiresIn: (await holdTtl(EVENT.id, id)) || HOLD_SECONDS });
}

export async function DELETE(req: Request) {
  const vid = await visitorId();
  const seat = new URL(req.url).searchParams.get("seat") ?? "";
  if (/^[A-Z0-9]{2,4}-[A-Z]-\d{1,2}$/.test(seat)) await releaseSeat(EVENT.id, seat, vid);
  return new Response(null, { status: 204 });
}
