// Dates du compte à rebours entrées dans les réglages : vérification, ajout, modification, suppression, tri.
// Fonctions pures, testées dans tests/sauvegarde.test.ts.
import { isoVersJour } from './jour';
import type { DatePerso } from './progression';

export const LONGUEUR_MAX_NOM = 60;

/** Identifiant d'une date : aléatoire, pour ne jamais confondre deux dates de même nom. */
export function nouvelIdDate(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Contexte non sécurisé : on passe à la solution de secours.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Vrai pour une date AAAA-MM-JJ qui existe (pas de 30 février) entre 2000 et 2100. */
export function dateValide(iso: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return false;
  const [annee, mois, jour] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (annee < 2000 || annee > 2100) return false;
  const d = new Date(Date.UTC(annee, mois - 1, jour));
  return d.getUTCFullYear() === annee && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour;
}

export interface ErreursDate {
  nom?: string;
  date?: string;
}

/** Erreurs du formulaire, champ par champ (objet vide si tout va bien). */
export function verifierDate(nom: string, date: string): ErreursDate {
  const erreurs: ErreursDate = {};
  const propre = nom.trim();
  if (!propre) erreurs.nom = 'Donne un nom à cette date.';
  else if (propre.length > LONGUEUR_MAX_NOM) erreurs.nom = `${LONGUEUR_MAX_NOM} caractères au plus.`;
  if (!date) erreurs.date = 'Choisis une date.';
  else if (!dateValide(date)) erreurs.date = 'Cette date n’existe pas.';
  return erreurs;
}

/** Ajoute la date, ou remplace celle qui a le même identifiant. */
export function enregistrerDate(dates: DatePerso[], nouvelle: DatePerso): DatePerso[] {
  const propre = { ...nouvelle, nom: nouvelle.nom.trim() };
  return dates.some((d) => d.id === propre.id) ? dates.map((d) => (d.id === propre.id ? propre : d)) : [...dates, propre];
}

export function supprimerDate(dates: DatePerso[], id: string): DatePerso[] {
  return dates.filter((d) => d.id !== id);
}

export interface DateRangee extends DatePerso {
  /** Jours restants : 0 aujourd'hui, négatif si la date est passée. */
  ecart: number;
}

/** D'abord les dates à venir (la plus proche en premier), puis les dates passées (la plus récente en premier). */
export function rangerDates(dates: DatePerso[], aujourdhui: number): DateRangee[] {
  const rangees = dates.map((d) => ({ ...d, ecart: isoVersJour(d.date) - aujourdhui }));
  const aVenir = rangees.filter((d) => d.ecart >= 0).sort((a, b) => a.ecart - b.ecart || a.nom.localeCompare(b.nom, 'fr'));
  const passees = rangees.filter((d) => d.ecart < 0).sort((a, b) => b.ecart - a.ecart || a.nom.localeCompare(b.nom, 'fr'));
  return [...aVenir, ...passees];
}
