import { NextResponse, type NextRequest } from "next/server";
import { lireSession, nomCookie, origineAutorisee } from "@/lib/auth";

/** Chemins accessibles sans session. */
const PUBLICS = new Set(["/", "/connexion", "/api/auth/connexion"]);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const methode = request.method;

  // Anti-CSRF : toute écriture vers l'API doit venir de l'application elle-même.
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(methode)) {
    if (!origineAutorisee(request.headers.get("origin"), request.headers.get("host"))) {
      return NextResponse.json({ error: "Requête refusée : origine non reconnue." }, { status: 403 });
    }
  }

  const session = lireSession(request.cookies.get(nomCookie())?.value);

  if (PUBLICS.has(pathname)) {
    // Déjà connecté : la page de connexion renvoie vers le tableau de bord.
    if (pathname === "/connexion" && session) {
      return NextResponse.redirect(new URL("/tableau-de-bord", request.url));
    }
    return NextResponse.next();
  }

  if (session) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  }
  const url = new URL("/connexion", request.url);
  url.searchParams.set("suite", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Tout sauf les ressources statiques de Next et les fichiers publics.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)"],
};
