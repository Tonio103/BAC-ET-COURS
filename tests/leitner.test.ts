import { describe, expect, it } from 'vitest';
import {
  formaterEcart,
  isoVersJour,
  jourCalendaire,
  jourDe,
  jourDeLaSemaine,
  jourVersIso,
  prochainChangement,
} from '../app/src/etat/jour';
import {
  cartesDuJour,
  derniereReponse,
  estARevoir,
  estMaitrisee,
  INTERVALLES,
  lireHistorique,
  repartition,
  repondre,
  type CarteRef,
  type EtatCarte,
} from '../app/src/etat/leitner';
import { migrer, progressionVide } from '../app/src/etat/progression';

// Les dates sont construites en heure locale : les tests valent quel que soit le fuseau.
const le = (a: number, m: number, j: number, h = 12, min = 0) => new Date(a, m - 1, j, h, min);

describe('changement de jour à 4 h', () => {
  it('compte une révision de 23 h et de 3 h 59 pour le même jour', () => {
    const soir = jourDe(le(2026, 12, 6, 23, 30));
    expect(jourDe(le(2026, 12, 7, 3, 59))).toBe(soir);
    expect(jourDe(le(2026, 12, 7, 4, 0))).toBe(soir + 1);
    expect(jourVersIso(soir)).toBe('2026-12-06');
  });

  it('change de mois et d’année correctement', () => {
    expect(jourVersIso(jourDe(le(2027, 1, 1, 2)))).toBe('2026-12-31');
    expect(jourVersIso(jourDe(le(2027, 3, 1, 1)))).toBe('2027-02-28');
  });

  it('ne décale pas le jour du calendrier', () => {
    expect(jourVersIso(jourCalendaire(le(2027, 1, 1, 2)))).toBe('2027-01-01');
  });

  it('trouve le prochain 4 h', () => {
    expect(prochainChangement(le(2026, 12, 6, 23))).toEqual(le(2026, 12, 7, 4));
    expect(prochainChangement(le(2026, 12, 6, 3))).toEqual(le(2026, 12, 6, 4));
  });

  it('convertit les dates', () => {
    expect(isoVersJour(jourVersIso(20428))).toBe(20428);
    expect(jourDeLaSemaine(isoVersJour('2026-12-07'))).toBe(0); // un lundi
    expect(formaterEcart(0)).toBe('aujourd’hui');
    expect(formaterEcart(4)).toBe('dans 4 jours');
  });
});

describe('Leitner', () => {
  const J = 20000;

  it('a les intervalles du cahier des charges', () => {
    expect(INTERVALLES).toEqual({ 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 });
  });

  it('met une nouvelle carte en boîte 1 pour le lendemain, quelle que soit la réponse', () => {
    for (const r of ['su', 'difficile', 'rate'] as const) {
      expect(repondre(undefined, r, J)).toMatchObject({ boite: 1, prochaine: J + 1 });
    }
  });

  it('fait monter une carte « Su » d’une boîte, avec l’intervalle de la nouvelle boîte', () => {
    let e: EtatCarte = repondre(undefined, 'su', J);
    let jour = J + 1;
    const attendus = [
      [2, 3],
      [3, 7],
      [4, 14],
      [5, 30],
      [5, 30],
    ];
    for (const [boite, delai] of attendus) {
      e = repondre(e, 'su', jour);
      expect(e.boite).toBe(boite);
      expect(e.prochaine).toBe(jour + delai);
      jour = e.prochaine;
    }
  });

  it('garde la boîte avec « Difficile » et fait revenir la carte le lendemain', () => {
    const e = repondre({ boite: 3, prochaine: J, historique: '' }, 'difficile', J);
    expect(e).toMatchObject({ boite: 3, prochaine: J + 1 });
  });

  it('renvoie la carte en boîte 1 avec « Raté »', () => {
    expect(repondre({ boite: 5, prochaine: J, historique: '' }, 'rate', J)).toMatchObject({ boite: 1, prochaine: J + 1 });
  });

  it('ne monte pas une carte revue en avance', () => {
    const avant: EtatCarte = { boite: 3, prochaine: J + 5, historique: '' };
    expect(repondre(avant, 'su', J)).toMatchObject({ boite: 3, prochaine: J + 5 });
    expect(repondre(avant, 'rate', J)).toMatchObject({ boite: 1, prochaine: J + 1 });
  });

  it('garde un historique compact', () => {
    const e = repondre(repondre(undefined, 'su', J), 'rate', J + 1);
    expect(e.historique).toBe(`${J}s${J + 1}r`);
    expect(lireHistorique(e.historique)).toEqual([
      { jour: J, reponse: 'su' },
      { jour: J + 1, reponse: 'rate' },
    ]);
    expect(derniereReponse(e)).toBe('rate');
  });

  it('sait si une carte est à revoir ou maîtrisée', () => {
    expect(estARevoir(undefined, J)).toBe(false);
    expect(estARevoir({ boite: 2, prochaine: J, historique: '' }, J)).toBe(true);
    expect(estARevoir({ boite: 2, prochaine: J + 1, historique: '' }, J)).toBe(false);
    expect(estMaitrisee({ boite: 3, prochaine: J, historique: '' })).toBe(false);
    expect(estMaitrisee({ boite: 4, prochaine: J, historique: '' })).toBe(true);
  });

  it('ordonne les cartes du jour : retards les plus anciens, puis nouvelles jusqu’à la limite', () => {
    const cartes: CarteRef[] = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({
      id,
      cle: 'x/premiere-y',
      matiere: i < 3 ? 'histoire' : 'maths',
    }));
    const etats: Record<string, EtatCarte> = {
      a: { boite: 2, prochaine: J, historique: '' },
      b: { boite: 1, prochaine: J - 3, historique: '' },
      c: { boite: 4, prochaine: J + 2, historique: '' },
    };
    const r = cartesDuJour(cartes, etats, J, 2);
    expect(r.aRevoir.map((c) => c.id)).toEqual(['b', 'a']);
    expect(r.nouvelles.map((c) => c.id)).toEqual(['d', 'e']);
    expect(cartesDuJour(cartes, etats, J, 0).nouvelles).toEqual([]);
  });

  it('prend les nouvelles cartes à tour de rôle quand les matières sont mélangées', () => {
    const cartes: CarteRef[] = [
      { id: 'h1', cle: 'h', matiere: 'histoire' },
      { id: 'h2', cle: 'h', matiere: 'histoire' },
      { id: 'h3', cle: 'h', matiere: 'histoire' },
      { id: 'm1', cle: 'm', matiere: 'maths' },
    ];
    expect(cartesDuJour(cartes, {}, J, 3, true).nouvelles.map((c) => c.id)).toEqual(['h1', 'm1', 'h2']);
  });

  it('compte la répartition dans les boîtes', () => {
    const r = repartition(['a', 'b', 'c'], { a: { boite: 4, prochaine: J, historique: '' }, b: { boite: 1, prochaine: J, historique: '' } });
    expect(r).toEqual({ boites: [1, 0, 0, 1, 0], nouvelles: 1, maitrisees: 1, total: 3 });
  });
});

describe('migration de la progression', () => {
  it('repart d’une progression vide si les données sont illisibles', () => {
    expect(migrer(null)).toEqual(progressionVide());
    expect(migrer('texte')).toEqual(progressionVide());
  });

  it('garde ce qui est valide et remplace le reste', () => {
    const p = migrer({
      version: 1,
      cartes: { abc123: { boite: 3, prochaine: 20000, historique: '19990s' }, casse: { boite: 9 } },
      reglages: { theme: 'sombre', nouvellesParJour: -4 },
      recherches: ['a', 2, 'b'],
    });
    expect(Object.keys(p.cartes)).toEqual(['abc123']);
    expect(p.reglages.theme).toBe('sombre');
    expect(p.reglages.nouvellesParJour).toBe(20);
    expect(p.recherches).toEqual(['a', 'b']);
  });

  it('refuse une sauvegarde d’une version future', () => {
    expect(() => migrer({ version: 99 })).toThrow(/plus récente/);
  });
});
