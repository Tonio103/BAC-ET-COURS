import { describe, expect, it } from 'vitest';
import {
  cleDeSelection,
  composerControle,
  corriger,
  derniereNote,
  derniereNoteSelection,
  dureeIndicative,
  enregistrerNote,
  estRepondue,
  formaterNote,
  NOTES_GARDEES,
  noteSur20,
  notesRecentes,
  partiesARevoir,
  POINTS_VISES,
  totalPoints,
  validerCopie,
  type Bareme,
  type ChapitreControlable,
  type CopieControle,
  type ElementControle,
} from '../app/src/etat/controle';
import { migrer, progressionVide, VERSION_PROGRESSION, type NoteControle } from '../app/src/etat/progression';
import { lireSauvegarde, texteExport } from '../app/src/etat/sauvegarde';

/** Hasard reproductible. */
function graine(n: number) {
  let x = n;
  return () => {
    x = (x * 1_103_515_245 + 12_345) % 2_147_483_648;
    return x / 2_147_483_648;
  };
}

const chapitre = (cle: string, qcm: number, points: number[]): ChapitreControlable => ({
  cle,
  questions: Array.from({ length: qcm }, (_, i) => `${cle}-q${i}`),
  controle: points.map((p, i) => ({ id: `${cle}-r${i}`, points: p })),
});

const avecCartes = (c: ChapitreControlable, n: number): ChapitreControlable => ({
  ...c,
  cartes: Array.from({ length: n }, (_, i) => ({ id: `${c.cle}-k${i}` })),
});

const qcmDe = (e: ElementControle[]) => e.filter((x) => x.nature === 'qcm');
const courtesDe = (e: ElementControle[]) => e.filter((x) => x.nature === 'courte');
const redigeesDe = (e: ElementControle[]) => e.filter((x) => x.nature === 'redigee');

describe('composition d’un mini-contrôle', () => {
  it('mêle questions rédigées et QCM pour faire 20 points, la moitié pour les questions rédigées', () => {
    const c = chapitre('maths/premiere-a', 15, [2, 2, 2, 2, 2, 2, 2, 2]);
    for (let s = 1; s <= 20; s++) {
      const e = composerControle([c], graine(s));
      expect(totalPoints(e)).toBe(POINTS_VISES);
      expect(totalPoints(redigeesDe(e))).toBe(10);
      expect(qcmDe(e)).toHaveLength(10);
      expect(new Set(e.map((x) => x.id)).size).toBe(e.length);
    }
  });

  it('ne dépasse jamais 20 points et met les QCM d’abord, puis les questions rédigées dans l’ordre du cours', () => {
    const c = chapitre('demo/premiere-x', 5, [3, 2, 3, 2, 3, 3]);
    for (let s = 1; s <= 30; s++) {
      const e = composerControle([c], graine(s));
      expect(totalPoints(e)).toBeLessThanOrEqual(20);
      expect(totalPoints(e)).toBeGreaterThanOrEqual(18);
      // Peu de QCM : ils y sont tous, les questions rédigées font le reste.
      expect(qcmDe(e)).toHaveLength(5);
      const premiereRedigee = e.findIndex((x) => x.nature === 'redigee');
      expect(e.slice(premiereRedigee).every((x) => x.nature === 'redigee')).toBe(true);
      const rangs = redigeesDe(e).map((x) => Number(x.id.split('-r')[1]));
      expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
    }
  });

  it('sans controle.json, un contrôle de QCM seulement, 20 au plus', () => {
    expect(composerControle([chapitre('a/premiere-a', 12, [])], graine(3))).toHaveLength(12);
    const e = composerControle([chapitre('a/premiere-a', 30, [])], graine(3));
    expect(e).toHaveLength(20);
    expect(e.every((x) => x.nature === 'qcm' && x.points === 1)).toBe(true);
  });

  it('sans QCM, des questions rédigées jusqu’à 20 points', () => {
    const e = composerControle([chapitre('a/premiere-a', 0, [5, 5, 5, 5, 5, 4])], graine(7));
    expect(qcmDe(e)).toHaveLength(0);
    expect(totalPoints(e)).toBe(20);
  });

  it('sert chaque chapitre à tour de rôle', () => {
    const chapitres = ['a', 'b', 'c', 'd'].map((k) => chapitre(`m/premiere-${k}`, 10, [2, 2, 2]));
    for (let s = 1; s <= 10; s++) {
      const e = composerControle(chapitres, graine(s));
      expect(totalPoints(e)).toBe(20);
      for (const c of chapitres) {
        expect(qcmDe(e).filter((x) => x.cle === c.cle).length).toBeGreaterThanOrEqual(2);
        expect(redigeesDe(e).some((x) => x.cle === c.cle)).toBe(true);
      }
    }
  });

  it('ne garde qu’une seule fois chaque question et rien quand il n’y a rien', () => {
    expect(composerControle([])).toEqual([]);
    expect(composerControle([chapitre('a/premiere-a', 0, [])])).toEqual([]);
    const e = composerControle([chapitre('a/premiere-a', 3, [1])], graine(1));
    expect(totalPoints(e)).toBe(4);
  });

  it('prend au moins une question rédigée, même plus longue que la part prévue', () => {
    const e = composerControle([chapitre('a/premiere-a', 10, [5])], graine(2), 6);
    expect(redigeesDe(e)).toHaveLength(1);
    expect(totalPoints(e)).toBe(6);
  });

  it('au niveau classique, un quart des points en questions courtes', () => {
    const c = avecCartes(chapitre('maths/premiere-a', 15, [2, 2, 2, 2, 2, 2, 2, 2]), 30);
    for (let s = 1; s <= 10; s++) {
      const e = composerControle([c], graine(s), 'classique');
      expect(totalPoints(e)).toBe(20);
      expect(totalPoints(redigeesDe(e))).toBe(10);
      expect(courtesDe(e)).toHaveLength(5);
      expect(qcmDe(e)).toHaveLength(5);
      // QCM, puis questions courtes, puis questions rédigées, chacune dans l’ordre du cours.
      const natures = e.map((x) => x.nature);
      expect(natures.indexOf('courte')).toBeGreaterThan(natures.lastIndexOf('qcm'));
      expect(natures.indexOf('redigee')).toBeGreaterThan(natures.lastIndexOf('courte'));
      const rangs = courtesDe(e).map((x) => Number(x.id.split('-k')[1]));
      expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
    }
  });

  it('au niveau express, 10 points de QCM et de questions courtes, sans question rédigée', () => {
    const c = avecCartes(chapitre('maths/premiere-a', 15, [2, 2, 2, 2]), 30);
    const e = composerControle([c], graine(4), 'express');
    expect(totalPoints(e)).toBe(10);
    expect(redigeesDe(e)).toHaveLength(0);
    expect(courtesDe(e)).toHaveLength(5);
    expect(qcmDe(e)).toHaveLength(5);
  });

  it('au niveau exigeant, aucun QCM tant qu’il y a de quoi rédiger', () => {
    const c = avecCartes(chapitre('maths/premiere-a', 15, [2, 2, 2, 2, 2, 2, 2, 2]), 30);
    for (let s = 1; s <= 10; s++) {
      const e = composerControle([c], graine(s), 'exigeant');
      expect(totalPoints(e)).toBe(20);
      expect(qcmDe(e)).toHaveLength(0);
      expect(totalPoints(redigeesDe(e))).toBe(14);
      expect(courtesDe(e)).toHaveLength(6);
    }
    // Sans cartes ni questions rédigées, les QCM restent le seul moyen d’avoir un contrôle.
    expect(qcmDe(composerControle([chapitre('a/premiere-a', 8, [])], graine(1), 'exigeant'))).toHaveLength(8);
  });

  it('donne une durée indicative arrondie aux cinq minutes', () => {
    const qcm = (n: number): ElementControle[] => Array.from({ length: n }, (_, i) => ({ nature: 'qcm', id: `q${i}`, cle: 'a/b', points: 1 }));
    const redigee = (points: number): ElementControle => ({ nature: 'redigee', id: `r${points}`, cle: 'a/b', points });
    expect(dureeIndicative(qcm(2))).toBe(5);
    // 10 QCM (7 min 30) et 10 points rédigés (15 min) : 22 min 30, arrondi à 25.
    expect(dureeIndicative([...qcm(10), redigee(5), redigee(3), redigee(2)])).toBe(25);
    // 5 questions courtes : une minute chacune.
    const courte = (i: number): ElementControle => ({ nature: 'courte', id: `k${i}`, cle: 'a/b', points: 1 });
    expect(dureeIndicative([...qcm(10), courte(1), courte(2), courte(3), courte(4), courte(5), redigee(5), redigee(3), redigee(2)])).toBe(30);
  });
});

describe('notation sur 20', () => {
  it('ramène les points sur 20, au demi-point', () => {
    expect(noteSur20(20, 20)).toBe(20);
    expect(noteSur20(13, 20)).toBe(13);
    expect(noteSur20(13, 19)).toBe(13.5); // 13,68
    expect(noteSur20(1, 3)).toBe(6.5); // 6,67
    expect(noteSur20(0, 5)).toBe(0);
    expect(noteSur20(7, 0)).toBe(0);
    expect(noteSur20(25, 20)).toBe(20);
    expect(formaterNote(13.5)).toBe('13,5');
    expect(formaterNote(20)).toBe('20');
  });

  const elements: ElementControle[] = [
    { nature: 'qcm', id: 'q1', cle: 'a/x', points: 1 },
    { nature: 'qcm', id: 'q2', cle: 'a/x', points: 1 },
    { nature: 'qcm', id: 'q3', cle: 'a/y', points: 1 },
    { nature: 'redigee', id: 'r1', cle: 'a/x', points: 3 },
    { nature: 'redigee', id: 'r2', cle: 'a/y', points: 2 },
    { nature: 'redigee', id: 'disparue', cle: 'a/y', points: 4 },
  ];
  const baremes: Record<string, Bareme> = {
    q1: { nature: 'qcm', bonneReponse: 2, section: 'partie-1' },
    q2: { nature: 'qcm', bonneReponse: 0, section: 'partie-1' },
    q3: { nature: 'qcm', bonneReponse: 1, section: 'partie-2' },
    r1: { nature: 'redigee', attendus: 3, section: 'partie-1' },
    r2: { nature: 'redigee', attendus: 2, section: 'partie-3' },
  };

  it('corrige les QCM, compte les attendus cochés et ignore une question disparue', () => {
    const copie = {
      reponses: { q1: 2, q2: 3, r1: 'Une réponse', r2: '   ' },
      // r2 n'a pas de réponse écrite : ses cases ne comptent pas ; l'indice 7 n'existe pas.
      coches: { r1: [0, 2, 7], r2: [0, 1] },
    };
    const c = corriger(elements, copie, (e) => baremes[e.id]);
    expect(c.lignes.map((l) => [l.element.id, l.obtenus, l.possibles, l.blanc])).toEqual([
      ['q1', 1, 1, false],
      ['q2', 0, 1, false],
      ['q3', 0, 1, true],
      ['r1', 2, 3, false],
      ['r2', 0, 2, true],
    ]);
    expect(c.points).toBe(3);
    expect(c.total).toBe(8);
    expect(c.note).toBe(7.5);
    expect(estRepondue(elements[4], copie.reponses)).toBe(false);

    // Les parties où des points ont été perdus, dans l'ordre de la copie, une fois chacune.
    expect(partiesARevoir(c.lignes)).toEqual([
      { cle: 'a/x', section: 'partie-1', perdus: 2, question: 'q2' },
      { cle: 'a/y', section: 'partie-2', perdus: 1, question: 'q3' },
      { cle: 'a/y', section: 'partie-3', perdus: 2, question: 'r2' },
    ]);
  });

  it('compte un point pour une question courte jugée juste', () => {
    const courtes: ElementControle[] = [
      { nature: 'courte', id: 'k1', cle: 'a/x', points: 1 },
      { nature: 'courte', id: 'k2', cle: 'a/x', points: 1 },
      { nature: 'courte', id: 'k3', cle: 'a/x', points: 1 },
    ];
    const copie = { reponses: { k1: 'juste', k2: 'faux', k3: '' }, coches: { k1: [0], k3: [0] } };
    const c = corriger(courtes, copie, () => ({ nature: 'courte', section: 'partie-1' }));
    expect(c.lignes.map((l) => [l.element.id, l.obtenus, l.blanc])).toEqual([
      ['k1', 1, false],
      ['k2', 0, false],
      ['k3', 0, true],
    ]);
  });
});

describe('notes enregistrées', () => {
  const note = (cle: string, points: number, jour = 20_000, chapitres = [cle]): NoteControle => ({ jour, cle, chapitres, points, total: 20 });

  it('garde les notes dans l’ordre, et oublie les plus anciennes au-delà de la limite', () => {
    let p = progressionVide();
    for (let i = 0; i < NOTES_GARDEES + 5; i++) p = enregistrerNote(p, note('a/x', i % 21, 20_000 + i));
    expect(p.controles).toHaveLength(NOTES_GARDEES);
    expect(p.controles[0].jour).toBe(20_005);
    expect(enregistrerNote(p, { ...note('a/x', 0), total: 0 })).toBe(p);
  });

  it('retrouve la dernière note d’une sélection', () => {
    const notes = [
      note('a/x', 8),
      note('matiere:a', 12, 20_001, ['a/x', 'a/y']),
      note('libre', 15, 20_002, ['a/x', 'b/z']),
      note('a/x', 11, 20_003),
      note('libre', 4, 20_004, ['a/y', 'b/z']),
    ];
    expect(derniereNote(notes, 'a/x')?.points).toBe(11);
    expect(derniereNote(notes, 'a/y')).toBeNull();
    expect(derniereNoteSelection(notes, 'libre', ['b/z', 'a/x'])?.points).toBe(15);
    expect(derniereNoteSelection(notes, 'libre', ['a/x'])).toBeNull();
    expect(derniereNoteSelection(notes, 'matiere:a', [])?.points).toBe(12);
    expect(notesRecentes(notes, 2).map((n) => n.points)).toEqual([4, 11]);
    expect(notesRecentes(notes, 10, (n) => n.cle === 'a/x').map((n) => n.points)).toEqual([11, 8]);
  });

  it('range la note sous le chapitre, la matière entière ou « libre »', () => {
    const matiere = { id: 'maths', chapitres: ['maths/premiere-a', 'maths/premiere-b'] };
    expect(cleDeSelection(['maths/premiere-a'], matiere)).toBe('maths/premiere-a');
    expect(cleDeSelection(['maths/premiere-b', 'maths/premiere-a'], matiere)).toBe('matiere:maths');
    expect(cleDeSelection(['maths/premiere-a', 'svt/premiere-c'])).toBe('libre');
  });
});

describe('progression : version 3 (mini-contrôles)', () => {
  it('passe une progression de la version 2 à la version 3 sans rien perdre', () => {
    const v2 = {
      ...progressionVide(),
      version: 2,
      cartes: { abc123: { boite: 4, prochaine: 20_010, historique: 'ss' } },
      quiz: { 'a/x': [{ jour: 20_000, score: 3, total: 5 }] },
      bac: { textes: { t1: 'maitrise' } },
    } as Record<string, unknown>;
    delete v2.controles;
    const p = migrer(v2);
    expect(VERSION_PROGRESSION).toBe(3);
    expect(p.version).toBe(3);
    expect(p.controles).toEqual([]);
    expect(p.cartes.abc123.boite).toBe(4);
    expect(p.quiz['a/x']).toHaveLength(1);
    expect(p.bac.textes).toEqual({ t1: 'maitrise' });
  });

  it('garde les notes valides et écarte les autres', () => {
    const p = migrer({
      ...progressionVide(),
      controles: [
        { jour: 20_000, cle: 'a/x', chapitres: ['a/x'], points: 12, total: 19, duree: 840 },
        { jour: 20_001, cle: 'libre', chapitres: ['a/x', 'b/y'], points: 0, total: 20, duree: -3 },
        { jour: 20_002, cle: 'a/x', chapitres: ['a/x'], points: 21, total: 20 },
        { jour: 20_003, cle: 'a/x', chapitres: 'a/x', points: 3, total: 20 },
        { jour: 'hier', cle: 'a/x', chapitres: ['a/x'], points: 3, total: 20 },
        { jour: 20_004, cle: 'a/x', chapitres: ['a/x'], points: 3, total: 0 },
        'note',
      ],
    });
    expect(p.controles).toEqual([
      { jour: 20_000, cle: 'a/x', chapitres: ['a/x'], points: 12, total: 19, duree: 840 },
      { jour: 20_001, cle: 'libre', chapitres: ['a/x', 'b/y'], points: 0, total: 20 },
    ]);
  });

  it('exporte et réimporte les notes', () => {
    const p = { ...progressionVide(), controles: [{ jour: 20_000, cle: 'a/x', chapitres: ['a/x'], points: 9, total: 18, duree: 600 }] };
    const lu = lireSauvegarde(texteExport(p, new Date('2026-12-30T10:00:00Z')));
    expect(lu.ok).toBe(true);
    if (!lu.ok) return;
    expect(lu.progression.controles).toEqual(p.controles);
    expect(lu.resume.controles).toBe(1);
  });
});

describe('copie en cours', () => {
  const copie = (): CopieControle => ({
    version: 1,
    commenceeLe: 1_767_000_000_000,
    cle: 'a/x',
    adresse: 'chapitre=a%2Fx',
    titre: 'A · X',
    chapitres: ['a/x'],
    elements: [
      { nature: 'qcm', id: 'q1', cle: 'a/x', points: 1 },
      { nature: 'redigee', id: 'r1', cle: 'a/x', points: 3 },
    ],
    ordres: { q1: [2, 0, 3, 1] },
    reponses: { q1: 2, r1: 'Ma réponse' },
    coches: { r1: [0, 1] },
    vues: ['r1'],
    phase: 'correction',
    position: 1,
    chrono: true,
    ecoule: 420_000,
    entree: 'abc',
    precedente: 12.5,
    niveau: 'exigeant',
  });

  it('se relit à l’identique après un passage par JSON', () => {
    expect(validerCopie(JSON.parse(JSON.stringify(copie())))).toEqual(copie());
  });

  it('refuse une copie abîmée et nettoie les champs secondaires', () => {
    expect(validerCopie(null)).toBeNull();
    expect(validerCopie({ ...copie(), version: 2 })).toBeNull();
    expect(validerCopie({ ...copie(), elements: [] })).toBeNull();
    expect(validerCopie({ ...copie(), phase: 'oral' })).toBeNull();
    expect(validerCopie({ ...copie(), elements: [{ nature: 'qcm', id: 'q1', cle: 'a/x', points: 0 }] })).toBeNull();
    const v = validerCopie({ ...copie(), reponses: { q1: -1, r1: 'ok', r2: {} }, position: 9, precedente: 40, vues: ['r1', 3] });
    expect(v?.reponses).toEqual({ r1: 'ok' });
    expect(v?.position).toBe(1);
    expect(v?.precedente).toBeNull();
    expect(v?.vues).toEqual(['r1']);
  });

  it('relit une copie d’avant les niveaux et les questions courtes', () => {
    const { niveau: _, ...ancienne } = copie();
    expect(validerCopie(ancienne)?.niveau).toBe('classique');
    expect(validerCopie({ ...copie(), niveau: 'impossible' })?.niveau).toBe('classique');
    const avecCourte = validerCopie({ ...copie(), elements: [{ nature: 'courte', id: 'k1', cle: 'a/x', points: 1 }] });
    expect(avecCourte?.elements[0].nature).toBe('courte');
  });
});
