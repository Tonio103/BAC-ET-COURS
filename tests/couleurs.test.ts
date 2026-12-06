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

  for (const couleur of ECHANTILLON) {
    it(`rend ${couleur} lisible dans les deux thèmes`, () => {
      const variantes = couleursMatiere(couleur);
      for (const theme of ['clair', 'sombre'] as const) {
        const v = variantes[theme];
        const { page, surface, texte, discret } = FONDS[theme];
        for (const fond of [page, surface, v.teinte]) {
          expect(contraste(v.trait, fond)).toBeGreaterThanOrEqual(3);
          expect(contraste(v.texte, fond)).toBeGreaterThanOrEqual(4.5);
        }
        expect(contraste(texte, v.teinte)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(discret, v.teinte)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(v.surBandeau, v.bandeau)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
