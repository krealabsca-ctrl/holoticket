import { visitorId } from "@/lib/auth";
import { queueHeartbeat, MAX_ACTIVE } from "@/lib/store";

export async function POST() {
  const id = await visitorId();
  const r = await queueHeartbeat(id);
  return Response.json({ ...r, max: MAX_ACTIVE });
}
