import { describe, expect, it } from 'vitest';
import type { CarteRef, EtatCarte } from '../app/src/etat/leitner';
import { progressionVide, type Progression } from '../app/src/etat/progression';
import { annulerReponse, appliquerReponse, bilan, choisirCartes, formaterDuree, nouvellesRestantes } from '../app/src/etat/session';

const J = 20_000;
const carte = (id: string, matiere = 'maths', cle = 'maths/premiere-suites'): CarteRef => ({ id, cle, matiere });
const etat = (boite: EtatCarte['boite'], prochaine: number, historique = ''): EtatCarte => ({ boite, prochaine, historique });

function progression(cartes: Record<string, EtatCarte>, modif: Partial<Progression> = {}): Progression {
  return { ...progressionVide(), cartes, ...modif };
}

describe('choisirCartes', () => {
  const cartes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => carte(id));
  const p = progression({
    a: etat(3, J + 2, `${J - 5}s`), // pas encore à revoir
    b: etat(1, J - 3, `${J - 4}r`), // en retard de 3 jours
    c: etat(2, J, `${J - 3}s`), // à revoir aujourd'hui
    d: etat(5, J + 20, `${J - 10}s${J - 9}r${J - 2}s`),
    // e et f : jamais vues
  });

  it('jour : en retard d’abord, puis les nouvelles jusqu’à la limite', () => {
    const limite1 = { ...p, reglages: { ...p.reglages, nouvellesParJour: 1 } };
    expect(choisirCartes('jour', cartes, limite1, J).map((c) => c.id)).toEqual(['b', 'c', 'e']);
    // Une nouvelle carte déjà découverte aujourd'hui compte dans la limite.
    const dejaUne = { ...limite1, activite: { [J]: { cartes: 1, nouvelles: 1, questions: 0 } } };
    expect(nouvellesRestantes(dejaUne, J)).toBe(0);
    expect(choisirCartes('jour', cartes, dejaUne, J).map((c) => c.id)).toEqual(['b', 'c']);
  });

  it('tout : toutes les cartes, dans l’ordre du cours', () => {
    expect(choisirCartes('tout', cartes, p, J).map((c) => c.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('ratees : la dernière réponse est « Raté »', () => {
    expect(choisirCartes('ratees', cartes, p, J).map((c) => c.id)).toEqual(['b']);
  });

  it('libre : à revoir, jamais vues, puis des boîtes basses aux hautes, jusqu’au nombre demandé', () => {
    expect(choisirCartes('libre', cartes, p, J).map((c) => c.id)).toEqual(['b', 'c', 'e', 'f', 'a', 'd']);
    expect(choisirCartes('libre', cartes, p, J, 3).map((c) => c.id)).toEqual(['b', 'c', 'e']);
  });
});

describe('appliquerReponse et annulerReponse', () => {
  it('une carte nouvelle entre en boîte 1 et compte comme nouvelle', () => {
    const { progression: apres, annulation } = appliquerReponse(progressionVide(), 'x', 'su', J);
    expect(apres.cartes.x).toEqual({ boite: 1, prochaine: J + 1, historique: `${J}s` });
    expect(apres.activite[J]).toEqual({ cartes: 1, nouvelles: 1, questions: 0 });
    const annulee = annulerReponse(apres, annulation);
    expect(annulee.cartes.x).toBeUndefined();
    expect(annulee.activite[J]).toBeUndefined();
  });

  it('une carte déjà vue retrouve son état, sans effacer le reste de l’activité', () => {
    const avant = progression({ y: etat(2, J, `${J - 3}s`) }, { activite: { [J]: { cartes: 4, nouvelles: 2, questions: 0 } } });
    const { progression: apres, annulation } = appliquerReponse(avant, 'y', 'su', J);
    expect(apres.cartes.y.boite).toBe(3);
    expect(apres.activite[J]).toEqual({ cartes: 5, nouvelles: 2, questions: 0 });
    // Entre-temps, trois questions de quiz dans un autre onglet.
    const entreTemps = { ...apres, activite: { [J]: { ...apres.activite[J], questions: 3 } } };
    const annulee = annulerReponse(entreTemps, annulation);
    expect(annulee.cartes.y).toEqual(etat(2, J, `${J - 3}s`));
    expect(annulee.activite[J]).toEqual({ cartes: 4, nouvelles: 2, questions: 3 });
  });
});

describe('bilan et durée', () => {
  it('compte les réponses', () => {
    expect(bilan(['su', 'rate', 'su', 'difficile'])).toEqual({ rate: 1, difficile: 1, su: 2 });
  });

  it('écrit la durée', () => {
    expect(formaterDuree(45_400)).toBe('45 s');
    expect(formaterDuree(245_000)).toBe('4 min 05 s');
    expect(formaterDuree(120_000)).toBe('2 min');
  });
});
