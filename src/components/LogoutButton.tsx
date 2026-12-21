"use client";
import { useRouter } from "next/navigation";
export default function LogoutButton() {
  const router = useRouter();
  return <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); }}
    className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20">Salir</button>;
}
