import { NextResponse, type NextRequest } from "next/server";
import { cheminRetourSur, connecter, cookieSecurise, DUREE_MAX_MS, nomCookie, origineAutorisee } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ip = (req: NextRequest) =>
  // L'application n'écoute que sur 127.0.0.1 : seul nginx peut poser X-Real-IP.
  req.headers.get("x-real-ip")?.trim().slice(0, 64) || "local";

export async function POST(req: NextRequest) {
  if (!origineAutorisee(req.headers.get("origin"), req.headers.get("host"))) {
    return NextResponse.json({ error: "Requête refusée : origine non reconnue." }, { status: 403 });
  }

  let corps: { identifiant?: unknown; motDePasse?: unknown; suite?: unknown };
  try {
    corps = await req.json();
  } catch {
    return NextResponse.json({ error: "Formulaire illisible : rechargez la page." }, { status: 400 });
  }

  const r = await connecter(corps.identifiant, corps.motDePasse, ip(req));

  if (!r.ok) {
    if (r.raison === "bloque") {
      return NextResponse.json(
        {
          error: `Trop de tentatives. Réessayez dans ${r.attenteMin} minute${(r.attenteMin ?? 1) > 1 ? "s" : ""}, ou demandez une réinitialisation à l'administrateur.`,
        },
        { status: 429, headers: { "Retry-After": String((r.attenteMin ?? 15) * 60) } },
      );
    }
    // Même message que le compte existe ou non.
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect." }, { status: 401 });
  }

  const res = NextResponse.json({ suite: cheminRetourSur(corps.suite), nom: r.utilisateur.nom });
  res.cookies.set(nomCookie(), r.jeton, {
    httpOnly: true,
    secure: cookieSecurise(),
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(DUREE_MAX_MS / 1000),
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET() {
  return NextResponse.json({ error: "Utiliser POST." }, { status: 405 });
}
