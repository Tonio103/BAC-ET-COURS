// npm run verifier : contrôle tout le dossier contenu/ (cahier des charges, section 12).
// JSON validés avec Zod, fichiers manquants, identifiants uniques, ancres de « section »,
// schémas Mermaid lisibles, passages [illisible] / [incertain] comptés en avertissement.
// Sort avec le code 1 s'il y a au moins une erreur : « npm run build » s'arrête alors.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITES, lireContenu, tailleDossier, type MessageFichier } from './contenu/lire';
import { conseilLargeur, verifierMermaid } from './contenu/mermaid';
import { pluriel } from '../app/src/partage/texte';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const couleur = process.stdout.isTTY && !process.env.NO_COLOR;
const teinter = (code: number, texte: string) => (couleur ? `\x1b[${code}m${texte}\x1b[0m` : texte);
const rouge = (t: string) => teinter(31, t);
const orange = (t: string) => teinter(33, t);
const vert = (t: string) => teinter(32, t);
const gras = (t: string) => teinter(1, t);

const { index, messages, schemas } = lireContenu(racine);

for (const s of schemas) {
  const r = await verifierMermaid(s.code);
  const ou = { fichier: s.fichier, ...(s.ligne ? { ligne: s.ligne } : {}) };
  if (!r.ok) {
    messages.push({ ...ou, niveau: 'erreur', message: `schéma « ${s.titre} » illisible par Mermaid : ${r.erreur}` });
  } else {
    if (r.elements !== null && r.elements > LIMITES.elementsParSchema) {
      messages.push({
        ...ou,
        niveau: 'avertissement',
        message: `schéma « ${s.titre} » : ${r.elements} éléments, ${LIMITES.elementsParSchema} au maximum pour rester lisible sur téléphone`,
      });
    }
    const conseil = conseilLargeur(s.code, r.elements);
    if (conseil) messages.push({ ...ou, niveau: 'avertissement', message: `schéma « ${s.titre} » : ${conseil}` });
  }
}

const { stats } = index;
console.log(gras('Vérification du contenu'));
console.log(
  `  ${pluriel(stats.matieres, 'matière')}, ${pluriel(stats.chapitres, 'chapitre')}, ` +
    `${pluriel(stats.cartes, 'carte')}, ${pluriel(stats.questions, 'question')}, ` +
    `${pluriel(schemas.length, 'schéma')} Mermaid`,
);
const photos = tailleDossier(path.join(racine, 'sources'));
if (photos > 0) console.log(`  Photos d’origine : ${(photos / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`);

const parFichier = new Map<string, MessageFichier[]>();
for (const m of messages) parFichier.set(m.fichier, [...(parFichier.get(m.fichier) ?? []), m]);
for (const [fichier, liste] of [...parFichier].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`\n${gras(fichier)}`);
  liste.sort((a, b) => (a.ligne ?? 0) - (b.ligne ?? 0));
  for (const m of liste) {
    const etiquette = m.niveau === 'erreur' ? rouge('erreur') : orange('avertissement');
    console.log(`  ${etiquette}${m.ligne ? `, ligne ${m.ligne}` : ''} : ${m.message}`);
  }
}

const erreurs = messages.filter((m) => m.niveau === 'erreur').length;
const avertissements = messages.length - erreurs;
const passages = index.aVerifier.length;
console.log('');
if (erreurs > 0) {
  console.log(rouge(gras(`${pluriel(erreurs, 'erreur')} : le contenu ne peut pas être mis en ligne.`)));
} else {
  console.log(vert(gras('Aucune erreur.')));
}
if (avertissements > 0) {
  console.log(
    `${pluriel(avertissements, 'avertissement')}` +
      (passages > 0 ? `, dont ${pluriel(passages, 'passage')} à vérifier ([illisible] ou [incertain]).` : '.'),
  );
}
process.exitCode = erreurs > 0 ? 1 : 0;
