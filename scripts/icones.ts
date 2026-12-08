// Icônes PNG de l'appli installée (PWA), tirées du dessin de app/public/icone.svg.
// À relancer seulement si le dessin change : npx tsx scripts/icones.ts
//   icone-192.png, icone-512.png : coins arrondis, fond transparent (usage « any ») ;
//   icone-masquable-512.png : fond plein et dessin réduit, pour les formes imposées par Android ;
//   apple-touch-icon.png (180 px) : fond plein, iOS arrondit lui-même les coins.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dossier = path.join(racine, 'app/public');
const BLEU = '#2D5BD0';

// Fiche et lignes de texte, dans une grille de 64 × 64 centrée en (32, 32).
const dessin = `<rect x="16" y="14" width="32" height="38" rx="5" fill="#fff" opacity=".35" transform="rotate(-8 32 33)"/><rect x="16" y="12" width="32" height="40" rx="5" fill="#fff"/><path d="M23 25h18M23 32h18M23 39h11" stroke="${BLEU}" stroke-width="4" stroke-linecap="round"/>`;

const arrondie = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${BLEU}"/>${dessin}</svg>`;
// Zone sûre des icônes masquables : un disque de 80 % de la largeur. Le dessin est réduit à 80 %.
const pleine = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${BLEU}"/><g transform="translate(32 32) scale(0.8) translate(-32 -32)">${dessin}</g></svg>`;

const icones = [
  { fichier: 'icone-192.png', svg: arrondie, taille: 192 },
  { fichier: 'icone-512.png', svg: arrondie, taille: 512 },
  { fichier: 'icone-masquable-512.png', svg: pleine, taille: 512 },
  { fichier: 'apple-touch-icon.png', svg: pleine, taille: 180 },
];

for (const { fichier, svg, taille } of icones) {
  const png = await sharp(Buffer.from(svg), { density: (72 * taille) / 64 })
    .resize(taille, taille)
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(path.join(dossier, fichier), png);
  console.log(`${fichier} : ${taille} px, ${png.length} octets`);
}
