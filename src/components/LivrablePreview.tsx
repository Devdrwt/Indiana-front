import Link from "next/link";
import type { Livrable } from "@/lib/livrables";
import { markdownToHtml } from "@/lib/markdown";
import { AGENTS, NEXT_STEPS, DRWINTECH } from "@/lib/constants";
import AgentBadge from "./AgentBadge";
import DeckActions from "./DeckActions";

export default function LivrablePreview({ livrable }: { livrable: Livrable }) {
  const html = markdownToHtml(livrable.content);
  const isDeck = livrable.agent === "presentateur";
  const nextAgents = NEXT_STEPS[livrable.agent] ?? [];

  return (
    <div className="max-w-4xl">
      {/* En-tête méta sur fond sombre */}
      <div className="glass-strong accent-top p-6 mb-5 flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <AgentBadge agent={livrable.agent} />
          <h1 className="text-2xl font-black text-white">
            {livrable.campagne || livrable.id}
          </h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {livrable.client} · {livrable.date}
            {livrable.framework ? ` · ${livrable.framework}` : ""}
            {livrable.format ? ` · ${livrable.format}` : ""}
          </p>
        </div>
        {isDeck && <DeckActions livrableId={livrable.id} />}
      </div>

      {/* Enchaînement : continuer la chaîne sur le même client / la même campagne */}
      {nextAgents.length > 0 && (
        <div className="glass p-5 mb-5">
          <p className="text-xs uppercase tracking-[0.15em] mb-3" style={{ color: DRWINTECH.or }}>
            Étape suivante
          </p>
          <div className="flex flex-wrap gap-2.5">
            {nextAgents.map((key) => {
              const a = AGENTS.find((x) => x.key === key);
              if (!a) return null;
              const href = `/nouveau?agent=${key}&client=${encodeURIComponent(
                livrable.client,
              )}&campagne=${encodeURIComponent(livrable.campagne)}`;
              return (
                <Link
                  key={key}
                  href={href}
                  className="glass card-hover px-4 py-2 flex items-center gap-2 text-sm"
                >
                  <span className="dot" style={{ color: a.color, background: a.color }} />
                  Lancer le {a.label}
                </Link>
              );
            })}
          </div>
          <p className="text-xs mt-3" style={{ color: "var(--muted)" }}>
            Le formulaire sera prérempli avec <strong className="text-white/80">{livrable.client}</strong>
            {livrable.campagne ? (
              <>
                {" "}et la campagne <strong className="text-white/80">{livrable.campagne}</strong>
              </>
            ) : null}
            .
          </p>
        </div>
      )}

      {/* Contenu markdown sur feuille ivoire pour la lisibilité */}
      <article
        className="prose-drwintech paper p-8 md:p-10"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
