// Carte de l'Afrique en points, calculée une fois au chargement du module
// (composant serveur : aucun JavaScript envoyé au navigateur).
// Contour volontairement simplifié : c'est une illustration, pas une carte.

type Point = [number, number]; // [longitude, latitude]

const CONTINENT: Point[] = [
  [-5.8, 35.8], [-2, 35.1], [3, 36.8], [10.2, 37.2], [11.1, 35.2], [10.1, 33.8], [15.2, 32.3],
  [19.9, 30.9], [25, 31.6], [29.9, 31.3], [32.3, 31.3], [32.5, 29.9], [35, 24], [37.2, 21],
  [38.6, 18], [39.7, 15.6], [43.3, 12.5], [44, 10.4], [51.2, 11.8], [49.5, 6], [46, 2], [42, -1],
  [39.3, -4.6], [39.2, -7], [40.5, -10.5], [40.6, -15], [36.8, -18], [35.3, -22], [32.9, -25.9],
  [32.4, -28.5], [30, -31.3], [27.9, -33], [25.6, -33.9], [22.5, -34], [20, -34.8], [18.4, -34.2],
  [18.1, -32], [16.5, -28.6], [15.2, -26.6], [14.5, -22.9], [13, -20], [11.8, -17.2], [12.3, -13.5],
  [13.6, -11], [13.2, -8.8], [12.2, -6], [9.3, -1], [9.8, 2.5], [9.7, 4], [8.5, 4.5], [6.5, 4.3],
  [5, 5.8], [3.4, 6.4], [1.2, 6.1], [-1.9, 4.8], [-4, 5.2], [-7.5, 4.4], [-11.5, 6.9], [-13.3, 8.5],
  [-15.3, 11], [-16.7, 12.5], [-17.5, 14.7], [-16.5, 16.2], [-16.1, 18.5], [-17, 21], [-14.8, 24],
  [-13, 27.7], [-9.6, 30.4], [-8.5, 33.2], [-6.8, 34],
];

const MADAGASCAR: Point[] = [
  [49.3, -12], [50.5, -15.5], [49.5, -17.5], [48, -22], [47, -25], [45.2, -25.5], [44, -23.5],
  [43.7, -21], [44.4, -17], [46.4, -15.8], [48, -13.5],
];

const LON_MIN = -20, LON_MAX = 54, LAT_MIN = -37, LAT_MAX = 39;
const ECHELLE = 8; // px par degré
const PAS = 1.6; // espacement des points, en degrés

export const LARGEUR = (LON_MAX - LON_MIN) * ECHELLE;
export const HAUTEUR = (LAT_MAX - LAT_MIN) * ECHELLE;

function projeter([lon, lat]: Point): [number, number] {
  return [(lon - LON_MIN) * ECHELLE, (LAT_MAX - lat) * ECHELLE];
}

function dedans([x, y]: Point, poly: Point[]): boolean {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

const POINTS: [number, number][] = [];
for (let lat = LAT_MAX; lat >= LAT_MIN; lat -= PAS) {
  for (let lon = LON_MIN; lon <= LON_MAX; lon += PAS) {
    if (dedans([lon, lat], CONTINENT) || dedans([lon, lat], MADAGASCAR)) POINTS.push(projeter([lon, lat]));
  }
}

const KIGALI = projeter([30.06, -1.95]);
const PORTO_NOVO = projeter([2.62, 6.5]);

export default function CarteAfrique({ className = "" }: { className?: string }) {
  const [kx, ky] = KIGALI;
  const [px, py] = PORTO_NOVO;
  // Arc entre le siège et la source active : point de contrôle au-dessus du segment.
  const arc = `M${px},${py} Q${(px + kx) / 2},${Math.min(py, ky) - 110} ${kx},${ky}`;

  return (
    <svg
      viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
      className={`carte-afrique ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="rgba(254, 251, 243, 0.22)">
        {POINTS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="3.2" />
        ))}
      </g>
      <path d={arc} className="carte-arc" fill="none" stroke="#22b8cf" strokeWidth="2.5" strokeDasharray="6 7" />
      <g className="carte-repere">
        <circle cx={kx} cy={ky} r="22" fill="rgba(240, 169, 75, 0.18)" className="carte-pulse" />
        <circle cx={kx} cy={ky} r="9" fill="#f0a94b" stroke="#061229" strokeWidth="3" />
      </g>
      <g className="carte-repere">
        <circle cx={px} cy={py} r="9" fill="#22b8cf" stroke="#061229" strokeWidth="3" />
      </g>
    </svg>
  );
}
