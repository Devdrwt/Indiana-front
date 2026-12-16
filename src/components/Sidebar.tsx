"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AGENTS, type AgentGroup } from "@/lib/constants";
import { relancerVisite } from "@/components/VisiteGuidee";

const GROUPS: AgentGroup[] = ["Métier", "Support", "Drwintech"];

export default function Sidebar({ nom }: { nom: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sortie, setSortie] = useState(false);
  // Menu mobile : ouvert pour une page donnée, il se referme seul à la navigation.
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const ouvert = ouvertSur === pathname;

  async function deconnecter() {
    setSortie(true);
    try {
      await fetch("/api/auth/deconnexion", { method: "POST" });
    } finally {
      // Que la requête aboutisse ou non, on quitte l'espace connecté.
      router.replace("/connexion");
      router.refresh();
    }
  }

  return (
    <aside
      aria-label="Navigation principale"
      className="w-full md:w-64 shrink-0 md:sticky md:top-0 md:h-screen p-4 md:p-5 flex flex-col gap-6 border-b md:border-b-0 md:border-r border-white/10 md:overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-3">
      <Link href="/tableau-de-bord" className="block group">
        <div className="flex items-center gap-2">
          <span className="dot" style={{ color: "#D97706", background: "#D97706" }} />
          <span style={{ letterSpacing: 3, fontWeight: 900, fontSize: 20, color: "var(--ivoire)" }}>DRWINTECH</span>
        </div>
        <div style={{ color: "var(--muted)", fontSize: 12, letterSpacing: 1.5 }} className="mt-1 uppercase">
          Plateforme multi-agent
        </div>
      </Link>
      <button
        type="button"
        className="md:hidden btn-pied border border-white/30"
        aria-expanded={ouvert}
        aria-controls="menu-principal"
        onClick={() => setOuvertSur(ouvert ? null : pathname)}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {ouvert ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
        </svg>
        {ouvert ? "Fermer" : "Menu"}
      </button>
      </div>

      <div id="menu-principal" className={`${ouvert ? "flex" : "hidden"} md:flex flex-col gap-6 flex-1`}>

      <Link
        href="/nouveau"
        data-guide="nouvelle-production"
        className="flex items-center justify-center gap-2 min-h-11 px-3 rounded-lg font-semibold text-[15px] transition-transform hover:-translate-y-0.5"
        style={{ background: "var(--or-soft)", color: "var(--navy-900)" }}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M8 3v10M3 8h10" />
        </svg>
        Nouvelle production
      </Link>

      <nav data-guide="navigation" className="flex flex-col gap-1 text-[15px]">
        <NavItem href="/tableau-de-bord" label="Vue d'ensemble" active={pathname === "/tableau-de-bord"} />
        <NavItem href="/radar" label="Radar appels d'offres" color="#f0a94b" active={pathname === "/radar"} />

        {GROUPS.map((group) => (
          <div key={group} className="mt-4">
            <div className="mb-1 px-3 text-xs uppercase tracking-[0.12em]" style={{ color: "var(--or-soft)" }}>
              {group}
            </div>
            {AGENTS.filter((a) => a.group === group).map((a) => (
              <NavItem
                key={a.key}
                href={`/agents/${a.key}`}
                label={a.label}
                color={a.color}
                active={pathname === `/agents/${a.key}`}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-auto pt-4 border-t border-white/10 flex flex-col gap-2" data-guide="compte">
        <p className="text-sm px-1" style={{ color: "var(--muted)" }}>
          Connecté : <span style={{ color: "var(--ink)" }}>{nom}</span>
        </p>
        <button type="button" onClick={() => relancerVisite()} className="btn-pied">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="10" cy="10" r="7.5" />
            <path d="M7.8 7.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 2-2.2 3.2" />
            <path d="M10 14.4v.1" />
          </svg>
          Guide de cette page
        </button>
        <button type="button" onClick={deconnecter} disabled={sortie} className="btn-pied">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3.5H4.5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1H8" />
            <path d="M12.5 6.5 16 10l-3.5 3.5M16 10H8" />
          </svg>
          {sortie ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>
      </div>
    </aside>
  );
}

function NavItem({ href, label, color, active }: { href: string; label: string; color?: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 min-h-11 px-3 rounded-lg transition-colors ${
        active ? "bg-white/10 text-white" : "hover:bg-white/[0.06]"
      }`}
      style={active ? { boxShadow: "inset 2px 0 0 var(--or-soft)" } : undefined}
    >
      {color ? (
        <span
          className="dot transition-transform group-hover:scale-125"
          style={{ color, background: color, opacity: active ? 1 : 0.7 }}
        />
      ) : (
        <span className="w-[9px]" />
      )}
      <span style={{ color: active ? "#fff" : "var(--ink)" }}>{label}</span>
    </Link>
  );
}
