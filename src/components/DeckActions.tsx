"use client";

import { useState } from "react";
import { DRWINTECH } from "@/lib/constants";

type Kind = "pptx" | "pdf";

const ENDPOINTS: Record<Kind, string> = {
  pptx: "/api/presentations/pptx",
  pdf: "/api/presentations/generate",
};

export default function DeckActions({ livrableId }: { livrableId: string }) {
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(kind: Kind) {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(ENDPOINTS[kind], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ livrableId }),
      });

      if (!res.ok) {
        const text = await res.text();
        let msg = text;
        try {
          msg = JSON.parse(text).error ?? text;
        } catch {
          /* réponse non JSON */
        }
        setError(`Échec ${kind.toUpperCase()} : ${msg.slice(0, 220)}`);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      // Le lien doit être DANS le document, et l'URL blob ne doit pas être
      // révoquée avant que le navigateur ait démarré le téléchargement.
      const a = document.createElement("a");
      a.href = url;
      a.download = `${livrableId}.${kind}`;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <button
          onClick={() => download("pptx")}
          disabled={busy !== null}
          style={{ background: DRWINTECH.or }}
          className="text-white text-sm px-4 py-2 rounded-lg font-medium disabled:opacity-50 whitespace-nowrap"
        >
          {busy === "pptx" ? "Génération PPTX…" : "Télécharger le PowerPoint"}
        </button>
        <button
          onClick={() => download("pdf")}
          disabled={busy !== null}
          className="glass card-hover text-sm px-4 py-2 rounded-lg font-medium disabled:opacity-50 whitespace-nowrap"
        >
          {busy === "pdf" ? "Génération PDF…" : "PDF"}
        </button>
      </div>
      {busy === "pptx" && (
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Construction du .pptx (peut prendre 1–2 min)…
        </span>
      )}
      {error && (
        <span className="text-xs max-w-md text-right" style={{ color: "#fca5a5" }}>
          {error}
        </span>
      )}
    </div>
  );
}
