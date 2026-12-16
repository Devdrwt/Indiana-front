#!/usr/bin/env node
/**
 * Gestion des comptes nominatifs du dashboard.
 *
 *   node --experimental-strip-types scripts/utilisateurs.mjs lister
 *   node --experimental-strip-types scripts/utilisateurs.mjs ajouter <identifiant> "<Nom complet>"
 *   node --experimental-strip-types scripts/utilisateurs.mjs reinitialiser <identifiant>
 *   node --experimental-strip-types scripts/utilisateurs.mjs desactiver <identifiant>
 *   node --experimental-strip-types scripts/utilisateurs.mjs activer <identifiant>
 *   node --experimental-strip-types scripts/utilisateurs.mjs supprimer <identifiant>
 *
 * Le mot de passe est généré (20 caractères) et affiché UNE seule fois : à
 * transmettre à la personne par un canal séparé. Il n'est stocké que haché.
 * En production, lancer sous l'utilisateur de service (sudo -u indiana …).
 */
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Même dossier que l'application, quel que soit le répertoire courant.
const ici = path.dirname(fileURLToPath(import.meta.url));
process.env.AUTH_DIR ||= path.resolve(ici, "..", "..", ".auth");

const auth = await import("../src/lib/auth.ts");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
function motDePasse(n = 20) {
  const octets = crypto.randomBytes(n * 2);
  let s = "";
  for (const b of octets) {
    if (b < 256 - (256 % ALPHABET.length)) s += ALPHABET[b % ALPHABET.length]; // pas de biais modulo
    if (s.length === n) break;
  }
  return s;
}

function quitter(msg, code = 1) {
  console.error(msg);
  process.exit(code);
}

const [cmd, idBrut, ...reste] = process.argv.slice(2);
const id = auth.normaliserIdentifiant(idBrut ?? "");
const liste = auth.lireUtilisateurs();
const trouve = () => liste.find((u) => u.identifiant === id) ?? quitter(`Compte inconnu : ${id}`);

switch (cmd) {
  case "lister": {
    if (!liste.length) console.log("(aucun compte)");
    for (const u of liste) console.log(`${u.actif ? "actif   " : "INACTIF "} ${u.identifiant.padEnd(20)} ${u.nom}  (créé ${u.cree.slice(0, 10)})`);
    console.log(`\nDossier : ${auth.dossierAuth()}`);
    break;
  }
  case "ajouter": {
    const nom = reste.join(" ").trim();
    if (!auth.MOTIF_IDENTIFIANT.test(id)) quitter("Identifiant invalide : 2 à 40 caractères, a-z 0-9 . _ -, commence par une lettre ou un chiffre.");
    if (!nom) quitter('Nom complet requis : ajouter <identifiant> "<Nom complet>"');
    if (liste.some((u) => u.identifiant === id)) quitter(`Le compte ${id} existe déjà (utiliser reinitialiser).`);
    const mdp = motDePasse();
    liste.push({ identifiant: id, nom: nom.slice(0, 80), hash: await auth.hacherMotDePasse(mdp), actif: true, cree: new Date().toISOString() });
    auth.ecrireUtilisateurs(liste);
    auth.journaliser("compte_cree", { identifiant: id });
    console.log(`Compte créé : ${id}\nMot de passe (affiché une seule fois) : ${mdp}`);
    break;
  }
  case "reinitialiser": {
    const u = trouve();
    const mdp = motDePasse();
    u.hash = await auth.hacherMotDePasse(mdp);
    u.actif = true;
    auth.ecrireUtilisateurs(liste);
    const n = auth.fermerSessionsDe(id);
    auth.journaliser("compte_reinitialise", { identifiant: id });
    console.log(`Nouveau mot de passe pour ${id} (affiché une seule fois) : ${mdp}\nSessions fermées : ${n}`);
    break;
  }
  case "desactiver":
  case "activer": {
    const u = trouve();
    u.actif = cmd === "activer";
    auth.ecrireUtilisateurs(liste);
    const n = u.actif ? 0 : auth.fermerSessionsDe(id);
    auth.journaliser(`compte_${cmd === "activer" ? "active" : "desactive"}`, { identifiant: id });
    console.log(`${id} : ${u.actif ? "activé" : `désactivé, ${n} session(s) fermée(s)`}`);
    break;
  }
  case "supprimer": {
    trouve();
    auth.ecrireUtilisateurs(liste.filter((u) => u.identifiant !== id));
    const n = auth.fermerSessionsDe(id);
    auth.journaliser("compte_supprime", { identifiant: id });
    console.log(`${id} supprimé, ${n} session(s) fermée(s).`);
    break;
  }
  default:
    quitter("Commandes : lister | ajouter <id> \"<Nom>\" | reinitialiser <id> | desactiver <id> | activer <id> | supprimer <id>");
}
