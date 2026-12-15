import { appelBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET() {
  return appelBackend("/api/radar/umucyo/etat", "GET");
}
