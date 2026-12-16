import { appelBackend } from "@/lib/backend";
import { exigerSessionApi } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { refus } = await exigerSessionApi("GET");
  if (refus) return refus;

  return appelBackend("/api/radar/umucyo/etat", "GET");
}
