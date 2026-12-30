import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { lireContenu, type MessageFichier } from '../scripts/contenu/lire';
import { migrer, progressionVide } from '../app/src/etat/progression';
import { BAC_FRANCAIS, CHAPITRE_FRANCAIS, CHAPITRE_MATHS, fichiersExempleBac } from './outils/exemple-bac';

const depots: string[] = [];
afterEach(() => {
  for (const d of depots.splice(0)) rmSync(d, { recursive: true, force: true });
});

function depot(fichiers: Record<string, string | object | null>): string {
  const racine = mkdtempSync(path.join(tmpdir(), 'revisions-bac-'));
  depots.push(racine);
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    if (contenu === null) continue;
    const complet = path.join(racine, chemin);
    mkdirSync(path.dirname(complet), { recursive: true });
    writeFileSync(complet, typeof contenu === 'string' ? contenu : JSON.stringify(contenu, null, 2));
  }
  return racine;
}

/** Le dépôt d'exemple, avec des fichiers remplacés (null : fichier retiré). */
const exemple = (changements: Record<string, string | object | null> = {}) => lireContenu(depot({ ...fichiersExempleBac(), ...changements }));
const erreurs = (messages: MessageFichier[]) => messages.filter((m) => m.niveau === 'erreur');
const contient = (messages: MessageFichier[], texte: string) => messages.some((m) => m.message.includes(texte));
const francaisAvec = (changement: Partial<typeof BAC_FRANCAIS>) => ({ 'contenu/bac/francais.json': { ...BAC_FRANCAIS, ...changement } });

describe('espace Bac : lecture de contenu/bac/', () => {
  it('lit un dépôt d’exemple valide sans erreur', () => {
    const r = exemple();
    expect(erreurs(r.messages)).toEqual([]);
    expect(r.index.bac).toEqual({
      francais: { matiere: 'francais', textes: ['txt001', 'txt002', 'txt003'], oeuvres: 3, methodes: 2 },
      maths: { matiere: 'maths', chapitres: [CHAPITRE_MATHS], formules: 2, methodes: 1 },
    });
    // « bac » n'est pas une matière, et ses photos ne sont pas des photos de chapitre.
    expect(contient(r.messages, 'dossier de matière inconnu')).toBe(false);
    expect(contient(r.messages, 'photos sans chapitre')).toBe(false);
  });

  it('range les textes par numéro et retrouve la partie du cours', () => {
    const { francais } = exemple().bac;
    expect(francais?.textes.map((t) => t.numero)).toEqual([1, 2, 3]);
    const [premier, , troisieme] = francais!.textes;
    expect(premier).toMatchObject({
      id: 'txt001',
      titreTexte: 'Premier extrait d’exemple',
      chapitre: CHAPITRE_FRANCAIS,
      section: 'texte-1-premier-extrait-d-exemple',
      titreSection: "II. Texte 1 : premier extrait d'exemple",
      objetEtude: 'Objet d’étude d’exemple',
    });
    expect(premier.oeuvre).toBe('<em>Œuvre d’exemple</em>');
    expect(troisieme).toMatchObject({ chapitre: null, section: null, titreSection: null, oeuvre: null });
    expect(francais!.photos).toEqual([{ src: '/sources/bac/francais/p01.jpg', nom: 'p01.jpg', type: 'image' }]);
  });

  it('prend le résumé d’une œuvre dans la fiche, en signalant le bloc hors cours', () => {
    const { oeuvres } = exemple().bac.francais!;
    expect(oeuvres[0].resume).toMatchObject({ horsCours: false, ancre: 'resume-de-l-oeuvre' });
    expect(oeuvres[0].resume?.html).toContain('résumé de remplissage');
    expect(oeuvres[1].resume).toMatchObject({ horsCours: true, ancre: null });
    expect(oeuvres[1].resume?.html).toContain('Compléments et points à vérifier');
    expect(oeuvres[2]).toMatchObject({ resume: null, chapitre: null, nature: null });
  });

  it('rassemble les encadrés Méthode des cours, avec leur partie', () => {
    const { francais, maths, formules } = exemple().bac;
    expect(francais?.methodes.map((m) => [m.cle, m.ancre, m.titre])).toEqual([
      [CHAPITRE_FRANCAIS, 'premier-mouvement', "L'explication d'exemple"],
      [CHAPITRE_FRANCAIS, 'texte-2-deuxieme-extrait-d-exemple', 'Méthode'],
    ]);
    // Le marqueur reste écrit : la méthode s'affiche hors de l'onglet Cours.
    expect(francais?.methodes[1].html).toContain('[illisible]');
    expect(francais?.methodes[0].html).toContain('encadre-methode');
    expect(maths?.methodes[0].html).toContain('class="katex');
    expect(formules).toBe(true);
  });

  it('fait le formulaire de maths avec les cartes « formule » des chapitres de première', () => {
    const { maths } = exemple().bac;
    expect(maths?.formules).toHaveLength(1);
    expect(maths?.formules[0].cle).toBe(CHAPITRE_MATHS);
    expect(maths?.formules[0].cartes.map((k) => k.id)).toEqual(['frm001', 'frm002']);
  });

  it('signale une matière inconnue, un chapitre ou une ancre introuvables', () => {
    const r = exemple({
      'contenu/bac/maths.json': { matiere: 'physique' },
      ...francaisAvec({
        textes: [
          { id: 'txt001', numero: 1, titre: 'A', chapitre: 'francais/premiere-absent' },
          { id: 'txt002', numero: 2, titre: 'B', chapitre: CHAPITRE_FRANCAIS, section: 'partie-absente' },
          { id: 'txt003', numero: 3, titre: 'C', section: 'texte-1-premier-extrait-d-exemple' },
        ] as never,
        oeuvres: [
          { id: 'oeu001', titre: 'D', chapitre: CHAPITRE_FRANCAIS, resume: 'partie-absente' },
          { id: 'oeu002', titre: 'E', resume: 'resume-de-l-oeuvre' },
        ] as never,
      }),
    });
    expect(contient(r.messages, 'matière « physique » absente')).toBe(true);
    expect(contient(r.messages, 'chapitre « francais/premiere-absent » introuvable')).toBe(true);
    expect(contient(r.messages, 'la section « partie-absente » n’est pas une ancre')).toBe(true);
    expect(contient(r.messages, '« section » sans « chapitre »')).toBe(true);
    expect(contient(r.messages, '« partie-absente » n’est pas une partie « ## » de la fiche')).toBe(true);
    expect(contient(r.messages, '« resume » sans « chapitre »')).toBe(true);
    expect(erreurs(r.messages)).toHaveLength(6);
  });

  it('refuse un résumé « hors-cours » quand la fiche n’a pas ce bloc', () => {
    const r = exemple({
      [`contenu/${CHAPITRE_FRANCAIS}/fiche.md`]: '## Résumé de l’œuvre\n\nRésumé.\n',
      ...francaisAvec({ oeuvres: [{ id: 'oeu001', titre: 'A', chapitre: CHAPITRE_FRANCAIS, resume: 'hors-cours' }] as never }),
    });
    expect(contient(r.messages, 'la fiche n’a pas de bloc :::hors-cours')).toBe(true);
  });

  it('contrôle les identifiants, les numéros et les champs inconnus', () => {
    const r = exemple(
      francaisAvec({
        textes: [
          { id: 'frm001', numero: 1, titre: 'Identifiant déjà pris par une carte' },
          { id: 'txt002', numero: 1, titre: 'Même numéro' },
          { id: 'txt003', numero: 3, titre: 'Champ en trop', page: 12 },
        ] as never,
      }),
    );
    expect(contient(r.messages, 'identifiant « frm001 » déjà utilisé')).toBe(true);
    expect(r.messages.some((m) => m.niveau === 'avertissement' && m.message.includes('même numéro (1)'))).toBe(true);
    expect(contient(r.messages, 'texte n° 3 (txt003)')).toBe(true);
    // Le texte invalide est écarté, les autres restent.
    expect(r.bac.francais?.textes.map((t) => t.id)).toEqual(['frm001', 'txt002']);
  });

  it('prend les chapitres de maths donnés, dans leur ordre', () => {
    const r = exemple({ 'contenu/bac/maths.json': { matiere: 'maths', chapitres: [CHAPITRE_MATHS, CHAPITRE_MATHS, 'maths/premiere-absent'] } });
    expect(r.bac.maths?.chapitres).toEqual([CHAPITRE_MATHS]);
    expect(contient(r.messages, 'listé deux fois')).toBe(true);
    expect(contient(r.messages, 'chapitre « maths/premiere-absent » introuvable')).toBe(true);
  });

  it('prévient pour un fichier inattendu, une photo non déclarée ou un identifiant de matière réservé', () => {
    const r = exemple({
      'contenu/bac/histoire.json': {},
      'sources/bac/francais/p02.jpg': 'photo',
      'sources/bac/maths/p01.jpg': 'photo',
      'contenu/matieres.json': [{ id: 'bac', nom: 'Bac', couleur: '#000000', icone: 'book', ordre: 9 }],
    });
    expect(contient(r.messages, 'contenu/bac/ ne contient que francais.json et maths.json')).toBe(true);
    expect(r.messages.some((m) => m.fichier === 'sources/bac/francais/p02.jpg')).toBe(true);
    expect(contient(r.messages, 'seul sources/bac/francais/ est lu')).toBe(true);
    expect(contient(r.messages, '« bac » est réservé')).toBe(true);
  });

  it('sans contenu/bac/, l’espace Bac est vide', () => {
    const r = exemple({ 'contenu/bac/francais.json': null, 'contenu/bac/maths.json': null, 'sources/bac/francais/p01.jpg': null });
    expect(r.index.bac).toEqual({ francais: null, maths: null });
    expect(r.bac).toEqual({ francais: null, maths: null, formules: false });
    expect(erreurs(r.messages)).toEqual([]);
  });
});

describe('espace Bac : progression', () => {
  it('passe une progression de la version 1 à la version courante sans rien perdre', () => {
    const v1 = { ...progressionVide(), version: 1, cartes: { abc123: { boite: 2, prochaine: 10, historique: 'oo' } } } as Record<string, unknown>;
    delete v1.bac;
    const p = migrer(v1);
    expect(p.version).toBe(3);
    expect(p.bac).toEqual({ textes: {} });
    expect(p.controles).toEqual([]);
    expect(p.cartes.abc123.boite).toBe(2);
  });

  it('garde les états valides des textes et écarte les autres', () => {
    const p = migrer({ ...progressionVide(), bac: { textes: { txt001: 'maitrise', txt002: 'en-cours', txt003: 'su', txt004: 3 } } });
    expect(p.bac.textes).toEqual({ txt001: 'maitrise', txt002: 'en-cours' });
  });
});
