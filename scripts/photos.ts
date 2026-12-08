// Photos et PDF de inbox/, pour /ajouter-cours (.claude/skills/ajouter-cours/SKILL.md).
//
//   npm run photos -- lister
//       Fichiers de inbox/ dans l'ordre des noms, avec la date de prise de vue quand la photo la donne.
//   npm run photos -- apercu
//       Copie JPEG de chaque image de inbox/, hors du dépôt, pour la regarder avant de décider
//       (une photo HEIC ne s'ouvre pas telle quelle). Ne touche ni à inbox/ ni au dépôt.
//   npm run photos -- ranger sources/<matiere>/<niveau>-<chapitre> inbox/a.jpg inbox/b.heic …
//       Dans l'ordre donné, à la suite des fichiers déjà rangés (p01.jpg, p02.jpg…). Une image est
//       redressée, réduite à 1600 px de large au plus et enregistrée en JPEG qualité 80, sans ses
//       métadonnées (dont la position GPS). Un HEIC devient un JPEG. Un PDF est copié tel quel.
//   npm run photos -- vider inbox/a.jpg inbox/b.heic …
//       Supprime ces fichiers de inbox/, une fois le chapitre vérifié et le commit fait.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import exif from 'exif-reader';
import decoderHeic from 'heic-decode';
import sharp from 'sharp';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LARGEUR_MAX = 1600;
export const QUALITE_JPEG = 80;

export type Genre = 'image' | 'heic' | 'pdf';
const GENRES: Record<string, Genre> = {
  '.jpg': 'image',
  '.jpeg': 'image',
  '.png': 'image',
  '.webp': 'image',
  '.heic': 'heic',
  '.heif': 'heic',
  '.pdf': 'pdf',
};
const FORMATS = 'JPEG, PNG, WebP, HEIC ou PDF';

export function genreDe(nom: string): Genre | null {
  return GENRES[path.extname(nom).toLowerCase()] ?? null;
}

/** Tri des noms comme on les lit : IMG_9.jpg avant IMG_10.jpg. */
export function trierNoms(noms: string[]): string[] {
  return [...noms].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' }));
}

/**
 * Dossier attendu dans sources/ : sources/<matiere>/<niveau>-<chapitre> (mêmes règles que contenu/),
 * ou sources/bac/francais pour le récapitulatif de français (« bac » n'est pas une matière).
 */
export function dossierSourcesValide(dossier: string): boolean {
  if (dossier === 'sources/bac/francais') return true;
  const m = /^sources\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(?:premiere|terminale)-[a-z0-9]+(?:-[a-z0-9]+)*$/.exec(dossier);
  return m !== null && m[1] !== 'bac';
}

/** Premier numéro libre (p01, p02…) après les fichiers déjà rangés. */
export function prochainNumero(fichiers: string[]): number {
  let max = 0;
  for (const f of fichiers) {
    const m = /^p(\d+)\.[a-z]+$/i.exec(f);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

export function nomRange(numero: number, genre: Genre): string {
  return `p${String(numero).padStart(2, '0')}.${genre === 'pdf' ? 'pdf' : 'jpg'}`;
}

export function taille(octets: number): string {
  if (octets < 1000) return `${octets} o`;
  if (octets < 1_000_000) return `${Math.round(octets / 1000)} ko`;
  return `${(octets / 1_000_000).toFixed(1).replace('.', ',')} Mo`;
}

/** Date de prise de vue écrite par l'appareil (son heure locale), ou null. */
export async function datePriseDeVue(fichier: string): Promise<string | null> {
  try {
    const brut = (await sharp(fichier).metadata()).exif;
    if (!brut) return null;
    const donnees = exif(brut);
    const date = donnees.Photo?.DateTimeOriginal ?? donnees.Photo?.DateTimeDigitized;
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    // exif-reader lit l'heure de l'appareil comme si elle était UTC : on la rend telle quelle.
    return date.toISOString().slice(0, 16).replace('T', ' à ');
  } catch {
    return null;
  }
}

async function dimensions(fichier: string): Promise<string | null> {
  try {
    const { width, height, autoOrient } = await sharp(fichier).metadata();
    const l = autoOrient?.width ?? width;
    const h = autoOrient?.height ?? height;
    return l && h ? `${l} × ${h}` : null;
  } catch {
    return null;
  }
}

/** Fichiers de inbox/ (sous-dossiers compris), chemins relatifs à la racine du dépôt, dans l'ordre des noms. */
export function fichiersInbox(dossierInbox: string): string[] {
  const resultat: string[] = [];
  const parcourir = (dossier: string) => {
    for (const nom of trierNoms(readdirSync(dossier))) {
      if (nom === '.gitkeep' || nom.startsWith('.')) continue;
      const chemin = path.join(dossier, nom);
      if (statSync(chemin).isDirectory()) parcourir(chemin);
      else resultat.push(chemin);
    }
  };
  if (existsSync(dossierInbox)) parcourir(dossierInbox);
  return resultat;
}

async function depuisHeic(fichier: string) {
  // Le décodeur applique la rotation enregistrée dans le fichier.
  const { width, height, data } = await decoderHeic({ buffer: readFileSync(fichier) });
  return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width, height, channels: 4 } });
}

/** Image redressée, 1600 px de large au plus, sur fond blanc, en JPEG ; sans withMetadata(), aucune métadonnée (ni date ni position GPS). */
async function versJpeg(source: string, genre: 'image' | 'heic', cible: string, qualite = QUALITE_JPEG) {
  const image = genre === 'heic' ? await depuisHeic(source) : sharp(source).rotate();
  return image
    .resize({ width: LARGEUR_MAX, withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: qualite, mozjpeg: true })
    .toFile(cible);
}

export const DOSSIER_APERCU = path.join(tmpdir(), 'revisions-apercu');

/** Copies JPEG des images, numérotées dans l'ordre donné, dans un dossier hors du dépôt (vidé de ses anciennes copies). */
export async function apercu(fichiers: string[], dossier = DOSSIER_APERCU): Promise<{ source: string; copie: string }[]> {
  mkdirSync(dossier, { recursive: true });
  for (const f of readdirSync(dossier)) if (f.endsWith('.jpg')) rmSync(path.join(dossier, f));
  const copies: { source: string; copie: string }[] = [];
  for (const [i, source] of fichiers.entries()) {
    const genre = genreDe(source);
    if (genre !== 'image' && genre !== 'heic') continue;
    const copie = path.join(dossier, `${String(i + 1).padStart(2, '0')}-${path.parse(source).name}.jpg`);
    await versJpeg(source, genre, copie, 85);
    copies.push({ source, copie });
  }
  return copies;
}

export interface FichierRange {
  source: string;
  cible: string;
  avant: number;
  apres: number;
  largeur?: number;
  hauteur?: number;
}

/** Compresse et range les fichiers dans l'ordre donné ; s'arrête au premier format inconnu, avant d'écrire. */
export async function ranger(dossierCible: string, fichiers: string[]): Promise<FichierRange[]> {
  const inconnu = fichiers.find((f) => !genreDe(f));
  if (inconnu) throw new Error(`format non pris en charge : ${inconnu} (${FORMATS})`);
  const absent = fichiers.find((f) => !existsSync(f));
  if (absent) throw new Error(`fichier introuvable : ${absent}`);
  mkdirSync(dossierCible, { recursive: true });
  let numero = prochainNumero(readdirSync(dossierCible));
  const ranges: FichierRange[] = [];
  for (const source of fichiers) {
    const genre = genreDe(source)!;
    const cible = path.join(dossierCible, nomRange(numero++, genre));
    if (existsSync(cible)) throw new Error(`existe déjà : ${cible}`);
    const avant = statSync(source).size;
    if (genre === 'pdf') {
      copyFileSync(source, cible);
      ranges.push({ source, cible, avant, apres: avant });
      continue;
    }
    const info = await versJpeg(source, genre, cible);
    ranges.push({ source, cible, avant, apres: info.size, largeur: info.width, hauteur: info.height });
  }
  return ranges;
}

/** Supprime des fichiers de inbox/ (jamais ailleurs), puis les sous-dossiers devenus vides. */
export function vider(dossierInbox: string, fichiers: string[]): string[] {
  const inbox = path.resolve(dossierInbox);
  const supprimes: string[] = [];
  for (const f of fichiers) {
    const absolu = path.resolve(f);
    if (!absolu.startsWith(inbox + path.sep)) throw new Error(`hors de inbox/, non supprimé : ${f}`);
    if (path.basename(absolu) === '.gitkeep' || !existsSync(absolu)) continue;
    rmSync(absolu);
    supprimes.push(f);
    for (let d = path.dirname(absolu); d !== inbox && readdirSync(d).length === 0; d = path.dirname(d)) rmdirSync(d);
  }
  return supprimes;
}

const posix = (chemin: string) => path.relative(racine, path.resolve(chemin)).split(path.sep).join('/');

async function principal([commande, ...args]: string[]): Promise<number> {
  const inbox = path.join(racine, 'inbox');
  if (commande === 'lister') {
    const fichiers = fichiersInbox(inbox);
    if (fichiers.length === 0) {
      console.log('inbox/ est vide.');
      return 0;
    }
    console.log(`inbox/ : ${fichiers.length} fichier${fichiers.length > 1 ? 's' : ''}, dans l'ordre des noms`);
    for (const [i, f] of fichiers.entries()) {
      const genre = genreDe(f);
      const infos: string[] = [posix(f)];
      if (!genre) infos.push(`format non pris en charge (${FORMATS})`);
      else {
        infos.push(genre === 'pdf' ? 'PDF' : genre === 'heic' ? 'photo HEIC' : 'image');
        if (genre !== 'pdf') {
          const d = await dimensions(f);
          if (d) infos.push(d);
        }
        infos.push(taille(statSync(f).size));
        const date = genre === 'pdf' ? null : await datePriseDeVue(f);
        if (date) infos.push(`prise le ${date}`);
      }
      console.log(`  ${i + 1}. ${infos.join('   ')}`);
    }
    return 0;
  }
  if (commande === 'apercu') {
    const fichiers = fichiersInbox(inbox);
    const copies = await apercu(fichiers);
    for (const c of copies) console.log(`${posix(c.source)} → ${c.copie}`);
    for (const f of fichiers.filter((f) => genreDe(f) === 'pdf')) console.log(`${posix(f)} : PDF, à lire directement`);
    if (fichiers.length === 0) console.log('inbox/ est vide.');
    return 0;
  }
  if (commande === 'ranger') {
    const [cible, ...fichiers] = args;
    if (!cible || fichiers.length === 0) return usage();
    const dossier = posix(cible);
    if (!dossierSourcesValide(dossier)) {
      console.error(
        `Dossier invalide : ${dossier} (attendu : sources/<matiere>/<niveau>-<chapitre>, en minuscules et tirets, ou sources/bac/francais)`,
      );
      return 1;
    }
    const ranges = await ranger(path.join(racine, dossier), fichiers);
    for (const r of ranges) {
      const dim = r.largeur ? `, ${r.largeur} × ${r.hauteur}` : '';
      console.log(`${posix(r.source)} → ${posix(r.cible)} (${taille(r.avant)} → ${taille(r.apres)}${dim})`);
    }
    console.log(`\nÀ ajouter à « sources » dans ${dossier === 'sources/bac/francais' ? 'contenu/bac/francais.json' : 'meta.json'} :`);
    for (const r of ranges) console.log(`  "${posix(r.cible)}",`);
    return 0;
  }
  if (commande === 'vider') {
    if (args.length === 0) return usage();
    const supprimes = vider(inbox, args);
    console.log(supprimes.length ? `Supprimés de inbox/ : ${supprimes.map(posix).join(', ')}` : 'Rien à supprimer.');
    return 0;
  }
  return usage();
}

function usage(): number {
  console.error(
    [
      'Usage :',
      '  npm run photos -- lister',
      '  npm run photos -- apercu',
      '  npm run photos -- ranger sources/<matiere>/<niveau>-<chapitre> inbox/a.jpg inbox/b.heic …',
      '  npm run photos -- ranger sources/bac/francais inbox/recapitulatif.jpg   (récapitulatif de français)',
      '  npm run photos -- vider inbox/a.jpg inbox/b.heic …',
    ].join('\n'),
  );
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e: unknown) => {
      console.error(e instanceof Error ? e.message : String(e));
      process.exit(1);
    },
  );
}
