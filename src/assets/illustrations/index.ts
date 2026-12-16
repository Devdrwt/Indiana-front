// Photos de la vitrine et de la connexion (Pexels, licence libre, hébergées ici).
// Sources et licence : voir CREDITS.md dans ce dossier.
// Import statique : Next.js fournit dimensions et aperçu flouté, sans saut de mise en page.
import hero from "./hero.jpg";
import agents from "./agents.jpg";
import equipe from "./equipe.jpg";
import final from "./final.jpg";
import connexion from "./connexion.jpg";

export const PHOTOS = {
  hero: { src: hero, alt: "Une professionnelle souriante, son ordinateur portable en main.", position: "50% 30%" },
  agents: { src: agents, alt: "Un consultant en blazer bleu, assis sur un bureau, sourit.", position: "50% 25%" },
  equipe: { src: equipe, alt: "Deux collègues relisent ensemble un document sur un ordinateur portable.", position: "45% 40%" },
  // Décoratives : alt vide côté composant.
  final: { src: final, position: "50% 35%" },
  connexion: { src: connexion, position: "50% 50%" },
};
