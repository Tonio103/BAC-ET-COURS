import { describe, expect, it } from 'vitest';
import { isoVersJour, jourDeLaSemaine } from '../app/src/etat/jour';
import { bilan, calendrier, cartesDeLaSemaine, libelleNiveau, lundiDe, niveauActivite } from '../app/src/etat/progres';

const jeudi = isoVersJour('2026-12-10');
const lundi = isoVersJour('2026-12-07');
const act = (cartes: number, questions = 0) => ({ cartes, nouvelles: 0, questions });

describe('écran Progrès', () => {
  it('trouve le lundi de la semaine', () => {
    expect(lundiDe(jeudi)).toBe(lundi);
    expect(lundiDe(lundi)).toBe(lundi);
    expect(lundiDe(isoVersJour('2026-12-13'))).toBe(lundi); // dimanche
  });

  it('compte les cartes de la semaine en cours, depuis lundi', () => {
    const activite = { [lundi - 1]: act(50), [lundi]: act(10), [jeudi]: act(5, 3) };
    expect(cartesDeLaSemaine(activite, jeudi)).toBe(15);
  });

  it('range l’activité en quatre niveaux', () => {
    expect([0, 1, 9, 10, 24, 25, 49, 50, 300].map(niveauActivite)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect([0, 1, 2, 3, 4].map((n) => libelleNiveau(n as 0))).toEqual(['0', '1 à 9', '10 à 24', '25 à 49', '50 et plus']);
  });

  it('dessine douze semaines du lundi au dimanche, sans les jours à venir', () => {
    const activite = { [jeudi]: act(30, 2), [lundi - 80]: act(4) };
    const cal = calendrier(activite, jeudi);
    expect(cal).toHaveLength(12);
    expect(cal.every((s) => s.length === 7)).toBe(true);
    expect(jourDeLaSemaine(cal[0][0].jour)).toBe(0);
    expect(cal[11][0].jour).toBe(lundi);
    const aujourdhui = cal[11][3];
    expect(aujourdhui).toMatchObject({ jour: jeudi, cartes: 30, questions: 2, niveau: 3, futur: false });
    expect(cal[11][4].futur).toBe(true);
    expect(cal[0][0].jour).toBe(lundi - 77);
    expect(bilan(cal)).toEqual({ jours: 1, cartes: 30, questions: 2 });
  });
});
