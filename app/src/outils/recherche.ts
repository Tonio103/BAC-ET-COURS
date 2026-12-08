// Outils légers de la recherche (cahier des charges, section 10) : découpage en mots, forme comparable
// (sans accents ni majuscules), extraits surlignés, dernières recherches, adresse d'un résultat.
// Le moteur lui-même (MiniSearch) est dans moteur-recherche.ts, chargé seulement par l'écran Rechercher.
import { normaliser } from '../partage/texte';
import type { ChapitreIndex, DocumentRecherche } from '../partage/types';

/** Un mot : une suite de lettres ou de chiffres. Espaces, ponctuation et symboles séparent les mots. */
export const MOT = /[^\s\p{P}\p{S}]+/gu;

/** Petits mots ignorés (français et anglais) : « la révolution » cherche « révolution ». */
const MOTS_VIDES = new Set([
  'au', 'aux', 'ce', 'ces', 'dans', 'de', 'des', 'du', 'en', 'et', 'il', 'la', 'le', 'les', 'ne', 'ou', 'par',
  'qu', 'que', 'qui', 'sa', 'se', 'ses', 'sur', 'un', 'une',
  'an', 'and', 'in', 'is', 'of', 'on', 'the', 'to',
]);

/** Nombre de caractères à taper avant que la recherche se lance. */
export const LONGUEUR_MIN = 2;
export const RECHERCHES_GARDEES = 5;

export function mots(texte: string): string[] {
  return texte.match(MOT) ?? [];
}

/** Forme indexée d'un mot, ou null pour un mot ignoré (une lettre seule, un petit mot). */
export function terme(mot: string): string | null {
  const t = normaliser(mot);
  return t.length < 2 || MOTS_VIDES.has(t) ? null : t;
}

/** Mots utiles d'une requête, sous leur forme indexée. */
export function termesDe(requete: string): string[] {
  return mots(requete)
    .map(terme)
    .filter((t): t is string => t !== null);
}

export interface Morceau {
  texte: string;
  surligne: boolean;
}

/** Découpe un texte en morceaux : les mots dont la forme indexée est dans `termes` sont surlignés. */
export function decouper(texte: string, termes: ReadonlySet<string>): Morceau[] {
  const morceaux: Morceau[] = [];
  let position = 0;
  for (const m of texte.matchAll(MOT)) {
    if (!termes.has(normaliser(m[0]))) continue;
    if (m.index > position) morceaux.push({ texte: texte.slice(position, m.index), surligne: false });
    morceaux.push({ texte: m[0], surligne: true });
    position = m.index + m[0].length;
  }
  if (position < texte.length) morceaux.push({ texte: texte.slice(position), surligne: false });
  return morceaux;
}

export interface Extrait {
  morceaux: Morceau[];
  /** Vrai si le texte continue avant ou après l'extrait (on affiche « … »). */
  coupeAvant: boolean;
  coupeApres: boolean;
}

/**
 * Extrait d'environ `longueur` caractères, autour du premier mot trouvé (ou au début du texte),
 * coupé entre deux mots.
 */
export function extrait(texte: string, termes: ReadonlySet<string>, longueur = 160): Extrait {
  if (texte.length <= longueur) return { morceaux: decouper(texte, termes), coupeAvant: false, coupeApres: false };
  let premier = -1;
  for (const m of texte.matchAll(MOT)) {
    if (termes.has(normaliser(m[0]))) {
      premier = m.index;
      break;
    }
  }
  let debut = premier < 0 ? 0 : Math.max(0, premier - Math.round(longueur * 0.3));
  let fin = Math.min(texte.length, debut + longueur);
  if (fin === texte.length) debut = Math.max(0, fin - longueur);
  if (debut > 0) {
    // Début de l'extrait au début d'un mot, sans dépasser le mot trouvé.
    const espace = texte.indexOf(' ', debut - 1);
    const limite = premier < 0 ? debut + 30 : premier;
    debut = espace >= 0 && espace < limite ? espace + 1 : Math.max(premier, debut);
  }
  if (fin < texte.length) {
    const espace = texte.lastIndexOf(' ', fin);
    if (espace > debut && espace > premier) fin = espace;
  }
  return {
    morceaux: decouper(texte.slice(debut, fin).trim(), termes),
    coupeAvant: debut > 0,
    coupeApres: fin < texte.length,
  };
}

/** Ajoute une recherche en tête des dernières recherches (sans doublon, cinq au plus). */
export function noterRecherche(recherches: readonly string[], requete: string): string[] {
  const texte = requete.trim().replace(/\s+/g, ' ');
  const cle = normaliser(texte);
  if (cle.length < LONGUEUR_MIN) return [...recherches];
  return [texte, ...recherches.filter((r) => normaliser(r) !== cle)].slice(0, RECHERCHES_GARDEES);
}

/** Premier onglet disponible d'un chapitre (la fiche, sinon le cours, sinon les cartes…). */
export function premierOnglet(c: Pick<ChapitreIndex, 'onglets'>): string {
  if (c.onglets.fiche) return 'fiche';
  if (c.onglets.cours) return 'cours';
  if (c.onglets.cartes > 0) return 'cartes';
  if (c.onglets.schemas > 0) return 'schemas';
  if (c.onglets.quiz > 0) return 'quiz';
  return 'fiche';
}

/** Adresse d'un résultat : le bon onglet, la bonne partie (ancre) ou la bonne carte, et les mots à surligner. */
export function lienResultat(
  doc: DocumentRecherche,
  chapitre: Pick<ChapitreIndex, 'matiere' | 'dossier' | 'onglets'>,
  termes: readonly string[],
): string {
  const base = `/m/${chapitre.matiere}/${chapitre.dossier}`;
  const surligner = new URLSearchParams({ surligner: termes.join(' ') });
  switch (doc.type) {
    case 'chapitre':
      return `${base}/${premierOnglet(chapitre)}`;
    case 'cours':
    case 'fiche':
      return `${base}/${doc.type}?${surligner}${doc.ancre ? `#${encodeURIComponent(doc.ancre)}` : ''}`;
    case 'carte':
      return `${base}/cartes?${new URLSearchParams({ carte: doc.ancre ?? '', surligner: termes.join(' ') })}`;
  }
}

/** Mots à surligner lus dans l'adresse (paramètre « surligner »). */
export function termesASurligner(parametre: string | null): Set<string> {
  return new Set((parametre ?? '').split(' ').filter((t) => t.length >= 2));
}
