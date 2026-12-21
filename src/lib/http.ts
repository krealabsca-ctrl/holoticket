/** Lee la respuesta como JSON aunque el servidor devuelva HTML o vacío. */
export async function readJson(r: Response): Promise<{ error?: string; fields?: Record<string, string>; [k: string]: unknown }> {
  const t = await r.text();
  try { return t ? JSON.parse(t) : {}; }
  catch { return { error: r.ok ? "" : `El servidor no respondió correctamente (${r.status}). Intenta de nuevo en un momento.` }; }
}
