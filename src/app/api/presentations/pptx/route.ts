import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getLivrableById } from "@/lib/livrables";
import { exigerSessionApi } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // la génération PPTX passe par l'exécution de code

const FILES_BETA = "files-api-2025-04-14";

// Le file_id du .pptx est niché dans les blocs de résultat d'exécution de code.
// On scanne récursivement plutôt que de dépendre de la forme exacte des blocs.
function collectFileIds(node: unknown, out: string[] = []): string[] {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const n of node) collectFileIds(n, out);
    return out;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj.file_id === "string") out.push(obj.file_id);
  for (const v of Object.values(obj)) collectFileIds(v, out);
  return out;
}

export async function POST(req: Request) {
  const { refus } = await exigerSessionApi("POST");
  if (refus) return refus;

  let livrableId: string | undefined;
  try {
    ({ livrableId } = await req.json());
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }
  if (!livrableId) {
    return NextResponse.json({ error: "livrableId requis." }, { status: 400 });
  }

  const livrable = getLivrableById(livrableId);
  if (!livrable) {
    return NextResponse.json({ error: "Livrable introuvable." }, { status: 404 });
  }
  // L'export PPTX repose sur la compétence `pptx` + exécution de code
  // d'Anthropic : il ne peut pas passer par OpenRouter.
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      {
        error:
          "L'export PowerPoint nécessite une clé Anthropic (compétence pptx + exécution de code). Renseigne ANTHROPIC_API_KEY, ou utilise le bouton PDF qui fonctionne sans API.",
      },
      { status: 400 },
    );
  }

  const client = new Anthropic();

  const prompt = `Construis une présentation PowerPoint (.pptx) au format 16:9 à partir du deck Markdown ci-dessous.

Consignes de mise en forme (charte Drwintech) :
- Fond ivoire #FEFBF3, titres en navy #0A1F44, accents en or #D97706, sous-titres en cyan #0891B2.
- Une slide PowerPoint par section « ## Slide N - Titre ».
- Reprends le titre de chaque slide, puis son contenu en puces lisibles (pas de pavés).
- Quand le markdown indique « Visuel suggéré : … », ajoute une zone de texte discrète en bas de slide avec cette suggestion.
- Police lisible, corps ≥ 18pt. Numérote les slides.

Enregistre le fichier final sous le nom « ${livrable.id}.pptx ».

--- DECK MARKDOWN ---
${livrable.content}`;

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 16000,
      betas: ["code-execution-2025-08-25", "skills-2025-10-02"],
      container: { skills: [{ type: "anthropic", skill_id: "pptx", version: "latest" }] },
      tools: [{ type: "code_execution_20260521", name: "code_execution" }],
      messages: [{ role: "user", content: prompt }],
    });

    const fileIds = collectFileIds(response.content);
    if (fileIds.length === 0) {
      return NextResponse.json(
        { error: "Aucun fichier généré. Réessaie — le deck est peut-être trop court ou mal découpé (## Slide N)." },
        { status: 502 },
      );
    }

    // On retient le fichier .pptx (le dernier généré si plusieurs).
    let pptxId: string | null = null;
    let fileName = `${livrable.id}.pptx`;
    for (const id of fileIds.reverse()) {
      try {
        const meta = await client.beta.files.retrieveMetadata(id, { betas: [FILES_BETA] });
        if (meta.filename?.toLowerCase().endsWith(".pptx")) {
          pptxId = id;
          fileName = meta.filename;
          break;
        }
      } catch {
        // métadonnée indisponible : on tente le fichier suivant
      }
    }
    if (!pptxId) {
      return NextResponse.json({ error: "Le fichier généré n'est pas un .pptx." }, { status: 502 });
    }

    const fileResponse = await client.beta.files.download(pptxId, { betas: [FILES_BETA] });
    const bytes = Buffer.from(await fileResponse.arrayBuffer());

    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur inconnue.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
