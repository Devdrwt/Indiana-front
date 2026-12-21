import { NextResponse } from "next/server";
import { runAgent, RUNNABLE_AGENTS } from "@/lib/agents-runtime";
import type { Agent } from "@/lib/livrables";
import { exigerSessionApi } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 340; // essais des modèles de secours et correction compris

export async function POST(req: Request) {
  const { refus } = await exigerSessionApi("POST");
  if (refus) return refus;

  let body: {
    agent?: Agent;
    client?: string;
    campagne?: string;
    contexte?: string;
    format?: string;
    input?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const { agent, client, campagne, contexte, format, input } = body;

  if (!agent || !RUNNABLE_AGENTS.includes(agent)) {
    return NextResponse.json(
      { error: `Agent invalide ou non pilotable. Choisis parmi : ${RUNNABLE_AGENTS.join(", ")}` },
      { status: 400 },
    );
  }
  if (!client || !campagne) {
    return NextResponse.json({ error: "client et campagne sont requis." }, { status: 400 });
  }
  // SEC-004 : bornes de taille (coût LLM, abus). ~200 000 caractères ≈ un DAO volumineux.
  const LIMITES: [string, unknown, number][] = [
    ["client", client, 40], ["campagne", campagne, 100], ["format", format, 40],
    ["contexte", contexte, 5_000], ["document d'entrée", input, 200_000],
  ];
  for (const [nom, valeur, max] of LIMITES) {
    if (valeur != null && (typeof valeur !== "string" || valeur.length > max)) {
      return NextResponse.json(
        { error: `Le champ « ${nom} » est trop long (maximum ${max.toLocaleString("fr-FR")} caractères).` },
        { status: 400 },
      );
    }
  }

  try {
    const result = await runAgent({ agent, client, campagne, contexte, format, input });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
