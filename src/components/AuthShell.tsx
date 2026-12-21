import Link from "next/link";
import Logo from "./Logo";

export default function AuthShell({ children, title, sub }: { children: React.ReactNode; title: string; sub: string }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
        <Link href="/" className="flex justify-center"><Logo /></Link>
        <h1 className="mt-4 text-center text-xl font-bold">{title}</h1>
        <p className="mb-5 text-center text-sm text-slate-300">{sub}</p>
        {children}
      </div>
    </main>
  );
}

export const inputCls = "w-full rounded-lg bg-white/10 px-3 py-2 outline-none ring-amber-400 focus:ring-2 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-400";
export function Field({ label, error, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-slate-300">{label}</span>
      <input {...p} aria-invalid={!!error} className={inputCls} />
      {error && <span className="mt-1 block text-xs text-red-400">{error}</span>}
    </label>
  );
}
