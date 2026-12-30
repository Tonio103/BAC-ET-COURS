import { describe, expect, it } from 'vitest';
import { enTeteReduit, positionDefilement, SEUIL_AGRANDIR, SEUIL_REDUIRE_MIN } from '../app/src/outils/defilement';

describe('en-tête qui se réduit', () => {
  it('ne tremble pas : l’écart entre les deux seuils dépasse ce que l’en-tête perd en se réduisant', () => {
    // En-tête de chapitre : 159 px ouvert, 99 px réduit (60 px de moins, compensés par le navigateur).
    const ouvert = 159;
    const perte = 60;
    let reduit = false;
    let y = ouvert + 1;
    reduit = enTeteReduit(reduit, y, ouvert);
    expect(reduit).toBe(true);
    y -= perte; // le navigateur remonte la page d'autant
    expect(enTeteReduit(reduit, y, ouvert)).toBe(true);
    // Retour vers le haut : l'en-tête rouvert redescend la page de 60 px, sans se réduire à nouveau.
    y = SEUIL_AGRANDIR - 1;
    reduit = enTeteReduit(reduit, y, ouvert);
    expect(reduit).toBe(false);
    expect(enTeteReduit(reduit, y + perte, ouvert)).toBe(false);
  });

  it('se réduit au-delà d’un seuil minimal pour un en-tête bas', () => {
    expect(enTeteReduit(false, SEUIL_REDUIRE_MIN, 0)).toBe(false);
    expect(enTeteReduit(false, SEUIL_REDUIRE_MIN + 1, 0)).toBe(true);
    expect(enTeteReduit(true, SEUIL_AGRANDIR, 61)).toBe(false);
  });
});

describe('tableaux et formules qui défilent de côté', () => {
  it('dit où en est le défilement', () => {
    expect(positionDefilement(0, 300, 300)).toBe('aucun');
    expect(positionDefilement(0, 300, 300.5)).toBe('aucun');
    expect(positionDefilement(0, 300, 500)).toBe('debut');
    expect(positionDefilement(100, 300, 500)).toBe('milieu');
    expect(positionDefilement(200, 300, 500)).toBe('fin');
    expect(positionDefilement(199.5, 300, 500)).toBe('fin');
  });
});
