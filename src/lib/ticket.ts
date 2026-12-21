import { SignJWT, jwtVerify } from "jose";

const key = () => new TextEncoder().encode(process.env.TICKET_SECRET!);

/** Token del ticket (identifica la compra). */
export async function signTicket(data: TicketData) {
  return new SignJWT(data as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().sign(key());
}
export async function readTicket(token: string) {
  const { payload } = await jwtVerify(token, key());
  return payload as unknown as TicketData;
}

/** QR rotativo: válido 30 s, así una captura de pantalla no sirve. */
export async function rotatingQr(code: string) {
  return new SignJWT({ c: code }).setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime("30s").sign(key());
}

export type TicketData = {
  code: string; event: string; venue: string; startsAt: string;
  zone: string; zoneName: string; row: string; seat: number; price: number; holder: string;
};
