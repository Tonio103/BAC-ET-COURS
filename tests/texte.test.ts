import { describe, expect, it } from 'vitest';
import {
  ancreDeTitre,
  creerAttributeurAncres,
  normaliser,
  pluriel,
  sansAccents,
  sansNumerotation,
  slug,
} from '../app/src/partage/texte';

describe('texte', () => {
  it('retire accents et ligatures', () => {
    expect(sansAccents('Révolution française')).toBe('Revolution francaise');
    expect(sansAccents('Œuvre, cœur, ex æquo')).toBe('OEuvre, coeur, ex aequo');
    expect(normaliser('ÉTÉ À Noël')).toBe('ete a noel');
  });

  it('fabrique des slugs sans accents', () => {
    expect(slug('L’Europe en 1789')).toBe('l-europe-en-1789');
    expect(slug('  Les « Lumières » ! ')).toBe('les-lumieres');
    expect(slug('???')).toBe('section');
  });

  it('retire la numérotation de plan mais pas les années', () => {
    expect(sansNumerotation('I. La Révolution')).toBe('La Révolution');
    expect(sansNumerotation('II - Les causes')).toBe('Les causes');
    expect(sansNumerotation('A. Les causes')).toBe('Les causes');
    expect(sansNumerotation('b) Un exemple')).toBe('Un exemple');
    expect(sansNumerotation('1. Définitions')).toBe('Définitions');
    expect(sansNumerotation('1.2 Propriétés')).toBe('Propriétés');
    expect(sansNumerotation('Partie 2 : La guerre')).toBe('La guerre');
    expect(sansNumerotation('1789 : la prise de la Bastille')).toBe('1789 : la prise de la Bastille');
    expect(sansNumerotation('Vive la République')).toBe('Vive la République');
    expect(sansNumerotation('I.')).toBe('I.');
  });

  it('dérive des ancres stables et uniques', () => {
    expect(ancreDeTitre('I. La Révolution de 1789')).toBe('la-revolution-de-1789');
    const attribuer = creerAttributeurAncres();
    expect(attribuer('A. Conclusion')).toBe('conclusion');
    expect(attribuer('B. Conclusion')).toBe('conclusion-2');
    expect(attribuer('Conclusion')).toBe('conclusion-3');
  });

  it('accorde au pluriel à la française', () => {
    expect(pluriel(0, 'carte')).toBe('0 carte');
    expect(pluriel(1, 'carte')).toBe('1 carte');
    expect(pluriel(2, 'carte')).toBe('2 cartes');
    expect(pluriel(3, 'travail', 'travaux')).toBe('3 travaux');
    expect(pluriel(1500, 'carte')).toMatch(/^1\s500 cartes$/);
  });
});
