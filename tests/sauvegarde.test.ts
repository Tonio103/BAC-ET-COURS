import { describe, expect, it } from 'vitest';
import { dateValide, enregistrerDate, nouvelIdDate, rangerDates, supprimerDate, verifierDate } from '../app/src/etat/dates';
import { isoVersJour } from '../app/src/etat/jour';
import { progressionVide, VERSION_PROGRESSION, type Progression } from '../app/src/etat/progression';
import {
  FORMAT_SAUVEGARDE,
  lireSauvegarde,
  nomFichierExport,
  progressionReinitialisee,
  resumer,
  texteExport,
} from '../app/src/etat/sauvegarde';

function exemple(): Progression {
  const p = progressionVide();
  p.cartes = {
    a1: { boite: 3, prochaine: 20_500, historique: 'SSD' },
    a2: { boite: 1, prochaine: 20_490, historique: 'R' },
  };
  p.quiz = { 'histoire/premiere-x': [{ jour: 20_480, score: 7, total: 10 }], melange: [{ jour: 20_481, score: 4, total: 5 }] };
  p.activite = { 20480: { cartes: 12, nouvelles: 4, questions: 10 }, 20481: { cartes: 0, nouvelles: 0, questions: 0 } };
  p.reglages = { ...p.reglages, theme: 'sombre', taille: 'grand', dates: [{ id: 'd1', nom: 'Contrôle', date: '2027-01-15' }] };
  p.reprise = { cle: 'histoire/premiere-x', onglet: 'fiche' };
  p.recherches = ['révolution'];
  p.controles = [{ jour: 20_481, cle: 'histoire/premiere-x', chapitres: ['histoire/premiere-x'], points: 13, total: 19, duree: 900 }];
  return p;
}

describe('export de la progression', () => {
  it('nomme le fichier avec la date du jour', () => {
    expect(nomFichierExport(new Date(2026, 11, 8, 23, 59))).toBe('revisions-progression-2026-12-08.json');
    expect(nomFichierExport(new Date(2027, 0, 3, 8))).toBe('revisions-progression-2027-01-03.json');
  });

  it('écrit la progression complète avec sa marque, et se relit à l’identique', () => {
    const p = exemple();
    const texte = texteExport(p, new Date('2026-12-08T17:05:00Z'), '1.2.3');
    const brut = JSON.parse(texte);
    expect(brut.format).toBe(FORMAT_SAUVEGARDE);
    expect(brut.exporteLe).toBe('2026-12-08T17:05:00.000Z');
    expect(brut.versionAppli).toBe('1.2.3');
    expect(brut.version).toBe(VERSION_PROGRESSION);
    const lu = lireSauvegarde(texte);
    expect(lu.ok).toBe(true);
    if (!lu.ok) return;
    expect(lu.progression).toEqual(p);
    expect(lu.exporteLe?.toISOString()).toBe('2026-12-08T17:05:00.000Z');
  });
});

describe('import d’une sauvegarde', () => {
  it('résume ce que contient le fichier', () => {
    expect(resumer(exemple())).toEqual({ cartes: 2, quiz: 2, jours: 1, dates: 1, textes: 0, controles: 1 });
    expect(resumer(progressionVide())).toEqual({ cartes: 0, quiz: 0, jours: 0, dates: 0, textes: 0, controles: 0 });
    expect(resumer({ ...progressionVide(), bac: { textes: { t1: 'maitrise', t2: 'en-cours' } } }).textes).toBe(2);
  });

  it('refuse ce qui n’est pas du JSON', () => {
    const lu = lireSauvegarde('pas du json {');
    expect(lu).toEqual({ ok: false, erreur: expect.stringContaining('ne se lit pas') });
  });

  it('refuse un JSON qui n’est pas une sauvegarde', () => {
    for (const texte of ['[]', '42', '"texte"', 'null', '{"nom":"autre chose"}', '{"version":1}']) {
      const lu = lireSauvegarde(texte);
      expect(lu.ok, texte).toBe(false);
    }
  });

  it('accepte une copie brute du stockage, sans la marque', () => {
    const lu = lireSauvegarde(JSON.stringify(exemple()));
    expect(lu.ok).toBe(true);
    if (lu.ok) expect(lu.exporteLe).toBeNull();
  });

  it('refuse une sauvegarde d’une version plus récente de l’appli', () => {
    const lu = lireSauvegarde(JSON.stringify({ ...exemple(), format: FORMAT_SAUVEGARDE, version: VERSION_PROGRESSION + 1 }));
    expect(lu).toEqual({ ok: false, erreur: expect.stringContaining('plus récente') });
  });

  it('écarte les entrées abîmées sans refuser tout le fichier', () => {
    const brut = {
      format: FORMAT_SAUVEGARDE,
      version: 1,
      exporteLe: 'pas une date',
      cartes: { ok: { boite: 2, prochaine: 20_000, historique: 'S' }, abimee: { boite: 9 } },
      reglages: { theme: 'violet', dates: [{ id: 'x', nom: 'Bac', date: '2027-06-15' }, { nom: 'sans id' }] },
    };
    const lu = lireSauvegarde(JSON.stringify(brut));
    expect(lu.ok).toBe(true);
    if (!lu.ok) return;
    expect(Object.keys(lu.progression.cartes)).toEqual(['ok']);
    expect(lu.progression.reglages.theme).toBe('systeme');
    expect(lu.progression.reglages.dates).toHaveLength(1);
    expect(lu.exporteLe).toBeNull();
  });
});

describe('réinitialisation', () => {
  it('efface cartes, quiz, mini-contrôles, activité, reprise et recherches, mais garde les réglages', () => {
    const p = exemple();
    const r = progressionReinitialisee(p);
    expect(r.cartes).toEqual({});
    expect(r.quiz).toEqual({});
    expect(r.controles).toEqual([]);
    expect(r.activite).toEqual({});
    expect(r.reprise).toBeNull();
    expect(r.recherches).toEqual([]);
    expect(r.reglages).toEqual(p.reglages);
    expect(r.reglages.dates).not.toBe(p.reglages.dates);
  });
});

describe('dates du compte à rebours', () => {
  it('vérifie le nom et la date', () => {
    expect(verifierDate('Contrôle de maths', '2027-01-15')).toEqual({});
    expect(verifierDate('   ', '2027-01-15').nom).toBeDefined();
    expect(verifierDate('x'.repeat(61), '2027-01-15').nom).toBeDefined();
    expect(verifierDate('Bac', '').date).toBeDefined();
    expect(verifierDate('Bac', '2027-02-30').date).toBeDefined();
  });

  it('reconnaît les dates qui existent', () => {
    expect(['2028-02-29', '2027-12-31', '2000-01-01'].every(dateValide)).toBe(true);
    expect(['2027-02-29', '2027-13-01', '27-01-01', '0202-06-15', '2027-1-5', ''].some(dateValide)).toBe(false);
  });

  it('ajoute, modifie et supprime une date', () => {
    let dates = enregistrerDate([], { id: 'a', nom: '  Contrôle  ', date: '2027-01-15' });
    expect(dates).toEqual([{ id: 'a', nom: 'Contrôle', date: '2027-01-15' }]);
    dates = enregistrerDate(dates, { id: 'b', nom: 'Bac blanc', date: '2027-03-02' });
    dates = enregistrerDate(dates, { id: 'a', nom: 'Contrôle d’histoire', date: '2027-01-16' });
    expect(dates).toEqual([
      { id: 'a', nom: 'Contrôle d’histoire', date: '2027-01-16' },
      { id: 'b', nom: 'Bac blanc', date: '2027-03-02' },
    ]);
    expect(supprimerDate(dates, 'a')).toEqual([{ id: 'b', nom: 'Bac blanc', date: '2027-03-02' }]);
  });

  it('range les dates à venir d’abord, puis les dates passées', () => {
    const aujourdhui = isoVersJour('2026-12-08');
    const dates = [
      { id: '1', nom: 'Passée il y a longtemps', date: '2026-10-01' },
      { id: '2', nom: 'Dans un mois', date: '2027-01-08' },
      { id: '3', nom: 'Hier', date: '2026-12-07' },
      { id: '4', nom: 'Aujourd’hui', date: '2026-12-08' },
    ];
    const rangees = rangerDates(dates, aujourdhui);
    expect(rangees.map((d) => d.id)).toEqual(['4', '2', '3', '1']);
    expect(rangees.map((d) => d.ecart)).toEqual([0, 31, -1, -68]);
  });

  it('fabrique des identifiants différents', () => {
    const ids = new Set(Array.from({ length: 50 }, nouvelIdDate));
    expect(ids.size).toBe(50);
  });
});
