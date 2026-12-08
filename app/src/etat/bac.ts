// Espace Bac : état des textes du récapitulatif, regroupement, tirage au sort, chronomètre.
// Fonctions pures, testées dans tests/bac-ecrans.test.ts.
import type { TexteBac } from '../partage/types';
import type { StatutTexte } from './progression';

/** État affiché d'un texte : sans état enregistré, il est « à travailler ». */
export type EtatTexte = 'a-travailler' | StatutTexte;

export const ETATS_TEXTE: { valeur: EtatTexte; libelle: string }[] = [
  { valeur: 'a-travailler', libelle: 'À travailler' },
  { valeur: 'en-cours', libelle: 'En cours' },
  { valeur: 'maitrise', libelle: 'Maîtrisé' },
];

export const NOMS_ETATS: Record<EtatTexte, string> = {
  'a-travailler': 'À travailler',
  'en-cours': 'En cours',
  maitrise: 'Maîtrisé',
};

export function etatTexte(id: string, etats: Record<string, StatutTexte>): EtatTexte {
  return etats[id] ?? 'a-travailler';
}

export interface CompteTextes {
  total: number;
  maitrises: number;
  enCours: number;
  aTravailler: number;
}

/** Compte les textes du récapitulatif selon leur état (les états de textes disparus sont ignorés). */
export function compterTextes(ids: string[], etats: Record<string, StatutTexte>): CompteTextes {
  let maitrises = 0;
  let enCours = 0;
  for (const id of ids) {
    if (etats[id] === 'maitrise') maitrises++;
    else if (etats[id] === 'en-cours') enCours++;
  }
  return { total: ids.length, maitrises, enCours, aTravailler: ids.length - maitrises - enCours };
}

export interface GroupeTextes {
  /** Objet d'étude recopié du récapitulatif (null : textes sans objet d'étude). */
  objetEtude: string | null;
  /** Parcours commun à tous les textes du groupe, s'il y en a un seul. */
  parcours: string | null;
  textes: TexteBac[];
}

/**
 * Regroupe les textes par objet d'étude, dans l'ordre où chaque objet apparaît
 * (les textes arrivent rangés par numéro).
 */
export function grouperTextes(textes: TexteBac[]): GroupeTextes[] {
  const groupes = new Map<string | null, TexteBac[]>();
  for (const t of textes) groupes.set(t.objetEtude, [...(groupes.get(t.objetEtude) ?? []), t]);
  return [...groupes].map(([objetEtude, liste]) => {
    const parcours = new Set(liste.map((t) => t.parcours));
    return { objetEtude, parcours: parcours.size === 1 ? [...parcours][0] : null, textes: liste };
  });
}

/**
 * Tire un texte au hasard. Avec `sansMaitrises`, laisse de côté les textes maîtrisés (sauf s'ils le
 * sont tous). Évite de retomber sur le texte précédent quand c'est possible.
 */
export function tirerTexte(
  textes: TexteBac[],
  etats: Record<string, StatutTexte>,
  options: { sansMaitrises: boolean; precedent?: string | null },
  aleatoire: () => number = Math.random,
): TexteBac | null {
  let candidats = options.sansMaitrises ? textes.filter((t) => etats[t.id] !== 'maitrise') : textes;
  if (candidats.length === 0) candidats = textes;
  if (candidats.length > 1 && options.precedent) candidats = candidats.filter((t) => t.id !== options.precedent);
  if (candidats.length === 0) return null;
  return candidats[Math.min(candidats.length - 1, Math.floor(aleatoire() * candidats.length))];
}

/** « 0:07 », « 12:30 », « 1:02:03 » */
export function formaterChrono(ms: number): string {
  const secondes = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(secondes / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  const s = secondes % 60;
  const deux = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`;
}

/** « 4 minutes 5 secondes », pour les lecteurs d'écran. */
export function direChrono(ms: number): string {
  const secondes = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(secondes / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  const s = secondes % 60;
  const morceau = (n: number, unite: string) => (n > 0 ? `${n} ${unite}${n > 1 ? 's' : ''}` : null);
  const parties = [morceau(h, 'heure'), morceau(m, 'minute'), morceau(s, 'seconde')].filter(Boolean);
  return parties.length ? parties.join(' ') : '0 seconde';
}
