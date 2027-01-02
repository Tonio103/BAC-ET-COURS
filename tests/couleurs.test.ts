import { describe, expect, it } from 'vitest';
import { contraste, couleursMatiere, FONDS, luminance } from '../app/src/partage/couleurs';

// Couleurs très claires, très sombres et saturées : toutes doivent donner des variantes lisibles.
const ECHANTILLON = ['#C2410C', '#6D28D9', '#000000', '#FFFFFF', '#FDE047', '#1E3A8A', '#22C55E', '#808080', '#0E7490'];

describe('couleurs', () => {
  it('calcule les contrastes WCAG', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contraste('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(luminance('#FFFFFF')).toBe(1);
  });

  it('garde les textes lisibles sur les lueurs du haut des pages', () => {
    for (const theme of ['clair', 'sombre'] as const) {
      const { texte, discret, lueurs } = FONDS[theme];
      for (const lueur of lueurs) {
        expect(contraste(texte, lueur)).toBeGreaterThanOrEqual(7);
        expect(contraste(discret, lueur)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  for (const couleur of ECHANTILLON) {
    it(`rend ${couleur} lisible dans les deux thèmes`, () => {
      const variantes = couleursMatiere(couleur);
      for (const theme of ['clair', 'sombre'] as const) {
        const v = variantes[theme];
        const { page, surface, texte, discret, lueurs } = FONDS[theme];
        for (const fond of [page, surface, v.teinte, ...lueurs, v.lueur]) {
          expect(contraste(v.trait, fond)).toBeGreaterThanOrEqual(3);
          expect(contraste(v.texte, fond)).toBeGreaterThanOrEqual(4.5);
        }
        for (const fond of [v.teinte, v.lueur]) {
          expect(contraste(texte, fond)).toBeGreaterThanOrEqual(4.5);
          expect(contraste(discret, fond)).toBeGreaterThanOrEqual(4.5);
        }
        expect(contraste(v.surBandeau, v.bandeau)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
