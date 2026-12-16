import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { lireSession, nomCookie, origineAutorisee, type SessionOuverte } from "./auth";

export async function sessionCourante(): Promise<SessionOuverte | null> {
  const jar = await cookies();
  return lireSession(jar.get(nomCookie())?.value);
}

/** Pages et layouts protégés : redirige vers /connexion si la session est absente ou expirée. */
export async function exigerSessionPage(retour = "/tableau-de-bord"): Promise<SessionOuverte> {
  const s = await sessionCourante();
  if (!s) redirect(`/connexion?suite=${encodeURIComponent(retour)}`);
  return s;
}

/**
 * Routes API : renvoie la session, ou une réponse 401/403 à retourner telle quelle.
 * Revérifie aussi l'origine pour les méthodes qui modifient (défense en profondeur :
 * le proxy le fait déjà).
 */
export async function exigerSessionApi(
  methode = "GET",
): Promise<{ session: SessionOuverte; refus?: never } | { session?: never; refus: NextResponse }> {
  if (methode !== "GET" && methode !== "HEAD") {
    const h = await headers();
    if (!origineAutorisee(h.get("origin"), h.get("host"))) {
      return { refus: NextResponse.json({ error: "Requête refusée : origine non reconnue." }, { status: 403 }) };
    }
  }
  const s = await sessionCourante();
  if (!s) {
    return {
      refus: NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 }),
    };
  }
  return { session: s };
}
