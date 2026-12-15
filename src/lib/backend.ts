import "server-only";
import { NextResponse } from "next/server";

/**
 * Appel du backend FastAPI depuis le serveur Next. RADAR_TOKEN, s'il est
 * défini, n'est jamais exposé au navigateur.
 *   BACKEND_URL  (défaut http://127.0.0.1:8000)
 *   RADAR_TOKEN  (identique à celui de Indiana-back/.env)
 */
export async function appelBackend(chemin: string, methode: "GET" | "POST") {
  const base = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
  const headers: Record<string, string> = {};
  if (process.env.RADAR_TOKEN) headers["X-Radar-Token"] = process.env.RADAR_TOKEN;

  try {
    const r = await fetch(base + chemin, {
      method: methode,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const corps = await r.json().catch(() => ({}));
    if (!r.ok) {
      const messages: Record<number, string> = {
        401: "Le backend refuse la demande : le jeton du radar (RADAR_TOKEN) est absent ou différent.",
        409: "Une mise à jour du radar est déjà en cours.",
      };
      return NextResponse.json(
        { message: messages[r.status] ?? "Le backend a renvoyé une erreur. Consultez sa console." },
        { status: r.status },
      );
    }
    return NextResponse.json(corps, { status: r.status });
  } catch {
    return NextResponse.json(
      { message: "Backend injoignable. Démarrez-le : cd Indiana-back && uvicorn main:app --port 8000" },
      { status: 502 },
    );
  }
}
