import { describe, expect, it } from 'vitest';
import {
  analyserReponse,
  chercherCles,
  clesDe,
  fusionner,
  motsFrequents,
  latexEnTexte,
  motsProches,
  signatureDe,
  sourceEnTexte,
} from '../app/src/partage/correcteur';

const resultat = (source: string, reponse: string, consigne = '') => chercherCles(clesDe(source, consigne), analyserReponse(reponse));
const present = (source: string, reponse: string, consigne = '') => resultat(source, reponse, consigne).present;

describe('texte des formules', () => {
  it('écrit une formule LaTeX en texte', () => {
    expect(latexEnTexte('\\text{Cu}^{2+}(\\text{aq}) + 2\\text{e}^-')).toBe('Cu^2+(aq) + 2e^-');
    expect(latexEnTexte('1{,}60 \\times 10^{-19}\\ \\text{J}')).toBe('1,60 × 10^-19 J');
    expect(latexEnTexte('x_0 = \\dfrac{-b}{2a}')).toBe('x_0 = (-b)/(2a)');
    expect(latexEnTexte('E = h\\nu')).toBe('E = h nu');
  });

  it('retire le Markdown et garde les formules à part', () => {
    const { texte, formules } = sourceEnTexte('Le **==stabilo==** et $n = c \\times V$');
    expect(texte).toContain('Le stabilo et');
    expect(formules).toEqual(['n = c × V']);
  });

  it('compare les formules sans espaces, parenthèses ni états physiques', () => {
    expect(signatureDe(latexEnTexte('\\text{Cu}^{2+}(\\text{aq}) + 2\\text{e}^- = \\text{Cu}(\\text{s})'))).toBe('cu2++2e-=cu');
    expect(signatureDe('Cu2+ + 2e- = Cu')).toBe('cu2++2e-=cu');
    expect(signatureDe('E = hν')).toBe(signatureDe(latexEnTexte('E = h\\nu')));
    expect(signatureDe('x² → y')).toBe('x2=y');
  });
});

describe('mots de même famille', () => {
  it('reconnaît les formes d’un même mot', () => {
    for (const [a, b] of [
      ['capte', 'capter'],
      ['cede', 'ceder'],
      ['cedent', 'cede'],
      ['electrons', 'electron'],
      ['oxydant', 'oxydation'],
      ['chimique', 'chimie'],
      ['democratie', 'democratique'],
      ['athenienne', 'athenes'],
      ['gouvernement', 'gouverner'],
      ['loves', 'loving'],
    ]) {
      expect(motsProches(a, b), `${a} / ${b}`).toBe(true);
    }
  });

  it('ne confond pas des mots différents', () => {
    for (const [a, b] of [
      ['force', 'forme'],
      ['loi', 'loin'],
      ['capter', 'capable'],
      ['oxydant', 'oxygene'],
      ['cr2o7', 'cr3'],
    ]) {
      expect(motsProches(a, b), `${a} / ${b}`).toBe(false);
    }
  });
});

describe('clés d’un élément attendu', () => {
  it('garde les mots utiles, sans mots vides ni doublons', () => {
    expect(clesDe('L’oxydant, une espèce chimique capable de capter un ou plusieurs électrons')).toEqual([
      'oxydant',
      'espèce',
      'chimique',
      'capter',
      'électrons',
    ]);
  });

  it('ne cherche pas l’étiquette placée en tête', () => {
    expect(clesDe('Oxydant : espèce chimique capable de capter un ou plusieurs électrons')).toEqual([
      'espèce',
      'chimique',
      'capter',
      'électrons',
    ]);
    expect(clesDe('Unité : mol')).toEqual(['mol']);
  });

  it('laisse de côté les mots de la consigne, sauf s’il ne reste rien', () => {
    const consigne = 'Définis un oxydant et un réducteur.';
    expect(clesDe('Oxydant : espèce chimique capable de capter un ou plusieurs électrons', consigne)).not.toContain('oxydant');
    expect(clesDe('Un oxydant', consigne)).toEqual(['oxydant']);
  });

  it('retient les valeurs qui comptent et les formules', () => {
    const cles = clesDe('$n(\\text{S}_2\\text{O}_3^{2-})_{\\text{consommé}} = 2 \\times x = 0{,}20$ mol');
    expect(cles).toContain('#0,20');
    expect(cles).not.toContain('#2');
    expect(cles.some((c) => c.startsWith('$'))).toBe(true);
    expect(clesDe('Novembre 1815 : la Sainte-Alliance avec le Royaume-Uni')).toContain('#1815');
  });
});

describe('recherche dans la réponse', () => {
  it('trouve un élément dit avec d’autres mots de la même famille', () => {
    const consigne = 'Définis un oxydant et un réducteur.';
    const oxydant = 'Oxydant : espèce chimique capable de capter un ou plusieurs électrons';
    const reducteur = 'Réducteur : espèce chimique capable de céder un ou plusieurs électrons';
    const reponse = 'L’oxydant est une espèce qui capte des électrons ; le réducteur en cède.';
    expect(present(oxydant, reponse, consigne)).toBe(true);
    expect(present(reducteur, reponse, consigne)).toBe(true);
    expect(present(reducteur, 'Un oxydant capte des électrons.', consigne)).toBe(false);
    expect(resultat(oxydant, 'Un oxydant, c’est un oxydant.', consigne).etat).toBe('absent');
  });

  it('laisse l’élève trancher quand une partie seulement est là', () => {
    const oxydant = 'Oxydant : espèce chimique capable de capter un ou plusieurs électrons';
    expect(resultat(oxydant, 'Un oxydant capte des électrons.').etat).toBe('partiel');
    // Un seul mot à chercher ne suffit pas à trancher.
    expect(resultat('Dans le milieu', 'Elle se propage dans le milieu.').etat).toBe('partiel');
  });

  it('compte moitié les mots très courants du chapitre', () => {
    const attendus = Array.from({ length: 10 }, (_, i) => `Une espèce chimique numéro ${i} : ${['ion', 'atome', 'molécule'][i % 3]}`);
    const frequents = motsFrequents(attendus);
    expect(frequents.has('espec')).toBe(true);
    const cles = clesDe('Oxydant : espèce chimique capable de capter un ou plusieurs électrons', 'Définis un oxydant.', frequents);
    expect(cles).toEqual(['~espèce', '~chimique', 'capter', 'électrons']);
    expect(chercherCles(cles, analyserReponse('Un oxydant capte des électrons.')).present).toBe(true);
  });

  it('exige les valeurs : une date exacte, une décimale arrondie', () => {
    expect(present('En 1789, la prise de la Bastille', 'La Bastille est prise en 1789')).toBe(true);
    expect(present('En 1789, la prise de la Bastille', 'La Bastille est prise en 1790')).toBe(false);
    expect(present('$n = 0{,}20$ mol', 'n = 0,2 mol')).toBe(true);
    expect(present('$n = 0{,}20$ mol', 'n = 0.2 mol')).toBe(true);
    expect(present('$1{,}60 \\times 10^{-19}$ J', '1,6 x 10^-19 J')).toBe(true);
    expect(present('$1{,}60 \\times 10^{-19}$ J', '1,6e-19 J')).toBe(true);
    expect(present('$1{,}60 \\times 10^{-19}$ J', '1,6 x 10^-18 J')).toBe(false);
  });

  it('reconnaît une formule écrite autrement', () => {
    const demi = '$\\text{Cu}^{2+}(\\text{aq}) + 2\\text{e}^- = \\text{Cu}(\\text{s})$';
    expect(present(demi, 'Cu2+ + 2e- = Cu')).toBe(true);
    expect(present(demi, 'Cu²⁺ + 2 e⁻ → Cu')).toBe(true);
    expect(present(demi, 'Cu = Cu2+ + 2e-')).toBe(false);
    expect(present('$x_0 = \\dfrac{-b}{2a}$', 'x0 = -b/(2a)')).toBe(true);
    expect(present('$x_0 = \\dfrac{-b}{2a}$', '-b/2a')).toBe(true);
    expect(present('$E = h\\nu$', 'E = hν')).toBe(true);
  });

  it('demande plus de la moitié des mots d’un élément', () => {
    const periclès = 'La démocratie athénienne.';
    expect(present(periclès, 'Il incarne la démocratie à Athènes.')).toBe(true);
    expect(present(periclès, 'Un roi de Sparte.')).toBe(false);
    expect(present(periclès, '')).toBe(false);
  });

  it('donne les passages retrouvés, pour les surligner', () => {
    const reponse = 'Le réducteur cède des électrons.';
    const r = chercherCles(clesDe('Le réducteur, une espèce capable de céder des électrons'), analyserReponse(reponse));
    const lus = r.passages.map(([d, f]) => reponse.slice(d, f));
    expect(lus).toEqual(['réducteur', 'cède', 'électrons']);
    expect(r.trouvees).toEqual(['réducteur', 'céder', 'électrons']);
    expect(r.manquantes).toEqual(['espèce']);
  });

  it('réunit les passages qui se chevauchent', () => {
    expect(
      fusionner([
        [5, 9],
        [0, 3],
        [8, 12],
      ]),
    ).toEqual([
      [0, 3],
      [5, 12],
    ]);
  });
});
