// Couleurs : contrastes WCAG et variantes lisibles des couleurs de matière.
// Partagé entre le build (calcul des variantes) et les tests.

export type Theme = 'clair' | 'sombre';

/**
 * Fonds de l'appli. À garder synchronisés avec app/src/styles/variables.css. `lueurs` : les trois
 * lueurs du fond de page à leur plus fort (--lueur-a, -b et -c), où les textes doivent rester lisibles.
 */
export const FONDS: Record<Theme, { page: string; surface: string; texte: string; discret: string; lueurs: string[] }> = {
  clair: { page: '#F1F3F8', surface: '#FFFFFF', texte: '#15171C', discret: '#575B66', lueurs: ['#D7E0F9', '#E6DBFA', '#F9E1D2'] },
  sombre: { page: '#0F1117', surface: '#1A1D26', texte: '#EEF0F5', discret: '#A2A7B5', lueurs: ['#202B4F', '#251F3F', '#102225'] },
};

/** Part de la couleur d'une matière dans la lueur du haut de ses pages, au plus fort (réduite si besoin). */
const LUEUR_MATIERE: Record<Theme, number> = { clair: 0.13, sombre: 0.2 };

export const BLANC = '#FFFFFF';
export const ENCRE = '#141417';

export interface CouleursTheme {
  /** Traits, soulignés, anneaux, icônes : au moins 3:1 sur les fonds. */
  trait: string;
  /** Texte coloré : au moins 4,5:1 sur les fonds. */
  texte: string;
  /** Fond teinté des tuiles, sur lequel le texte normal reste lisible. */
  teinte: string;
  /** Fond du bandeau d'en-tête. */
  bandeau: string;
  /** Texte posé sur le bandeau (au moins 4,5:1). */
  surBandeau: string;
  /** Lueur du haut des pages de la matière, au plus fort (le texte normal y reste lisible). */
  lueur: string;
}

type Rgb = [number, number, number];

export function hexVersRgb(hex: string): Rgb {
  const h = hex.replace('#', '');
  const plein = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = Number.parseInt(plein, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbVersHex([r, g, b]: Rgb): string {
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function canalLineaire(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminance relative WCAG 2. */
export function luminance(hex: string): number {
  const [r, g, b] = hexVersRgb(hex);
  return 0.2126 * canalLineaire(r) + 0.7152 * canalLineaire(g) + 0.0722 * canalLineaire(b);
}

/** Rapport de contraste WCAG entre deux couleurs (de 1 à 21). */
export function contraste(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function rgbVersHsl([r, g, b]: Rgb): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
  else if (max === gg) h = (bb - rr) / d + 2;
  else h = (rr - gg) / d + 4;
  return [h / 6, s, l];
}

function hslVersRgb([h, s, l]: [number, number, number]): Rgb {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const teinte = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [teinte(h + 1 / 3) * 255, teinte(h) * 255, teinte(h - 1 / 3) * 255];
}

/** Éclaircit (delta > 0) ou assombrit (delta < 0) une couleur, en luminosité HSL. */
export function eclaircir(hex: string, delta: number): string {
  const [h, s, l] = rgbVersHsl(hexVersRgb(hex));
  return rgbVersHex(hslVersRgb([h, s, Math.min(1, Math.max(0, l + delta))]));
}

/** Mélange : proportion 1 → couleur, 0 → fond. */
export function melanger(couleur: string, fond: string, proportion: number): string {
  const a = hexVersRgb(couleur);
  const b = hexVersRgb(fond);
  return rgbVersHex([0, 1, 2].map((i) => b[i] + (a[i] - b[i]) * proportion) as Rgb);
}

/**
 * Modifie la luminosité d'une couleur jusqu'à atteindre le contraste voulu sur tous les fonds donnés.
 * Sur fonds clairs on assombrit, sur fonds sombres on éclaircit.
 */
export function ajusterContraste(hex: string, fonds: string[], ratio: number): string {
  const fondsSombres = fonds.every((f) => luminance(f) < 0.2);
  const pas = fondsSombres ? 0.01 : -0.01;
  let c = hex.toUpperCase();
  for (let i = 0; i < 100; i++) {
    if (Math.min(...fonds.map((f) => contraste(c, f))) >= ratio) return c;
    c = eclaircir(c, pas);
  }
  return fondsSombres ? BLANC : ENCRE;
}

/** Couleur de texte (blanc ou encre) la plus lisible sur un fond. */
export function texteSur(fond: string): string {
  return contraste(BLANC, fond) >= contraste(ENCRE, fond) ? BLANC : ENCRE;
}

function bandeauLisible(hex: string, theme: Theme): { bandeau: string; surBandeau: string } {
  let bandeau = hex.toUpperCase();
  if (theme === 'sombre') {
    // En sombre, toujours du texte blanc sur un bandeau assez foncé.
    for (let i = 0; i < 100 && contraste(BLANC, bandeau) < 4.5; i++) bandeau = eclaircir(bandeau, -0.01);
    return { bandeau, surBandeau: BLANC };
  }
  const meilleur = texteSur(bandeau);
  if (contraste(meilleur, bandeau) >= 4.5) return { bandeau, surBandeau: meilleur };
  for (let i = 0; i < 100 && contraste(BLANC, bandeau) < 4.5; i++) bandeau = eclaircir(bandeau, -0.01);
  return { bandeau, surBandeau: BLANC };
}

function teinteLisible(hex: string, theme: Theme): string {
  const { surface, texte, discret } = FONDS[theme];
  let proportion = theme === 'clair' ? 0.14 : 0.24;
  let teinte = melanger(hex, surface, proportion);
  while (proportion > 0.02 && (contraste(texte, teinte) < 7 || contraste(discret, teinte) < 4.5)) {
    proportion -= 0.02;
    teinte = melanger(hex, surface, proportion);
  }
  return teinte;
}

function lueurLisible(hex: string, theme: Theme): string {
  const { page, texte, discret } = FONDS[theme];
  let proportion = LUEUR_MATIERE[theme];
  let lueur = melanger(hex, page, proportion);
  while (proportion > 0.02 && (contraste(texte, lueur) < 7 || contraste(discret, lueur) < 4.5)) {
    proportion -= 0.02;
    lueur = melanger(hex, page, proportion);
  }
  return lueur;
}

/** Variantes lisibles d'une couleur de matière, pour chaque thème. */
export function couleursMatiere(hex: string): Record<Theme, CouleursTheme> {
  const resultat = {} as Record<Theme, CouleursTheme>;
  for (const theme of ['clair', 'sombre'] as const) {
    const { page, surface, lueurs } = FONDS[theme];
    const teinte = teinteLisible(hex, theme);
    const lueur = lueurLisible(hex, theme);
    // Texte et traits colorés lisibles partout : page, cartes, tuiles et lueurs du haut des pages.
    const fonds = [page, surface, teinte, ...lueurs, lueur];
    resultat[theme] = {
      trait: ajusterContraste(hex, fonds, 3),
      texte: ajusterContraste(hex, fonds, 4.5),
      teinte,
      ...bandeauLisible(hex, theme),
      lueur,
    };
  }
  return resultat;
}
