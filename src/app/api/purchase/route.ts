import { z } from "zod";
import { getSession, visitorId } from "@/lib/auth";
import { EVENT, ZONES } from "@/lib/stadium";
import { holdOwner, markSold, releaseSeat, saveTicket } from "@/lib/store";
import { signTicket } from "@/lib/ticket";

const Body = z.object({ seat: z.string().regex(/^[A-Z0-9]{2,4}-[A-Z]-\d{1,2}$/) });

export async function POST(req: Request) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Inicia sesión para comprar" }, { status: 401 });
  const vid = await visitorId();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const seat = p.data.seat;
  if ((await holdOwner(EVENT.id, seat)) !== vid)
    return Response.json({ error: "Tu reserva expiró. Elige el asiento de nuevo." }, { status: 410 });

  // TODO: aquí va la pasarela de pago. El asiento solo se marca vendido
  // cuando el webhook firmado del proveedor confirma el pago.
  if (!(await markSold(EVENT.id, seat))) return Response.json({ error: "Asiento vendido" }, { status: 409 });
  await releaseSeat(EVENT.id, seat, vid);

  const [zc, row, n] = seat.split("-");
  const zone = ZONES.find((z) => z.code === zc)!;
  const code = `HT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const token = await signTicket({
    code, event: EVENT.title, venue: EVENT.venue, startsAt: EVENT.startsAt,
    zone: zc, zoneName: zone.name, row, seat: Number(n), price: zone.price, holder: user.email,
  });
  await saveTicket(code, token);
  return Response.json({ code });
}
