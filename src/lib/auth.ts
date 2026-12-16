/**
 * Authentification applicative : comptes nominatifs, sessions côté serveur.
 *
 * Stockage (hors dépôt git, droits 600 en production) :
 *   AUTH_DIR (défaut ../.auth) / utilisateurs.json  — comptes, mots de passe hachés scrypt
 *                              / sessions.json      — empreintes SHA-256 des jetons, jamais le jeton
 *                              / connexions.log     — journal des connexions, sans mot de passe
 *
 * Aucun import de next/* ici : le module sert au proxy, aux route handlers,
 * aux layouts et au script CLI de gestion des comptes.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------- réglages

export const INACTIVITE_MS = 12 * 60 * 60 * 1000; // 12 h sans activité
export const DUREE_MAX_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours au plus
const RAFRAICHIR_VU_MS = 5 * 60 * 1000; // n'écrit « vu » qu'une fois toutes les 5 min

export const ECHECS_MAX = 5;
export const BLOCAGE_MS = 15 * 60 * 1000;

const SCRYPT = { N: 16384, r: 8, p: 1, longueur: 64 };

export function dossierAuth(): string {
  return process.env.AUTH_DIR || path.resolve(/* turbopackIgnore: true */ process.cwd(), "..", ".auth");
}
const fichier = (nom: string) => path.join(dossierAuth(), nom);

/** Cookie `__Host-` (Secure, sans Domain, Path=/) dès qu'on est en HTTPS. */
export function cookieSecurise(): boolean {
  return process.env.NODE_ENV === "production" && process.env.AUTH_COOKIE_INSECURE !== "1";
}
export function nomCookie(): string {
  return cookieSecurise() ? "__Host-indiana_session" : "indiana_session";
}

// ---------------------------------------------------------------- fichiers JSON

function lireJson<T>(nom: string, defaut: T): T {
  try {
    return JSON.parse(fs.readFileSync(fichier(nom), "utf8")) as T;
  } catch {
    return defaut;
  }
}

/** Écriture atomique (fichier temporaire puis rename), droits 600. */
function ecrireJson(nom: string, donnees: unknown): void {
  fs.mkdirSync(dossierAuth(), { recursive: true, mode: 0o700 });
  const cible = fichier(nom);
  const tmp = `${cible}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(donnees, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, cible);
}

// ---------------------------------------------------------------- utilisateurs

export type Utilisateur = {
  identifiant: string;
  nom: string;
  hash: string;
  actif: boolean;
  cree: string;
};
type FichierUtilisateurs = { utilisateurs: Utilisateur[] };

export const MOTIF_IDENTIFIANT = /^[a-z0-9][a-z0-9._-]{1,39}$/;
export const MDP_MIN = 12;
export const MDP_MAX = 128;

export function normaliserIdentifiant(brut: unknown): string {
  return typeof brut === "string" ? brut.trim().toLowerCase().slice(0, 40) : "";
}

export function lireUtilisateurs(): Utilisateur[] {
  return lireJson<FichierUtilisateurs>("utilisateurs.json", { utilisateurs: [] }).utilisateurs;
}
export function ecrireUtilisateurs(liste: Utilisateur[]): void {
  ecrireJson("utilisateurs.json", { utilisateurs: liste });
}

// ---------------------------------------------------------------- scrypt

function scryptAsync(mdp: string, sel: Buffer, N: number, r: number, p: number, len: number): Promise<Buffer> {
  return new Promise((ok, ko) =>
    crypto.scrypt(mdp.normalize("NFKC"), sel, len, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, cle) =>
      err ? ko(err) : ok(cle),
    ),
  );
}

/** Format : scrypt$N$r$p$selBase64$cleBase64 */
export async function hacherMotDePasse(mdp: string): Promise<string> {
  const sel = crypto.randomBytes(16);
  const { N, r, p, longueur } = SCRYPT;
  const cle = await scryptAsync(mdp, sel, N, r, p, longueur);
  return `scrypt$${N}$${r}$${p}$${sel.toString("base64")}$${cle.toString("base64")}`;
}

export async function verifierMotDePasse(mdp: string, stocke: string): Promise<boolean> {
  const parts = stocke.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, N, r, p, sel, attendu] = parts;
  const cleAttendue = Buffer.from(attendu, "base64");
  const cle = await scryptAsync(mdp, Buffer.from(sel, "base64"), +N, +r, +p, cleAttendue.length);
  return cle.length === cleAttendue.length && crypto.timingSafeEqual(cle, cleAttendue);
}

// Hash factice, calculé une fois : un identifiant inconnu coûte le même temps
// qu'un mot de passe faux (pas d'énumération des comptes par chronométrage).
let hashFactice: Promise<string> | null = null;
const obtenirHashFactice = () => (hashFactice ??= hacherMotDePasse(crypto.randomBytes(18).toString("base64")));
// Calculé dès le chargement : sinon la toute première tentative sur un compte
// inconnu coûterait deux scrypt et trahirait l'absence du compte.
void obtenirHashFactice();

// ---------------------------------------------------------------- limitation des tentatives

type Compteur = { echecs: number; bloqueJusqua: number; dernier: number };
const tentatives = new Map<string, Compteur>();

function compteur(cle: string, maintenant: number): Compteur {
  const c = tentatives.get(cle);
  // Un compteur sans échec depuis la durée de blocage repart de zéro.
  if (!c || (c.bloqueJusqua <= maintenant && maintenant - c.dernier > BLOCAGE_MS)) {
    const neuf = { echecs: 0, bloqueJusqua: 0, dernier: maintenant };
    tentatives.set(cle, neuf);
    return neuf;
  }
  return c;
}

/** Millisecondes de blocage restantes (0 = autorisé). Clés : ip:<ip> et compte:<identifiant>. */
export function blocageRestant(cles: string[], maintenant = Date.now()): number {
  return Math.max(0, ...cles.map((k) => compteur(k, maintenant).bloqueJusqua - maintenant));
}

function noterEchec(cles: string[], maintenant: number): void {
  for (const k of cles) {
    const c = compteur(k, maintenant);
    c.echecs += 1;
    c.dernier = maintenant;
    if (c.echecs >= ECHECS_MAX) {
      c.bloqueJusqua = maintenant + BLOCAGE_MS;
      c.echecs = 0;
    }
  }
  if (tentatives.size > 5000) {
    for (const [k, c] of tentatives) if (c.bloqueJusqua < maintenant) tentatives.delete(k);
  }
}

/** Réservé aux tests. */
export function _reinitialiserTentatives(): void {
  tentatives.clear();
}

// ---------------------------------------------------------------- journal

export function journaliser(evenement: string, details: Record<string, string>): void {
  try {
    fs.mkdirSync(dossierAuth(), { recursive: true, mode: 0o700 });
    const ligne = JSON.stringify({ t: new Date().toISOString(), evenement, ...details });
    fs.appendFileSync(fichier("connexions.log"), ligne + "\n", { mode: 0o600 });
  } catch {
    // Le journal ne doit jamais empêcher une connexion.
  }
}

// ---------------------------------------------------------------- sessions

type Session = { empreinte: string; identifiant: string; cree: number; vu: number };
type FichierSessions = { sessions: Session[] };

const empreinte = (jeton: string) => crypto.createHash("sha256").update(jeton).digest("hex");

function sessionsValides(liste: Session[], maintenant: number): Session[] {
  return liste.filter((s) => maintenant - s.vu < INACTIVITE_MS && maintenant - s.cree < DUREE_MAX_MS);
}

function creerSession(identifiant: string, maintenant: number): string {
  const jeton = crypto.randomBytes(32).toString("base64url");
  const { sessions } = lireJson<FichierSessions>("sessions.json", { sessions: [] });
  const liste = sessionsValides(sessions, maintenant);
  liste.push({ empreinte: empreinte(jeton), identifiant, cree: maintenant, vu: maintenant });
  ecrireJson("sessions.json", { sessions: liste });
  return jeton;
}

export type SessionOuverte = { identifiant: string; nom: string };

/**
 * Valide un jeton de session : session connue, non expirée, compte toujours actif.
 * Relue à chaque appel (le fichier est minuscule) : une déconnexion ou une
 * désactivation de compte prend effet immédiatement dans tous les processus.
 */
export function lireSession(jeton: string | undefined | null, maintenant = Date.now()): SessionOuverte | null {
  if (!jeton || jeton.length < 20 || jeton.length > 100) return null;
  const e = empreinte(jeton);
  const { sessions } = lireJson<FichierSessions>("sessions.json", { sessions: [] });
  const s = sessions.find((x) => x.empreinte === e);
  if (!s || maintenant - s.vu >= INACTIVITE_MS || maintenant - s.cree >= DUREE_MAX_MS) return null;

  const u = lireUtilisateurs().find((x) => x.identifiant === s.identifiant);
  if (!u || !u.actif) return null;

  if (maintenant - s.vu > RAFRAICHIR_VU_MS) {
    s.vu = maintenant;
    try {
      ecrireJson("sessions.json", { sessions: sessionsValides(sessions, maintenant) });
    } catch {
      /* lecture seule : la session reste valide jusqu'à son expiration */
    }
  }
  return { identifiant: u.identifiant, nom: u.nom };
}

export function fermerSession(jeton: string | undefined | null): void {
  if (!jeton) return;
  const e = empreinte(jeton);
  const { sessions } = lireJson<FichierSessions>("sessions.json", { sessions: [] });
  const reste = sessions.filter((s) => s.empreinte !== e);
  if (reste.length !== sessions.length) ecrireJson("sessions.json", { sessions: reste });
}

/** Ferme toutes les sessions d'un compte (désactivation, nouveau mot de passe). */
export function fermerSessionsDe(identifiant: string): number {
  const { sessions } = lireJson<FichierSessions>("sessions.json", { sessions: [] });
  const reste = sessions.filter((s) => s.identifiant !== identifiant);
  if (reste.length !== sessions.length) ecrireJson("sessions.json", { sessions: reste });
  return sessions.length - reste.length;
}

// ---------------------------------------------------------------- connexion

export type ResultatConnexion =
  | { ok: true; jeton: string; utilisateur: SessionOuverte }
  | { ok: false; raison: "invalide" | "bloque"; attenteMin?: number };

export async function connecter(
  identifiantBrut: unknown,
  mdpBrut: unknown,
  ip: string,
  maintenant = Date.now(),
): Promise<ResultatConnexion> {
  const identifiant = normaliserIdentifiant(identifiantBrut);
  const mdp = typeof mdpBrut === "string" ? mdpBrut.slice(0, MDP_MAX) : "";
  const cles = [`ip:${ip}`, `compte:${identifiant || "-"}`];

  const attente = blocageRestant(cles, maintenant);
  if (attente > 0) {
    journaliser("connexion_bloquee", { identifiant: identifiant || "-", ip });
    return { ok: false, raison: "bloque", attenteMin: Math.ceil(attente / 60000) };
  }

  const u = MOTIF_IDENTIFIANT.test(identifiant)
    ? lireUtilisateurs().find((x) => x.identifiant === identifiant)
    : undefined;

  // Toujours un calcul scrypt, compte connu ou non.
  const valide = mdp.length > 0 && (await verifierMotDePasse(mdp, u?.hash ?? (await obtenirHashFactice())));

  if (!u || !u.actif || !valide) {
    noterEchec(cles, maintenant);
    journaliser("connexion_echec", { identifiant: identifiant || "-", ip });
    return { ok: false, raison: "invalide" };
  }

  tentatives.delete(`compte:${identifiant}`);
  const jeton = creerSession(u.identifiant, maintenant);
  journaliser("connexion_ok", { identifiant: u.identifiant, ip });
  return { ok: true, jeton, utilisateur: { identifiant: u.identifiant, nom: u.nom } };
}

// ---------------------------------------------------------------- redirection

/** N'accepte qu'un chemin interne : « /radar?x=1 » oui ; « //evil », « https:… », « /\evil » non. */
export function cheminRetourSur(brut: unknown, defaut = "/tableau-de-bord"): string {
  if (typeof brut !== "string" || brut.length > 512) return defaut;
  if (!brut.startsWith("/") || brut.startsWith("//") || brut.includes("\\")) return defaut;
  if (/[\u0000-\u001f\u007f]/.test(brut)) return defaut;
  if (brut === "/connexion" || brut.startsWith("/connexion?") || brut.startsWith("/api/")) return defaut;
  return brut;
}

// ---------------------------------------------------------------- origine des requêtes

/**
 * Anti-CSRF pour les méthodes qui modifient : l'en-tête Origin doit désigner
 * l'hôte servi. Une requête sans Origin est refusée (les navigateurs l'envoient
 * toujours sur POST/PUT/PATCH/DELETE).
 */
export function origineAutorisee(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false;
  try {
    const o = new URL(origin);
    const autorisees = (process.env.AUTH_ORIGINES ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (autorisees.includes(o.origin)) return true;
    return o.host === host && (o.protocol === "https:" || !cookieSecurise());
  } catch {
    return false;
  }
}
