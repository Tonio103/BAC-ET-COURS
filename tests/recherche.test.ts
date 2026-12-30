import { describe, expect, it } from 'vitest';
import { rendreCours, rendreFiche, texteFormule } from '../scripts/contenu/markdown';
import { creerMoteur } from '../app/src/outils/moteur-recherche';
import {
  decouper,
  extrait,
  lienResultat,
  noterRecherche,
  premierOnglet,
  termesASurligner,
  termesDe,
} from '../app/src/outils/recherche';
import type { DocumentRecherche } from '../app/src/partage/types';

const CLE = 'histoire-geo/premiere-revolution';
const documents: DocumentRecherche[] = [
  { id: `c:${CLE}`, type: 'chapitre', cle: CLE, titre: 'La Révolution française', texte: '', ancre: null },
  {
    id: `p:${CLE}:0`,
    type: 'cours',
    cle: CLE,
    titre: 'I. Les causes',
    texte: 'Une crise financière, puis la guerre. LES ÉTATS GÉNÉRAUX sont convoqués.',
    ancre: 'les-causes',
  },
  {
    id: `p:${CLE}:1`,
    type: 'cours',
    cle: CLE,
    titre: 'II. La guerre froide',
    texte: 'Deux blocs s’opposent après 1947.',
    ancre: 'la-guerre-froide',
  },
  { id: `f:${CLE}:0`, type: 'fiche', cle: CLE, titre: 'Les œuvres', texte: 'Une œuvre de Molière.', ancre: 'les-oeuvres' },
  { id: 'k:abc', type: 'carte', cle: CLE, titre: 'Date de la prise de la Bastille ?', texte: '14 juillet 1789', ancre: 'abc' },
];
const moteur = creerMoteur(documents);
const ids = (requete: string) => {
  const r = moteur.rechercher(requete);
  return r ? [...r.chapitres, ...r.passages, ...r.cartes].map((x) => x.doc.id).sort() : null;
};

describe('moteur de recherche', () => {
  it('ignore les accents, les majuscules et les ligatures', () => {
    expect(ids('revolution')).toEqual([`c:${CLE}`]);
    expect(ids('RÉVOLUTION')).toEqual([`c:${CLE}`]);
    expect(ids('etats generaux')).toEqual([`p:${CLE}:0`]);
    expect(ids('oeuvre')).toEqual([`f:${CLE}:0`]);
    expect(ids('Œuvres')).toEqual([`f:${CLE}:0`]);
  });

  it('cherche le dernier mot comme un début de mot, pendant la frappe', () => {
    expect(ids('revol')).toEqual([`c:${CLE}`]);
    expect(ids('prise de la bast')).toEqual(['k:abc']);
  });

  it('demande tous les mots, sans compter les petits mots', () => {
    expect(ids('guerre')).toEqual([`p:${CLE}:0`, `p:${CLE}:1`]);
    expect(ids('guerre froide')).toEqual([`p:${CLE}:1`]);
    expect(ids('la guerre froide')).toEqual([`p:${CLE}:1`]);
    expect(ids('de la')).toEqual([]);
    expect(termesDe('La prise de la Bastille')).toEqual(['prise', 'bastille']);
  });

  it('tolère une faute de frappe dans un mot long', () => {
    expect(ids('revolutoin')).toEqual([`c:${CLE}`]);
    expect(ids('financiere')).toEqual([`p:${CLE}:0`]);
    expect(ids('finansiere')).toEqual([`p:${CLE}:0`]);
    // Un mot court doit être exact (au début près) : « gare » ne trouve pas « guerre ».
    expect(ids('gare')).toEqual([]);
  });

  it('ne cherche rien avant deux caractères', () => {
    expect(moteur.rechercher('r')).toBeNull();
    expect(moteur.rechercher('  ')).toBeNull();
  });

  it('range les résultats en chapitres, passages et cartes, avec les mots trouvés', () => {
    const r = moteur.rechercher('1789')!;
    expect(r.cartes.map((x) => x.doc.id)).toEqual(['k:abc']);
    expect(r.cartes[0].termes).toEqual(['1789']);
    expect(r.total).toBe(1);
    const p = moteur.rechercher('etats')!;
    expect(p.passages[0].termes).toEqual(['etats']);
  });
});

describe('extraits et surlignage', () => {
  it('surligne les mots trouvés, accents et majuscules compris', () => {
    expect(decouper('La Révolution, puis la révolution.', new Set(['revolution']))).toEqual([
      { texte: 'La ', surligne: false },
      { texte: 'Révolution', surligne: true },
      { texte: ', puis la ', surligne: false },
      { texte: 'révolution', surligne: true },
      { texte: '.', surligne: false },
    ]);
  });

  it('coupe un long texte autour du premier mot trouvé, entre deux mots', () => {
    const texte = `${'mot '.repeat(60)}Révolution ${'suite '.repeat(60)}`.trim();
    const e = extrait(texte, new Set(['revolution']), 100);
    const lu = e.morceaux.map((m) => m.texte).join('');
    expect(e.coupeAvant).toBe(true);
    expect(e.coupeApres).toBe(true);
    expect(lu.length).toBeLessThanOrEqual(100);
    expect(lu.startsWith('mot')).toBe(true);
    expect(lu.endsWith('suite')).toBe(true);
    expect(e.morceaux.filter((m) => m.surligne).map((m) => m.texte)).toEqual(['Révolution']);
  });

  it('garde un texte court en entier', () => {
    const e = extrait('Un texte court.', new Set(['texte']));
    expect(e.coupeAvant || e.coupeApres).toBe(false);
  });
});

describe('dernières recherches et adresses', () => {
  it('garde les cinq dernières recherches, sans doublon', () => {
    let r: string[] = [];
    for (const q of ['un', 'deux', 'trois', 'quatre', 'cinq', 'six']) r = noterRecherche(r, q);
    expect(r).toEqual(['six', 'cinq', 'quatre', 'trois', 'deux']);
    expect(noterRecherche(r, '  Trois  ')).toEqual(['Trois', 'six', 'cinq', 'quatre', 'deux']);
    expect(noterRecherche(r, 'x')).toEqual(r);
  });

  it('mène au bon onglet, à la bonne partie et à la bonne carte', () => {
    const c = {
      matiere: 'histoire-geo',
      dossier: 'premiere-revolution',
      onglets: { fiche: true, cours: true, schemas: 0, cartes: 1, quiz: 0, controle: 0 },
    };
    expect(lienResultat(documents[0], c, ['revolution'])).toBe('/m/histoire-geo/premiere-revolution/fiche');
    expect(lienResultat(documents[1], c, ['etats', 'generaux'])).toBe(
      '/m/histoire-geo/premiere-revolution/cours?surligner=etats+generaux#les-causes',
    );
    expect(lienResultat(documents[4], c, ['1789'])).toBe('/m/histoire-geo/premiere-revolution/cartes?carte=abc&surligner=1789');
    expect(premierOnglet({ onglets: { ...c.onglets, fiche: false } })).toBe('cours');
    expect([...termesASurligner('etats generaux')]).toEqual(['etats', 'generaux']);
  });
});

describe('textes préparés au build', () => {
  it('découpe le cours en parties, sans le code des schémas', () => {
    const r = rendreCours(
      [
        'Introduction du cours.',
        '## I. Les causes',
        'Une crise.',
        '### A. La dette',
        'Le roi emprunte.',
        '```mermaid',
        'flowchart TD',
        '  A --> B',
        '```',
        ':::definition[Déficit]',
        'Dépenses supérieures aux recettes.',
        ':::',
      ].join('\n\n'),
    );
    expect(r.passages).toEqual([
      { ancre: null, titre: null, parent: null, texte: 'Introduction du cours.' },
      { ancre: 'les-causes', titre: 'I. Les causes', parent: null, texte: 'Une crise.' },
      {
        ancre: 'la-dette',
        titre: 'A. La dette',
        parent: 'I. Les causes',
        texte: 'Le roi emprunte. Déficit Dépenses supérieures aux recettes.',
      },
    ]);
  });

  it('découpe la fiche en parties, sans le bloc hors cours', () => {
    const r = rendreFiche('## Les dates\n\n**1789** : la Révolution.\n\n:::hors-cours\nUn complément.\n:::\n');
    expect(r.passages).toEqual([{ ancre: 'les-dates', titre: 'Les dates', parent: null, texte: '1789 : la Révolution.' }]);
  });
});

describe('formules dans le texte de recherche', () => {
  it('rend une formule LaTeX lisible', () => {
    expect(texteFormule('\\text{maîtrise} = \\frac{\\text{cartes dans les boîtes 4 et 5}}{\\text{nombre total de cartes}} \\times 100')).toBe(
      'maîtrise = (cartes dans les boîtes 4 et 5) / (nombre total de cartes) × 100',
    );
    expect(texteFormule('t = 10 \\times n')).toBe('t = 10 × n');
    expect(texteFormule('\\Delta E = \\sqrt{a^2 + b^2} \\, \\mathrm{J}')).toBe('Δ E = √(a^2 + b^2) J');
    expect(texteFormule('\\vec{F} = m\\vec{a}')).toBe('F = ma');
  });
});
