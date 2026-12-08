import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import {
  apercu,
  dossierSourcesValide,
  fichiersInbox,
  genreDe,
  nomRange,
  prochainNumero,
  ranger,
  taille,
  trierNoms,
  vider,
} from '../scripts/photos';

const temporaire = mkdtempSync(path.join(tmpdir(), 'revisions-photos-'));
afterAll(() => rmSync(temporaire, { recursive: true, force: true }));

describe('outils de scripts/photos.ts', () => {
  it('reconnaît les formats', () => {
    expect(genreDe('IMG_1.JPG')).toBe('image');
    expect(genreDe('a.heic')).toBe('heic');
    expect(genreDe('poly.pdf')).toBe('pdf');
    expect(genreDe('notes.txt')).toBeNull();
  });

  it('trie les noms comme on les lit', () => {
    expect(trierNoms(['IMG_10.jpg', 'IMG_9.jpg', 'img_2.jpg'])).toEqual(['img_2.jpg', 'IMG_9.jpg', 'IMG_10.jpg']);
  });

  it('vérifie le dossier de sources/', () => {
    expect(dossierSourcesValide('sources/histoire-geo/premiere-revolution-francaise')).toBe(true);
    expect(dossierSourcesValide('sources/maths/seconde-suites')).toBe(false);
    expect(dossierSourcesValide('sources/Maths/premiere-suites')).toBe(false);
    expect(dossierSourcesValide('contenu/maths/premiere-suites')).toBe(false);
    // Récapitulatif de français ; « bac » n'est pas une matière.
    expect(dossierSourcesValide('sources/bac/francais')).toBe(true);
    expect(dossierSourcesValide('sources/bac/maths')).toBe(false);
    expect(dossierSourcesValide('sources/bac/premiere-recapitulatif')).toBe(false);
  });

  it('numérote à la suite des fichiers déjà rangés', () => {
    expect(prochainNumero([])).toBe(1);
    expect(prochainNumero(['p01.jpg', 'p02.pdf', 'autre.jpg'])).toBe(3);
    expect(nomRange(3, 'heic')).toBe('p03.jpg');
    expect(nomRange(12, 'pdf')).toBe('p12.pdf');
  });

  it('écrit les tailles en français', () => {
    expect(taille(950)).toBe('950 o');
    expect(taille(312_400)).toBe('312 ko');
    expect(taille(2_840_000)).toBe('2,8 Mo');
  });
});

describe('ranger et vider', () => {
  const inbox = path.join(temporaire, 'inbox');
  const cible = path.join(temporaire, 'sources', 'maths', 'premiere-suites');
  mkdirSync(path.join(inbox, 'sous-dossier'), { recursive: true });

  it('redresse, réduit et retire les métadonnées (dont la position GPS)', async () => {
    // Photo enregistrée en paysage, à tourner d'un quart de tour (orientation 6), avec une position GPS.
    const photo = path.join(inbox, 'IMG_10.jpg');
    await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#c8d2e6' } })
      .jpeg()
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '48/1 51/1 24/1' } })
      .withMetadata({ orientation: 6 })
      .toFile(photo);
    const pdf = path.join(inbox, 'sous-dossier', 'poly.pdf');
    writeFileSync(pdf, '%PDF-1.4\n%%EOF\n');

    const ranges = await ranger(cible, [photo, pdf]);
    expect(ranges.map((r) => path.basename(r.cible))).toEqual(['p01.jpg', 'p02.pdf']);
    const meta = await sharp(path.join(cible, 'p01.jpg')).metadata();
    expect([meta.width, meta.height]).toEqual([1600, 2133]);
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();

    // À la suite des fichiers déjà là.
    const encore = await ranger(cible, [photo]);
    expect(path.basename(encore[0].cible)).toBe('p03.jpg');
  });

  it('fait des copies JPEG pour regarder les photos, hors de inbox/', async () => {
    const dossier = path.join(temporaire, 'apercu');
    const copies = await apercu([path.join(inbox, 'IMG_10.jpg'), path.join(inbox, 'sous-dossier', 'poly.pdf')], dossier);
    expect(copies.map((c) => path.basename(c.copie))).toEqual(['01-IMG_10.jpg']);
    expect(existsSync(path.join(inbox, 'IMG_10.jpg'))).toBe(true);
  });

  it('refuse un format inconnu avant d’écrire quoi que ce soit', async () => {
    const texte = path.join(inbox, 'notes.txt');
    writeFileSync(texte, 'texte');
    const avant = readdirSync(cible).length;
    await expect(ranger(cible, [path.join(inbox, 'IMG_10.jpg'), texte])).rejects.toThrow('format non pris en charge');
    expect(readdirSync(cible)).toHaveLength(avant);
  });

  it('liste inbox/ avec ses sous-dossiers, et ne supprime rien en dehors', () => {
    writeFileSync(path.join(inbox, '.gitkeep'), '');
    expect(fichiersInbox(inbox).map((f) => path.relative(inbox, f))).toEqual([
      'IMG_10.jpg',
      'notes.txt',
      path.join('sous-dossier', 'poly.pdf'),
    ]);

    const ailleurs = path.join(temporaire, 'a-garder.txt');
    writeFileSync(ailleurs, 'à garder');
    expect(() => vider(inbox, [ailleurs])).toThrow('hors de inbox/');
    expect(() => vider(inbox, [path.join(inbox, '..', 'a-garder.txt')])).toThrow('hors de inbox/');
    expect(existsSync(ailleurs)).toBe(true);

    const supprimes = vider(inbox, [path.join(inbox, 'sous-dossier', 'poly.pdf'), path.join(inbox, '.gitkeep')]);
    expect(supprimes).toHaveLength(1);
    expect(existsSync(path.join(inbox, 'sous-dossier'))).toBe(false);
    expect(existsSync(path.join(inbox, '.gitkeep'))).toBe(true);
  });
});
