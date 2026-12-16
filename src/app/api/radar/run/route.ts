import { NextResponse } from "next/server";
import { appelBackend } from "@/lib/backend";
import { exigerSessionApi } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Proxy vers POST /api/radar/umucyo/run : le jeton reste côté serveur. */
export async function POST() {
  const { refus } = await exigerSessionApi("POST");
  if (refus) return refus;

  return appelBackend("/api/radar/umucyo/run", "POST");
}

export async function GET() {
  return NextResponse.json({ message: "Utiliser POST." }, { status: 405 });
}
