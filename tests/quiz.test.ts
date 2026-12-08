import { describe, expect, it } from 'vitest';
import { progressionVide } from '../app/src/etat/progression';
import {
  choisirQuestions,
  compterQuestion,
  dernierScore,
  enregistrerScore,
  meilleurScore,
  melanger,
  ordreDesChoix,
  pourcentage,
  SCORES_GARDES,
  type QuestionRef,
} from '../app/src/etat/quiz';

/** Suite pseudo-aléatoire reproductible. */
function graine(depart: number) {
  let x = depart;
  return () => {
    x = (x * 1_103_515_245 + 12_345) % 2 ** 31;
    return x / 2 ** 31;
  };
}

const pool: QuestionRef[] = Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, cle: 'maths/premiere-a', matiere: 'maths' }));

describe('tirage', () => {
  it('mélange sans perdre ni dupliquer, et sans toucher à la liste reçue', () => {
    const avant = pool.map((q) => q.id);
    const m = melanger(pool, graine(1));
    expect(m.map((q) => q.id).sort()).toEqual([...avant].sort());
    expect(pool.map((q) => q.id)).toEqual(avant);
  });

  it('tire le nombre demandé, ou tout sans nombre', () => {
    expect(choisirQuestions(pool, 5, graine(2))).toHaveLength(5);
    expect(new Set(choisirQuestions(pool, 5, graine(2)).map((q) => q.id)).size).toBe(5);
    expect(choisirQuestions(pool, undefined, graine(3))).toHaveLength(12);
    expect(choisirQuestions(pool, 40, graine(3))).toHaveLength(12);
  });

  it('mélange l’ordre des réponses (une permutation des quatre indices)', () => {
    const ordres = Array.from({ length: 20 }, (_, i) => ordreDesChoix(4, graine(i + 10)));
    for (const o of ordres) expect([...o].sort()).toEqual([0, 1, 2, 3]);
    // Sur vingt tentatives, la bonne réponse ne reste pas toujours à la même place.
    expect(new Set(ordres.map((o) => o.indexOf(0))).size).toBeGreaterThan(1);
  });
});

describe('scores', () => {
  it('enregistre, garde un nombre limité et calcule meilleur et dernier score', () => {
    let p = progressionVide();
    p = enregistrerScore(p, 'maths/premiere-a', 3, 5, 100);
    p = enregistrerScore(p, 'maths/premiere-a', 8, 10, 101);
    p = enregistrerScore(p, 'maths/premiere-a', 4, 5, 102);
    const scores = p.quiz['maths/premiere-a'];
    expect(dernierScore(scores)).toEqual({ jour: 102, score: 4, total: 5 });
    // 8/10 et 4/5 font 80 % : on garde celui qui porte sur le plus de questions.
    expect(meilleurScore(scores)).toEqual({ jour: 101, score: 8, total: 10 });
    expect(pourcentage({ score: 2, total: 3 })).toBe(67);
    expect(enregistrerScore(p, 'x', 0, 0, 1)).toBe(p);
    for (let i = 0; i < SCORES_GARDES + 5; i++) p = enregistrerScore(p, 'melange', 1, 2, 200 + i);
    expect(p.quiz.melange).toHaveLength(SCORES_GARDES);
    expect(p.quiz.melange[0].jour).toBe(205);
  });

  it('compte les questions dans l’activité du jour sans toucher aux cartes', () => {
    let p = progressionVide();
    p = { ...p, activite: { 50: { cartes: 4, nouvelles: 2, questions: 1 } } };
    p = compterQuestion(compterQuestion(p, 50), 51);
    expect(p.activite[50]).toEqual({ cartes: 4, nouvelles: 2, questions: 2 });
    expect(p.activite[51]).toEqual({ cartes: 0, nouvelles: 0, questions: 1 });
  });
});
