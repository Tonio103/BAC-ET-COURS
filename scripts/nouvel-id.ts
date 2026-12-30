// npm run id -- 12 : affiche 12 identifiants neufs pour des flashcards, des questions de quiz ou de mini-contrôle.
// Six caractères (minuscules et chiffres), tirés au hasard, absents de tout le dépôt.
// Les identifiants s'écrivent toujours avec ce script, jamais à la main.
import { randomInt } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Identifiants déjà présents dans contenu/ (lus même si un JSON est mal formé). */
export function identifiantsExistants(dossierContenu: string): Set<string> {
  const vus = new Set<string>();
  const parcourir = (dossier: string) => {
    if (!existsSync(dossier)) return;
    for (const e of readdirSync(dossier, { withFileTypes: true })) {
      const chemin = path.join(dossier, e.name);
      if (e.isDirectory()) parcourir(chemin);
      else if (['flashcards.json', 'quiz.json', 'controle.json'].includes(e.name)) {
        for (const m of readFileSync(chemin, 'utf8').matchAll(/"id"\s*:\s*"([^"]*)"/g)) vus.add(m[1]);
      }
    }
  };
  parcourir(dossierContenu);
  return vus;
}

export function nouveauxIdentifiants(nombre: number, existants: Set<string>): string[] {
  const resultat: string[] = [];
  while (resultat.length < nombre) {
    let id = '';
    for (let i = 0; i < 6; i++) id += ALPHABET[randomInt(ALPHABET.length)];
    // Au moins une lettre, pour qu'un identifiant ne ressemble jamais à un nombre.
    if (!/[a-z]/.test(id) || existants.has(id)) continue;
    existants.add(id);
    resultat.push(id);
  }
  return resultat;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const nombre = Number(process.argv[2] ?? 1);
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 1000) {
    console.error('Usage : npm run id -- <nombre entre 1 et 1000>');
    process.exit(1);
  }
  console.log(nouveauxIdentifiants(nombre, identifiantsExistants(path.join(racine, 'contenu'))).join('\n'));
}
