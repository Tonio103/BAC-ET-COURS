import { describe, expect, it } from 'vitest';
import type { EtatCarte } from '../app/src/etat/leitner';
import { chapitresARetravailler } from '../app/src/etat/retravailler';

const J = 20_000;
const vue = (derniere: 'r' | 's'): EtatCarte => ({ boite: 1, prochaine: J, historique: `${J - 2}s${J - 1}${derniere}` });
const chapitre = (cle: string, ids: string[]) => ({ cle, cartes: ids.map((id) => ({ id, type: 'notion' as const })) });

describe('chapitresARetravailler', () => {
  const chapitres = [
    chapitre('maths/premiere-a', ['a1', 'a2', 'a3', 'a4']),
    chapitre('maths/premiere-b', ['b1', 'b2', 'b3']),
    chapitre('maths/premiere-c', ['c1', 'c2']),
    chapitre('maths/premiere-d', ['d1', 'd2', 'd3']),
  ];
  const cartes = {
    // a : 2 ratées sur 4 vues (50 %)
    a1: vue('r'),
    a2: vue('r'),
    a3: vue('s'),
    a4: vue('s'),
    // b : 1 ratée sur 3 (33 %)
    b1: vue('r'),
    b2: vue('s'),
    b3: vue('s'),
    // c : 2 ratées sur 2, mais trop peu de cartes vues pour juger
    c1: vue('r'),
    c2: vue('r'),
    // d : aucune ratée
    d1: vue('s'),
    d2: vue('s'),
    d3: vue('s'),
  };

  it('retient les cartes souvent ratées et les quiz sous 60 %, du plus faible au moins faible', () => {
    const quiz = {
      'maths/premiere-d': [{ jour: J, score: 4, total: 10 }],
      'maths/premiere-b': [{ jour: J, score: 9, total: 10 }],
    };
    expect(chapitresARetravailler(chapitres, { cartes, quiz })).toEqual([
      { cle: 'maths/premiere-d', quiz: 40, ratees: null, controle: null },
      { cle: 'maths/premiere-a', quiz: null, ratees: 50, controle: null },
      { cle: 'maths/premiere-b', quiz: null, ratees: 33, controle: null },
    ]);
  });

  it('retient un chapitre dont le dernier mini-contrôle est sous 10 / 20', () => {
    const note = (cle: string, points: number, total: number, chapitres = [cle]) => ({ jour: J, cle, chapitres, points, total });
    const controles = [
      note('maths/premiere-c', 3, 20),
      note('maths/premiere-c', 9, 20), // la dernière note compte : 9 / 20
      note('maths/premiere-d', 4, 20),
      note('maths/premiere-d', 15, 20), // remontée : plus à retravailler
      note('matiere:maths', 2, 20, ['maths/premiere-d']), // contrôle de toute la matière : ne juge pas un chapitre
    ];
    const r = chapitresARetravailler(chapitres, { cartes: {}, quiz: {}, controles });
    expect(r).toEqual([{ cle: 'maths/premiere-c', quiz: null, ratees: null, controle: 9 }]);
  });

  it('s’arrête au maximum demandé', () => {
    expect(chapitresARetravailler(chapitres, { cartes, quiz: {} }, 1).map((c) => c.cle)).toEqual(['maths/premiere-a']);
  });
});
