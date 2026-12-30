import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { lireContenu, type MessageFichier } from '../scripts/contenu/lire';

const depots: string[] = [];
afterEach(() => {
  for (const d of depots.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Crée un dépôt temporaire à partir d'un dictionnaire { chemin: contenu }. */
function depot(fichiers: Record<string, string | object>): string {
  const racine = mkdtempSync(path.join(tmpdir(), 'revisions-'));
  depots.push(racine);
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    const complet = path.join(racine, chemin);
    mkdirSync(path.dirname(complet), { recursive: true });
    writeFileSync(complet, typeof contenu === 'string' ? contenu : JSON.stringify(contenu, null, 2));
  }
  return racine;
}

const MATIERES = [
  { id: 'histoire-geo', nom: 'Histoire-géographie', couleur: '#C2410C', icone: 'globe', ordre: 1 },
  { id: 'maths', nom: 'Mathématiques', couleur: '#1D4ED8', icone: 'sigma', ordre: 2 },
];
const DOSSIER = 'contenu/histoire-geo/premiere-revolution-francaise';
const PHOTO = 'sources/histoire-geo/premiere-revolution-francaise/p01.jpg';
const META = {
  matiere: 'histoire-geo',
  niveau: 'premiere',
  titre: 'La Révolution française',
  ordre: 3,
  dateCours: '2026-11-17',
  sources: [PHOTO],
  derniereMiseAJour: '2026-12-03',
};
const COURS = '<!-- photos : p01.jpg -->\n\n<!-- photo : p01.jpg -->\n\n## I. La Révolution de 1789\n\nLa Bastille est prise le 14 juillet 1789. Un mot [illisible].\n';
const carte = (id: string, section = 'la-revolution-de-1789') => ({
  id,
  type: 'date',
  recto: `Question ${id}`,
  verso: 'Réponse',
  section,
});
const question = (id: string, bonneReponse = 1) => ({
  id,
  question: `Question ${id} ?`,
  choix: ['1787', '1789', '1791', '1793'],
  bonneReponse,
  explication: 'La Bastille est prise le 14 juillet 1789.',
  section: 'la-revolution-de-1789',
});

function chapitreValide(extra: Record<string, string | object> = {}) {
  return {
    'contenu/matieres.json': MATIERES,
    [`${DOSSIER}/meta.json`]: META,
    [`${DOSSIER}/cours.md`]: COURS,
    [PHOTO]: 'photo',
    ...extra,
  };
}

const erreurs = (messages: MessageFichier[]) => messages.filter((m) => m.niveau === 'erreur');
const contient = (messages: MessageFichier[], texte: string) => messages.some((m) => m.message.includes(texte));

describe('lireContenu', () => {
  it('lit un dépôt sans contenu sans erreur', () => {
    const r = lireContenu(depot({}));
    expect(r.messages).toEqual([]);
    expect(r.index.stats).toEqual({ matieres: 0, chapitres: 0, cartes: 0, questions: 0 });
  });

  it('construit l’index d’un chapitre valide', () => {
    const cartes = Array.from({ length: 10 }, (_, i) => carte(`carte${i}`));
    const quiz = [question('ques01', 0), question('ques02', 1), question('ques03', 2), question('ques04', 3), question('ques05', 1)];
    const r = lireContenu(
      depot(chapitreValide({ [`${DOSSIER}/flashcards.json`]: cartes, [`${DOSSIER}/quiz.json`]: quiz })),
    );
    expect(erreurs(r.messages)).toEqual([]);
    const c = r.index.chapitres['histoire-geo/premiere-revolution-francaise'];
    expect(c).toMatchObject({
      niveau: 'premiere',
      titre: 'La Révolution française',
      onglets: { fiche: false, cours: true, schemas: 0, cartes: 10, quiz: 5, controle: 0 },
      aVerifier: 1,
      demo: false,
    });
    expect(c.photos).toEqual([{ src: `/${PHOTO}`, nom: 'p01.jpg', type: 'image' }]);
    expect(r.index.matieres.map((m) => [m.id, m.chapitres.length])).toEqual([
      ['histoire-geo', 1],
      ['maths', 0],
    ]);
    expect(r.index.aVerifier[0]).toMatchObject({ marqueur: '[illisible]', ancre: 'la-revolution-de-1789', photo: 'p01.jpg' });
    expect(r.details[c.cle].cartes).toHaveLength(10);
    expect(r.index.derniereMiseAJour).toBe('2026-12-03');
  });

  it('refuse un identifiant utilisé deux fois dans le dépôt', () => {
    const autre = 'contenu/histoire-geo/premiere-autre';
    const r = lireContenu(
      depot(
        chapitreValide({
          [`${DOSSIER}/flashcards.json`]: [carte('abc123')],
          [`${autre}/meta.json`]: { ...META, titre: 'Autre', ordre: 4, sources: [] },
          [`${autre}/cours.md`]: '## La Révolution de 1789\n',
          [`${autre}/quiz.json`]: [question('abc123')],
        }),
      ),
    );
    expect(contient(erreurs(r.messages), 'identifiant « abc123 » déjà utilisé')).toBe(true);
  });

  it('refuse une section qui n’est pas une ancre du cours', () => {
    const r = lireContenu(depot(chapitreValide({ [`${DOSSIER}/flashcards.json`]: [carte('abc123', 'partie-inconnue')] })));
    expect(contient(erreurs(r.messages), 'la section « partie-inconnue »')).toBe(true);
  });

  it('garde les cartes valides quand une carte est invalide', () => {
    const r = lireContenu(
      depot(chapitreValide({ [`${DOSSIER}/flashcards.json`]: [carte('abc123'), { ...carte('def456'), type: 'inconnu' }] })),
    );
    expect(r.details['histoire-geo/premiere-revolution-francaise'].cartes.map((c) => c.id)).toEqual(['abc123']);
    expect(contient(erreurs(r.messages), 'carte n° 2 (def456)')).toBe(true);
  });

  it('lit les questions rédigées d’un mini-contrôle', () => {
    const q = (id: string, extra: object = {}) => ({
      id,
      type: 'restitution',
      consigne: `Quand la Bastille est-elle prise ? (${id})`,
      attendus: ['Le 14 juillet 1789'],
      corrige: 'La Bastille est prise le **14 juillet 1789**.',
      section: 'la-revolution-de-1789',
      ...extra,
    });
    const cle = 'histoire-geo/premiere-revolution-francaise';
    const ok = lireContenu(
      depot(chapitreValide({ [`${DOSSIER}/controle.json`]: [q('ctl001'), q('ctl002'), q('ctl003'), q('ctl004', { type: 'application' })] })),
    );
    expect(erreurs(ok.messages)).toEqual([]);
    expect(contient(ok.messages, 'fichier inattendu')).toBe(false);
    expect(ok.index.chapitres[cle].onglets.controle).toBe(4);
    expect(ok.details[cle].controle[0]).toMatchObject({ id: 'ctl001', type: 'restitution', section: 'la-revolution-de-1789' });
    expect(ok.details[cle].controle[0].corrige).toContain('<strong>14 juillet 1789</strong>');

    const fautes = lireContenu(
      depot(
        chapitreValide({
          [`${DOSSIER}/flashcards.json`]: [carte('ctl001')],
          [`${DOSSIER}/controle.json`]: [
            q('ctl001'),
            q('ctl002', { attendus: ['Un point', 'Un point'] }),
            q('ctl003', { section: 'partie-inconnue' }),
            q('ctl004', { attendus: [] }),
            q('ctl005', { type: 'dissertation' }),
          ],
        }),
      ),
    );
    const e = erreurs(fautes.messages);
    expect(contient(e, 'identifiant « ctl001 » déjà utilisé')).toBe(true);
    expect(contient(e, 'deux attendus identiques')).toBe(true);
    expect(contient(e, 'la section « partie-inconnue »')).toBe(true);
    expect(contient(e, 'au moins un attendu')).toBe(true);
    expect(e.some((m) => m.message.includes('ctl005'))).toBe(true);
    expect(contient(fautes.messages, 'questions de contrôle : on en attend entre 4 et 12')).toBe(true);
  });

  it('signale un JSON mal formé', () => {
    const r = lireContenu(depot(chapitreValide({ [`${DOSSIER}/quiz.json`]: '[{"id": "abc123",]' })));
    expect(contient(erreurs(r.messages), 'JSON illisible')).toBe(true);
  });

  it('vérifie noms de dossiers, matière et niveau', () => {
    const r = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        'contenu/histoire-geo/seconde-chapitre/meta.json': META,
        'contenu/histoire-geo/seconde-chapitre/cours.md': COURS,
        'contenu/maths/terminale-suites/meta.json': { ...META, sources: [] },
        'contenu/maths/terminale-suites/cours.md': '## Suites\n',
        'contenu/physique/premiere-ondes/meta.json': { ...META, matiere: 'physique', sources: [] },
        [PHOTO]: 'photo',
      }),
    );
    const e = erreurs(r.messages);
    expect(contient(e, 'nom de dossier invalide')).toBe(true);
    expect(contient(e, 'matiere vaut « histoire-geo » mais le dossier est dans « maths »')).toBe(true);
    expect(contient(e, 'niveau vaut « premiere »')).toBe(true);
    expect(contient(e, 'dossier de matière inconnu')).toBe(true);
  });

  it('signale les fichiers et photos manquants', () => {
    const r = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        [`${DOSSIER}/meta.json`]: { ...META, sources: [PHOTO, 'sources/histoire-geo/premiere-revolution-francaise/p02.heic'] },
        'contenu/histoire-geo/premiere-sans-meta/cours.md': COURS,
      }),
    );
    const e = erreurs(r.messages);
    expect(contient(e, 'photo introuvable')).toBe(true);
    expect(contient(e, 'HEIC')).toBe(true);
    expect(contient(e, 'transcription du cours')).toBe(true);
    expect(e.some((m) => m.fichier.endsWith('premiere-sans-meta/meta.json'))).toBe(true);
    expect(r.index.stats.chapitres).toBe(1);
  });

  it('accepte un cours dont les photos ne sont pas gardées', () => {
    const r = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        [`${DOSSIER}/meta.json`]: { ...META, sources: [] },
        [`${DOSSIER}/cours.md`]: '<!-- page 1 -->\n\n## I. La Révolution de 1789\n\nUn mot [illisible].\n',
      }),
    );
    expect(erreurs(r.messages)).toEqual([]);
    expect(contient(r.messages, 'liste des photos absente')).toBe(false);
    expect(r.index.chapitres['histoire-geo/premiere-revolution-francaise'].origine).toBe('cours');
  });

  it('lit un chapitre sans photos qui dit d’où il vient', () => {
    const coursSansPhotos = '## I. La Révolution de 1789\n\nLa Bastille est prise le 14 juillet 1789.\n';
    const meta = { matiere: 'histoire-geo', niveau: 'premiere', titre: 'La Révolution française', ordre: 3, sources: [], derniereMiseAJour: '2026-12-09' };
    const reference = { titre: 'Ressource', auteur: 'Éduscol', url: 'https://eduscol.education.fr/document/1/download', consulte: '2026-12-09' };

    const ok = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        [`${DOSSIER}/meta.json`]: { ...meta, origine: 'sources', references: [reference] },
        [`${DOSSIER}/cours.md`]: coursSansPhotos,
      }),
    );
    expect(erreurs(ok.messages)).toEqual([]);
    expect(contient(ok.messages, 'liste des photos absente')).toBe(false);
    const cle = 'histoire-geo/premiere-revolution-francaise';
    const c = ok.index.chapitres[cle];
    expect(c.origine).toBe('sources');
    expect(c.dateCours).toBeNull();
    expect(c.references).toEqual([reference]);

    // Par défaut, un chapitre est un cours : sa date et ses photos sont attendues.
    const cours = lireContenu(depot(chapitreValide()));
    expect(cours.index.chapitres[cle].origine).toBe('cours');
    expect(cours.index.chapitres[cle].references).toEqual([]);
    const sansDate = lireContenu(depot(chapitreValide({ [`${DOSSIER}/meta.json`]: { ...META, dateCours: undefined } })));
    expect(contient(erreurs(sansDate.messages), 'dateCours manquante')).toBe(true);

    const fautes = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        [`${DOSSIER}/meta.json`]: { ...meta, origine: 'sources', sources: [PHOTO] },
        [`${DOSSIER}/cours.md`]: coursSansPhotos,
        [PHOTO]: 'photo',
      }),
    );
    const e = erreurs(fautes.messages);
    expect(contient(e, 'au moins une source')).toBe(true);
    expect(contient(e, 'origine « cours »')).toBe(true);

    const adresse = lireContenu(
      depot({
        'contenu/matieres.json': MATIERES,
        [`${DOSSIER}/meta.json`]: { ...meta, origine: 'fiche-claude', references: [{ titre: 'Fiche', url: 'javascript:alert(1)' }] },
        [`${DOSSIER}/cours.md`]: coursSansPhotos,
      }),
    );
    expect(contient(erreurs(adresse.messages), 'http')).toBe(true);
  });

  it('vérifie les icônes Lucide et les doublons de matières', () => {
    const r = lireContenu(
      depot({ 'contenu/matieres.json': [...MATIERES, { ...MATIERES[1], icone: 'icone-qui-n-existe-pas' }] }),
    );
    const e = erreurs(r.messages);
    expect(contient(e, 'n’existe pas dans Lucide')).toBe(true);
    expect(contient(e, 'présente deux fois')).toBe(true);
  });

  it('lit le contenu du dépôt sans erreur', () => {
    const r = lireContenu(path.resolve(import.meta.dirname, '..'));
    expect(erreurs(r.messages)).toEqual([]);
  });
});
