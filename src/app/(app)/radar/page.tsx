import Link from "next/link";
import {
  chargerRadar,
  NIVEAUX,
  acces,
  dateLisible,
  joursRestants,
  libelleEcheance,
  documentPourAgent,
  estAvis,
  lireFiltres,
  filtrer,
  type Opportunite,
  type Filtres,
} from "@/lib/radar";
import RadarRefresh from "@/components/RadarRefresh";

export const dynamic = "force-dynamic";

export default async function RadarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const f = lireFiltres(await searchParams);
  const data = chargerRadar();

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-4xl font-black text-gradient">Radar des appels d&apos;offres</h1>
        <div className="glass p-8 text-base leading-relaxed" role="status">
          <p>
            <span aria-hidden="true">ℹ </span>
            Aucun résultat de radar pour l&apos;instant. Lancez une première passe ci-dessous,
            ou dans un terminal : <code className="text-white">cd Indiana-back &amp;&amp; python -m radar</code>.
          </p>
          <div className="mt-6">
            <RadarRefresh />
          </div>
        </div>
      </div>
    );
  }

  const source = f.vue === "plans" ? data.plans : f.vue === "prives" ? data.prives : data.avis;
  const resultats = filtrer(source, f);
  const nonNotes = resultats.filter((o) => o.pertinence?.score == null).length;
  const estCoeur = (o: Opportunite) =>
    o.pertinence?.score === 3 && !o.pertinence.individuel && acces(o.methode).accessible;
  const coeurAvis = data.avis.filter(estCoeur).length;
  const coeurPlans = data.plans.filter(estCoeur).length;
  const coeurPrives = data.prives.filter(estCoeur).length;
  const coeur = coeurAvis + coeurPlans + coeurPrives;
  const pannePrives = data.erreurs.jobinrwanda;

  /** Lien vers une vue en gardant les autres filtres (formulaire GET équivalent). */
  const lienVue = (vue: Filtres["vue"], score = f.score) => {
    const p = new URLSearchParams({ filtre: "1", vue, score: String(score) });
    if (f.accessibles) p.set("accessibles", "1");
    if (f.individuels) p.set("individuels", "1");
    if (f.q) p.set("q", f.q);
    return `/radar?${p.toString()}`;
  };
  const ONGLETS: { vue: Filtres["vue"]; titre: string; total: number; coeur: number }[] = [
    { vue: "avis", titre: "Appels d'offres publics", total: data.avis.length, coeur: coeurAvis },
    { vue: "prives", titre: "Secteur privé", total: data.prives.length, coeur: coeurPrives },
    { vue: "plans", titre: `Marchés à venir (plans ${data.exercice})`, total: data.plans.length, coeur: coeurPlans },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="glass-strong accent-top p-8 md:p-10">
        <p className="text-sm uppercase tracking-[0.2em] mb-3" style={{ color: "var(--or-soft)" }}>
          Veille marchés publics et privés · Rwanda
        </p>
        <h1 className="text-4xl md:text-5xl font-black leading-tight text-gradient">
          Radar des appels d&apos;offres
        </h1>
        <p className="mt-3 max-w-[70ch] text-base leading-relaxed" style={{ color: "var(--muted)" }}>
          Appels d&apos;offres (DAO) publiés sur Umucyo, le portail public des marchés du Rwanda,
          et sur Job in Rwanda pour le secteur privé, triés selon leur rapport avec les activités
          de Drwintech, fourniture de matériel informatique comprise. Dernière mise à jour :{" "}
          <strong className="text-white">{dateLisible(data.genere_le)}</strong>
          {data.modele ? <> · notes attribuées par {data.modele.includes(",") ? "les modèles" : "le modèle"} {data.modele}</> : null}.
        </p>

        <dl data-guide="radar-indicateurs" className="mt-7 flex flex-wrap gap-3">
          <Stat label="Avis publics analysés" value={data.stats.avis_ouverts ?? 0} />
          <Stat label="Avis privés analysés" value={data.prives.length} />
          <Stat label={`Lignes de plans ${data.exercice}`} value={data.stats.plans_trouves ?? 0} />
          <Stat label="Cœur de métier accessibles" value={coeur} />
        </dl>

        {/* Résumé : où sont les marchés dans nos métiers, en un clic. */}
        <div className="radar-resume mt-6" data-guide="radar-resume">
          <p className="radar-resume-titre">Dans nos métiers (★ cœur de métier, ouverts à la concurrence) :</p>
          <div className="radar-resume-liens">
            <Link href={lienVue("avis", 3)} className="radar-resume-lien">
              <strong>{coeurAvis}</strong>
              <span>appel{coeurAvis > 1 ? "s" : ""} d&apos;offres public{coeurAvis > 1 ? "s" : ""} ouvert{coeurAvis > 1 ? "s" : ""}, à répondre maintenant</span>
            </Link>
            <Link href={lienVue("prives", 3)} className="radar-resume-lien">
              <strong>{coeurPrives}</strong>
              <span>appel{coeurPrives > 1 ? "s" : ""} d&apos;offres du secteur privé, à répondre maintenant</span>
            </Link>
            <Link href={lienVue("plans", 3)} className="radar-resume-lien">
              <strong>{coeurPlans}</strong>
              <span>marché{coeurPlans > 1 ? "s" : ""} à venir, annoncé{coeurPlans > 1 ? "s" : ""} dans les plans {data.exercice}</span>
            </Link>
          </div>
        </div>

        <div className="mt-6" data-guide="radar-actualiser">
          <RadarRefresh />
        </div>
      </header>

      {/* Filtres : formulaire GET, utilisable sans JavaScript */}
      <section aria-labelledby="titre-filtres" data-guide="radar-filtres" className="glass p-6">
        <h2 id="titre-filtres" className="text-xl font-bold text-white mb-4">
          Filtrer
        </h2>
        <form method="get" className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 items-end">
          <input type="hidden" name="filtre" value="1" />
          {/* La source se choisit par les onglets au-dessus des résultats. */}
          <input type="hidden" name="vue" value={f.vue} />

          <div className="flex flex-col gap-2">
            <label htmlFor="score" className="text-sm font-semibold">
              Pertinence minimale
            </label>
            <select id="score" name="score" defaultValue={String(f.score)} className="input-radar">
              <option value="3">★ Cœur de métier seulement</option>
              <option value="2">◆ Adjacent et plus</option>
              <option value="1">○ Lien faible et plus</option>
              <option value="0">Tout afficher</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="q" className="text-sm font-semibold">
              Mot-clé, entité ou référence
            </label>
            <input id="q" name="q" type="search" defaultValue={f.q} className="input-radar" placeholder="ex. RISA, software" />
          </div>

          <fieldset className="flex flex-col gap-1">
            <legend className="sr-only">Options</legend>
            <label className="flex items-center gap-3 min-h-11 cursor-pointer">
              <input type="checkbox" name="accessibles" value="1" defaultChecked={f.accessibles} className="size-5" />
              Masquer les marchés fermés (gré à gré, sur invitation)
            </label>
            <label className="flex items-center gap-3 min-h-11 cursor-pointer">
              <input type="checkbox" name="individuels" value="1" defaultChecked={f.individuels} className="size-5" />
              Inclure les postes de consultant individuel
            </label>
          </fieldset>

          <div className="md:col-span-2 lg:col-span-4 flex flex-wrap gap-3">
            <button type="submit" className="btn-radar btn-radar-primaire">
              Appliquer les filtres
            </button>
            <Link href="/radar" className="btn-radar">
              Réinitialiser
            </Link>
          </div>
        </form>
      </section>

      <section aria-labelledby="titre-resultats">
        <nav aria-label="Source des marchés" className="radar-onglets" data-guide="radar-onglets">
          {ONGLETS.map((o) => (
            <Link
              key={o.vue}
              href={lienVue(o.vue)}
              aria-current={f.vue === o.vue ? "page" : undefined}
              className="radar-onglet"
            >
              <span className="radar-onglet-titre">{o.titre}</span>
              <span className="radar-onglet-compte">
                ★ {o.coeur} dans nos métiers · {o.total} au total
              </span>
            </Link>
          ))}
        </nav>
        <h2 id="titre-resultats" className="text-2xl font-bold text-white mb-2">
          {f.vue === "plans"
            ? `Marchés à venir (plans ${data.exercice})`
            : f.vue === "prives"
              ? "Appels d'offres du secteur privé"
              : "Appels d'offres publics ouverts"}
        </h2>
        <p className="text-base mb-4" style={{ color: "var(--muted)" }} role="status">
          {resultats.length} résultat{resultats.length > 1 ? "s" : ""} sur {source.length}.
          {f.vue === "plans"
            ? " Les plans annoncent les marchés de l'exercice : l'avis n'est pas encore publié, c'est le moment de se préparer."
            : f.vue === "prives"
              ? " Avis d'entreprises, d'ONG et d'organisations internationales publiés sur Job in Rwanda, dont la date limite n'est pas passée."
              : " Appels d'offres dont la date limite n'est pas passée."}
          {nonNotes > 0
            ? ` Dont ${nonNotes} pas encore noté${nonNotes > 1 ? "s" : ""}, en fin de liste : à vérifier vous-même, le radar réessaiera à sa prochaine mise à jour.`
            : ""}
        </p>

        {f.vue === "prives" && pannePrives ? (
          <div className="radar-renvoi" role="alert">
            <span aria-hidden="true">⚠</span>
            <p>
              Job in Rwanda n&apos;a pas pu être consulté lors de la dernière mise à jour. La liste
              ci-dessous reprend les avis connus encore ouverts ; le radar réessaiera à sa prochaine passe.
            </p>
          </div>
        ) : null}

        {f.vue === "avis" && resultats.length <= 1 && coeurPlans > 0 ? (
          <div className="radar-renvoi" role="note">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8h.01M11 12h1v4h1" />
            </svg>
            <p>
              Peu d&apos;appels d&apos;offres ouverts correspondent à nos métiers aujourd&apos;hui.{" "}
              <strong>{coeurPlans} marché{coeurPlans > 1 ? "s" : ""}</strong> dans nos métiers{" "}
              {coeurPlans > 1 ? "sont annoncés" : "est annoncé"} pour {data.exercice} : c&apos;est le moment de les préparer.{" "}
              <Link href={lienVue("plans", 3)} className="radar-renvoi-lien">
                Voir les marchés à venir
              </Link>
            </p>
          </div>
        ) : null}

        {resultats.length === 0 ? (
          <div className="glass p-8 text-base" style={{ color: "var(--muted)" }}>
            Aucun appel d&apos;offres ne correspond à ces filtres. Essayez d&apos;abaisser la pertinence minimale
            ou de consulter les plans de passation.
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {resultats.map((o) => (
              <Carte key={o.id} o={o} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Carte({ o }: { o: Opportunite }) {
  const p = o.pertinence;
  const niveau = p?.score != null ? NIVEAUX[p.score] : null;
  const a = acces(o.methode);
  const prive = o.source === "jobinrwanda";
  const jours = estAvis(o) ? joursRestants(o.date_limite) : null;
  const lienAgent =
    "/nouveau?" +
    new URLSearchParams({
      agent: "appel-offres",
      client: "drwintech",
      campagne: prive ? "radar-jobinrwanda" : "radar-umucyo",
      source: documentPourAgent(o),
    }).toString();

  return (
    <li data-guide="radar-carte" className="glass p-5 md:p-6">
      <article aria-labelledby={`t-${o.id}`} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {niveau ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold border"
              style={{ color: niveau.couleur, borderColor: niveau.couleur }}
              title={niveau.detail}
            >
              <span aria-hidden="true">{niveau.icone}</span>
              {niveau.libelle}
            </span>
          ) : (
            <span className="rounded-full px-3 py-1 border border-white/20">
              <span aria-hidden="true">⚠ </span>Non noté, à vérifier
            </span>
          )}
          <span className="rounded-full px-3 py-1 border border-white/20" title={a.detail}>
            {a.accessible ? "" : <span aria-hidden="true">⚠ </span>}
            {a.libelle}
          </span>
          <span className="rounded-full px-3 py-1 border border-white/20">{o.type_libelle}</span>
          {p?.individuel ? (
            <span className="rounded-full px-3 py-1 border border-white/20">
              <span aria-hidden="true">⚠ </span>Consultant individuel
            </span>
          ) : null}
        </div>

        <h3 id={`t-${o.id}`} className="text-lg md:text-xl font-bold text-white leading-snug max-w-[80ch]">
          {o.titre}
        </h3>

        {p?.raison ? (
          <p className="text-base leading-relaxed max-w-[75ch]" style={{ color: "var(--ink)" }}>
            {p.raison}
          </p>
        ) : null}

        <dl className="grid gap-x-6 gap-y-1 text-[15px] sm:grid-cols-2 lg:grid-cols-4" style={{ color: "var(--muted)" }}>
          <Info label={prive ? "Acheteur" : "Entité"} value={(o.entite ?? "—") + (o.lieu ? ` · ${o.lieu}` : "")} />
          <Info label="Référence" value={o.reference} />
          {estAvis(o) ? (
            <Info
              label="Date limite"
              value={dateLisible(o.date_limite) + libelleEcheance(jours)}
            />
          ) : (
            <Info label="Exercice" value={o.exercice ?? "—"} />
          )}
          <Info label="Méthode" value={a.detail} />
        </dl>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link href={lienAgent} data-guide="radar-preparer" className="btn-radar btn-radar-primaire">
            Préparer la réponse<span className="sr-only"> : {o.titre}</span>
          </Link>
          <a href={o.url} target="_blank" rel="noopener noreferrer" className="btn-radar">
            {prive
              ? "Voir l'annonce sur Job in Rwanda"
              : o.source === "umucyo-avis"
                ? "Voir la fiche sur Umucyo"
                : "Voir la ligne du plan sur Umucyo"}
            <span className="sr-only"> : {o.reference} (nouvel onglet)</span>
            <span aria-hidden="true"> ↗</span>
          </a>
        </div>
      </article>
    </li>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1.5 min-w-0">
      <dt className="font-semibold shrink-0">{label} :</dt>
      <dd className="text-white break-words min-w-0">{value}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass px-5 py-3 flex flex-col-reverse">
      <dt className="text-sm" style={{ color: "var(--muted)" }}>
        {label}
      </dt>
      <dd className="text-2xl font-black text-white">{value}</dd>
    </div>
  );
}
