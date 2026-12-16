/**
 * Motif de marque : l'orchestrateur au centre, relié à ses agents.
 * Les liens se tracent un à un au chargement, puis tout reste immobile.
 * Décoratif (aria-hidden) : le même contenu est donné en texte dans la page.
 */
const NOEUDS = [
  { label: "Stratège", couleur: "#f0a94b" },
  { label: "Créateur", couleur: "#22b8cf" },
  { label: "Designer", couleur: "#f472b6" },
  { label: "Analyste", couleur: "#4ade80" },
  { label: "Présentateur", couleur: "#a78bfa" },
  { label: "Appels d'offres", couleur: "#f0a94b" },
  { label: "Radar", couleur: "#22b8cf" },
  { label: "Cahier des charges", couleur: "#93a3c4" },
];

const C = 210; // centre
const R = 150; // rayon de l'anneau

export default function Constellation({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-90 0 600 420" className={`constellation ${className}`} aria-hidden="true" focusable="false">
      <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 6" />
      <circle cx={C} cy={C} r={R / 2} fill="none" stroke="rgba(255,255,255,0.06)" />

      {NOEUDS.map((n, i) => {
        const a = (i / NOEUDS.length) * Math.PI * 2 - Math.PI / 2;
        const x = C + R * Math.cos(a);
        const y = C + R * Math.sin(a);
        const droite = Math.cos(a) > 0.2;
        const gauche = Math.cos(a) < -0.2;
        const tx = x + (droite ? 16 : gauche ? -16 : 0);
        const ty = y + (Math.sin(a) < -0.9 ? -18 : Math.sin(a) > 0.9 ? 28 : 5);
        return (
          <g key={n.label} style={{ "--i": i } as React.CSSProperties}>
            <line
              x1={C}
              y1={C}
              x2={x}
              y2={y}
              stroke={n.couleur}
              strokeOpacity="0.55"
              strokeWidth="1.5"
              pathLength={1}
              className="constellation-lien"
            />
            <g className="constellation-noeud" style={{ transformOrigin: `${x}px ${y}px` }}>
              <circle cx={x} cy={y} r="9" fill="#0A1F44" stroke={n.couleur} strokeWidth="2" />
              <circle cx={x} cy={y} r="3.5" fill={n.couleur} />
              <text
                x={tx}
                y={ty}
                textAnchor={droite ? "start" : gauche ? "end" : "middle"}
                fill="#cfd8ea"
                fontSize="14"
                fontWeight="600"
              >
                {n.label}
              </text>
            </g>
          </g>
        );
      })}

      <g className="constellation-centre" style={{ transformOrigin: `${C}px ${C}px` }}>
        <circle cx={C} cy={C} r="34" fill="#12305f" stroke="#f0a94b" strokeWidth="2" />
        <path
          d={`M${C - 11} ${C - 9}h22M${C - 11} ${C}h22M${C - 11} ${C + 9}h14`}
          stroke="#FEFBF3"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
