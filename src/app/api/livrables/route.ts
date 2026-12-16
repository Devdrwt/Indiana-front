import { NextResponse } from "next/server";
import { getLivrables } from "@/lib/livrables";
import { exigerSessionApi } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { refus } = await exigerSessionApi("GET");
  if (refus) return refus;

  return NextResponse.json(getLivrables());
}
