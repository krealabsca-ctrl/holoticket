import { EVENT } from "@/lib/stadium";


export async function GET() {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${EVENT.lat}&longitude=${EVENT.lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation_probability&timezone=America%2FCaracas`;
  try {
    const r = await fetch(u, { next: { revalidate: 600 } });
    const j = await r.json();
    return Response.json(j.current);
  } catch {
    return Response.json({ error: "clima no disponible" }, { status: 503 });
  }
}
