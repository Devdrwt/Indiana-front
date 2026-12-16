"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

type ErreursChamps = { identifiant?: string; motDePasse?: string };

export default function FormulaireConnexion({ suite }: { suite: string }) {
  const router = useRouter();
  const id = useId();
  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [visible, setVisible] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [champs, setChamps] = useState<ErreursChamps>({});
  const refId = useRef<HTMLInputElement>(null);
  const refMdp = useRef<HTMLInputElement>(null);

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);

    const manquants: ErreursChamps = {};
    if (!identifiant.trim()) manquants.identifiant = "Saisissez votre identifiant.";
    if (!motDePasse) manquants.motDePasse = "Saisissez votre mot de passe.";
    setChamps(manquants);
    if (manquants.identifiant) return refId.current?.focus();
    if (manquants.motDePasse) return refMdp.current?.focus();

    setEnvoi(true);
    try {
      const res = await fetch("/api/auth/connexion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, motDePasse, suite }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErreur(data.error ?? "La connexion a échoué. Réessayez dans un instant.");
        setMotDePasse("");
        setEnvoi(false);
        refMdp.current?.focus();
        return;
      }
      router.replace(data.suite ?? "/tableau-de-bord");
      router.refresh();
    } catch {
      setErreur("Le serveur ne répond pas. Vérifiez votre connexion Internet puis réessayez.");
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-5" aria-describedby={erreur ? `${id}-erreur` : undefined}>
      {erreur && (
        <div id={`${id}-erreur`} role="alert" className="connexion-alerte">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="10" cy="10" r="8" />
            <path d="M10 6v5M10 14v.1" />
          </svg>
          <span>{erreur}</span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-identifiant`} className="connexion-label">
          Identifiant <span className="connexion-requis">(obligatoire)</span>
        </label>
        <input
          ref={refId}
          id={`${id}-identifiant`}
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={40}
          value={identifiant}
          onChange={(e) => setIdentifiant(e.target.value)}
          aria-invalid={champs.identifiant ? true : undefined}
          aria-describedby={champs.identifiant ? `${id}-e-id` : `${id}-aide-id`}
          className="connexion-champ"
        />
        {champs.identifiant ? (
          <p id={`${id}-e-id`} className="connexion-erreur-champ">
            {champs.identifiant}
          </p>
        ) : (
          <p id={`${id}-aide-id`} className="connexion-aide">
            Celui que l&apos;administrateur vous a communiqué, souvent de la forme « prenom.nom ».
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-mdp`} className="connexion-label">
          Mot de passe <span className="connexion-requis">(obligatoire)</span>
        </label>
        <div className="relative">
          <input
            ref={refMdp}
            id={`${id}-mdp`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            aria-invalid={champs.motDePasse ? true : undefined}
            aria-describedby={champs.motDePasse ? `${id}-e-mdp` : undefined}
            className="connexion-champ pr-28"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            aria-controls={`${id}-mdp`}
            className="connexion-oeil"
          >
            {visible ? (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="M3 3l14 14M8.6 8.7a2 2 0 0 0 2.7 2.7M6 6.3C4.2 7.4 3 9 2.5 10c1.2 2.6 4 5 7.5 5 1.4 0 2.6-.4 3.7-1M10 5c3.5 0 6.3 2.4 7.5 5-.4.9-1 1.8-1.8 2.6" />
              </svg>
            ) : (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M2.5 10C3.7 7.4 6.5 5 10 5s6.3 2.4 7.5 5c-1.2 2.6-4 5-7.5 5s-6.3-2.4-7.5-5Z" />
                <circle cx="10" cy="10" r="2.2" />
              </svg>
            )}
            {visible ? "Masquer" : "Afficher"}
          </button>
        </div>
        {champs.motDePasse && (
          <p id={`${id}-e-mdp`} className="connexion-erreur-champ">
            {champs.motDePasse}
          </p>
        )}
      </div>

      <button type="submit" disabled={envoi} className="connexion-bouton">
        {envoi && (
          <svg aria-hidden="true" className="connexion-roue" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M10 2.5a7.5 7.5 0 1 1-7.5 7.5" />
          </svg>
        )}
        {envoi ? "Connexion en cours…" : "Se connecter"}
      </button>

      <p className="connexion-aide">
        Mot de passe oublié ou compte bloqué ? Demandez une réinitialisation à l&apos;administrateur de la plateforme.
        Après 5 essais infructueux, la connexion est suspendue 15 minutes.
      </p>
    </form>
  );
}
