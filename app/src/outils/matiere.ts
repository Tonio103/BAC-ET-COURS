import type { CSSProperties } from 'react';
import type { MatiereIndex } from '../partage/types';

/** Variables CSS des couleurs d'une matière, pour les deux thèmes (voir styles/variables.css). */
export function styleMatiere(m: MatiereIndex | undefined): CSSProperties {
  if (!m) return {};
  const style: Record<string, string> = {};
  for (const theme of ['clair', 'sombre'] as const) {
    const c = m.couleurs[theme];
    style[`--m-${theme}-trait`] = c.trait;
    style[`--m-${theme}-texte`] = c.texte;
    style[`--m-${theme}-teinte`] = c.teinte;
    style[`--m-${theme}-bandeau`] = c.bandeau;
    style[`--m-${theme}-sur-bandeau`] = c.surBandeau;
  }
  return style as CSSProperties;
}
