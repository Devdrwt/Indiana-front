"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Etat = { en_cours: boolean; debut: string | null; fin: string | null; erreur: string | null };

/**
 * Lance une passe du radar via le backend (proxy /api/radar) et suit son
 * avancement. Une passe dure plusieurs minutes : le site source est lent.
 */
export default function RadarRefresh() {
  const router = useRouter();
  const [message, setMessage] = useState<{ type: "info" | "ok" | "erreur"; texte: string } | null>(null);
  const [enCours, setEnCours] = useState(false);
  const minuteur = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (minuteur.current) clearInterval(minuteur.current);
  }, []);

  function suivre() {
    minuteur.current = setInterval(async () => {
      try {
        const r = await fetch("/api/radar/etat", { cache: "no-store" });
        const etat: Etat = await r.json();
        if (etat.en_cours) return;
        if (minuteur.current) clearInterval(minuteur.current);
        setEnCours(false);
        if (etat.erreur) {
          setMessage({ type: "erreur", texte: `La mise à jour a échoué : ${etat.erreur}` });
        } else {
          setMessage({ type: "ok", texte: "Radar mis à jour. Les résultats ci-dessous sont à jour." });
          router.refresh();
        }
      } catch {
        // Le backend peut répondre lentement pendant la passe : on réessaie au prochain tour.
      }
    }, 10_000);
  }

  async function lancer() {
    setMessage({ type: "info", texte: "Mise à jour lancée. Comptez 5 à 15 minutes, vous pouvez continuer à naviguer." });
    setEnCours(true);
    try {
      const r = await fetch("/api/radar/run", { method: "POST" });
      const corps = await r.json().catch(() => ({}));
      if (r.status === 409) {
        setMessage({ type: "info", texte: "Une mise à jour est déjà en cours. Suivi de son avancement…" });
      } else if (!r.ok) {
        setEnCours(false);
        setMessage({ type: "erreur", texte: corps.message ?? "Impossible de lancer la mise à jour." });
        return;
      }
      suivre();
    } catch {
      setEnCours(false);
      setMessage({ type: "erreur", texte: "Le dashboard ne parvient pas à joindre le backend." });
    }
  }

  const icone = message?.type === "erreur" ? "✕" : message?.type === "ok" ? "✓" : "ℹ";

  return (
    <div className="flex flex-col gap-3">
      <div>
        <button type="button" onClick={lancer} disabled={enCours} className="btn-radar" aria-describedby="radar-aide">
          {enCours ? "Mise à jour en cours…" : "Mettre à jour le radar"}
        </button>
      </div>
      <p id="radar-aide" className="text-sm" style={{ color: "var(--muted)" }}>
        Interroge Umucyo et Job in Rwanda, puis fait noter les nouveaux appels d&apos;offres. Comptez jusqu&apos;à 40 minutes.
      </p>
      <div aria-live="polite" role={message?.type === "erreur" ? "alert" : "status"}>
        {message ? (
          <p className="text-base">
            <span aria-hidden="true">{icone} </span>
            {message.texte}
          </p>
        ) : null}
      </div>
    </div>
  );
}
