import { NextResponse, type NextRequest } from "next/server";
import { cookieSecurise, fermerSession, journaliser, lireSession, nomCookie, origineAutorisee } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!origineAutorisee(req.headers.get("origin"), req.headers.get("host"))) {
    return NextResponse.json({ error: "Requête refusée : origine non reconnue." }, { status: 403 });
  }
  const jeton = req.cookies.get(nomCookie())?.value;
  const s = lireSession(jeton);
  fermerSession(jeton);
  if (s) journaliser("deconnexion", { identifiant: s.identifiant });

  const res = NextResponse.json({ suite: "/connexion" });
  res.cookies.set(nomCookie(), "", {
    httpOnly: true,
    secure: cookieSecurise(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
