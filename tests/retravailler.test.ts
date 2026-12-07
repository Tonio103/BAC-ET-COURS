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
      { cle: 'maths/premiere-d', quiz: 40, ratees: null },
      { cle: 'maths/premiere-a', quiz: null, ratees: 50 },
      { cle: 'maths/premiere-b', quiz: null, ratees: 33 },
    ]);
  });

  it('s’arrête au maximum demandé', () => {
    expect(chapitresARetravailler(chapitres, { cartes, quiz: {} }, 1).map((c) => c.cle)).toEqual(['maths/premiere-a']);
  });
});
