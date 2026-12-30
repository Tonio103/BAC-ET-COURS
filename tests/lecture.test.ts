import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  avecPosition,
  CLE_LECTURE,
  effacerPositions,
  nettoyerPositions,
  noterPosition,
  oublierPosition,
  partieCourante,
  positionDe,
  sansPosition,
  type Positions,
} from '../app/src/etat/lecture';

/** localStorage minimal pour les tests (l'environnement de Vitest est Node). */
function stockageFactice(refuser = false) {
  const valeurs = new Map<string, string>();
  return {
    valeurs,
    getItem: (k: string) => {
      if (refuser) throw new Error('refusé');
      return valeurs.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (refuser) throw new Error('refusé');
      valeurs.set(k, v);
    },
    removeItem: (k: string) => {
      if (refuser) throw new Error('refusé');
      valeurs.delete(k);
    },
  };
}

describe('repères de lecture', () => {
  it('ne garde que les repères bien formés', () => {
    expect(nettoyerPositions(null)).toEqual({});
    expect(nettoyerPositions([1, 2])).toEqual({});
    expect(
      nettoyerPositions({
        'histoire-geo/premiere-x#cours': { ancre: 'les-causes', titre: 'II. Les causes', quand: 10 },
        'histoire-geo/premiere-x#cartes': { ancre: 'a', titre: 'A', quand: 10 },
        'histoire-geo/premiere-y#fiche': { ancre: '', titre: 'Vide', quand: 10 },
        'histoire-geo/premiere-z#cours': { ancre: 'a', titre: 'A', quand: 'hier' },
      }),
    ).toEqual({ 'histoire-geo/premiere-x#cours': { ancre: 'les-causes', titre: 'II. Les causes', quand: 10 } });
  });

  it('remplace le repère du même onglet et garde les plus récents', () => {
    let p: Positions = {};
    p = avecPosition(p, 'm/a', 'cours', { ancre: 'un', titre: 'Un', quand: 1 });
    p = avecPosition(p, 'm/a', 'fiche', { ancre: 'deux', titre: 'Deux', quand: 2 });
    p = avecPosition(p, 'm/a', 'cours', { ancre: 'trois', titre: 'Trois', quand: 3 });
    expect(Object.keys(p)).toHaveLength(2);
    expect(p['m/a#cours'].ancre).toBe('trois');
    const limite = avecPosition(p, 'm/b', 'cours', { ancre: 'x', titre: 'X', quand: 4 }, 2);
    expect(Object.keys(limite).sort()).toEqual(['m/a#cours', 'm/b#cours']);
    expect(sansPosition(limite, 'm/b', 'cours')).toEqual({ 'm/a#cours': p['m/a#cours'] });
  });

  it('trouve la partie en train d’être lue', () => {
    const titres = [
      { ancre: 'a', titre: 'I. A', haut: -900 },
      { ancre: 'b', titre: 'II. B', haut: -20 },
      { ancre: 'c', titre: 'III. C', haut: 400 },
    ];
    expect(partieCourante(titres, 160)).toEqual({ ancre: 'b', titre: 'II. B' });
    expect(partieCourante(titres, 500)).toEqual({ ancre: 'c', titre: 'III. C' });
    expect(partieCourante([{ ancre: 'a', titre: 'A', haut: 300 }], 160)).toBeNull();
    expect(partieCourante([], 160)).toBeNull();
  });

  describe('dans le stockage du navigateur', () => {
    let stockage: ReturnType<typeof stockageFactice>;
    beforeEach(() => {
      stockage = stockageFactice();
      vi.stubGlobal('localStorage', stockage);
    });
    afterEach(() => vi.unstubAllGlobals());

    it('note, relit, oublie et efface', () => {
      expect(positionDe('m/a', 'cours')).toBeNull();
      noterPosition('m/a', 'cours', 'les-causes', 'II. Les causes', 5);
      noterPosition('m/b', 'fiche', 'bilan', 'Bilan', 6);
      expect(positionDe('m/a', 'cours')).toEqual({ ancre: 'les-causes', titre: 'II. Les causes', quand: 5 });
      expect(positionDe('m/a', 'fiche')).toBeNull();
      oublierPosition('m/a', 'cours');
      expect(positionDe('m/a', 'cours')).toBeNull();
      expect(positionDe('m/b', 'fiche')?.ancre).toBe('bilan');
      effacerPositions();
      expect(stockage.valeurs.has(CLE_LECTURE)).toBe(false);
    });

    it('n’écrit pas quand la partie n’a pas changé', () => {
      noterPosition('m/a', 'cours', 'x', 'X', 1);
      noterPosition('m/a', 'cours', 'x', 'X', 2);
      expect(positionDe('m/a', 'cours')?.quand).toBe(1);
    });

    it('supporte un contenu abîmé ou un stockage refusé', () => {
      stockage.valeurs.set(CLE_LECTURE, '{pas du json');
      expect(positionDe('m/a', 'cours')).toBeNull();
      vi.stubGlobal('localStorage', stockageFactice(true));
      expect(() => noterPosition('m/a', 'cours', 'x', 'X')).not.toThrow();
      expect(positionDe('m/a', 'cours')).toBeNull();
      expect(() => effacerPositions()).not.toThrow();
    });
  });
});
