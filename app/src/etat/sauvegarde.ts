// Sauvegarde de la progression (cahier des charges, section 10, Réglages) : export dans un fichier
// JSON, import validé avec un résumé de ce qui va être remplacé, réinitialisation.
// Fonctions pures, testées dans tests/sauvegarde.test.ts.
import { migrer, progressionVide, type Progression } from './progression';

/** Marque des fichiers exportés, pour reconnaître une sauvegarde à l'import. */
export const FORMAT_SAUVEGARDE = 'revisions.progression';
/** Au-delà, le fichier ne peut pas être une sauvegarde (le stockage du navigateur est bien plus petit). */
export const TAILLE_MAX_IMPORT = 5 * 1024 * 1024;

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

/** « revisions-progression-2026-12-08.json », avec la date locale du jour. */
export function nomFichierExport(maintenant: Date = new Date()): string {
  const date = `${maintenant.getFullYear()}-${deuxChiffres(maintenant.getMonth() + 1)}-${deuxChiffres(maintenant.getDate())}`;
  return `revisions-progression-${date}.json`;
}

/** Texte du fichier exporté : la progression telle qu'elle est enregistrée, avec sa marque et sa date. */
export function texteExport(p: Progression, maintenant: Date = new Date(), versionAppli = ''): string {
  return `${JSON.stringify({ format: FORMAT_SAUVEGARDE, exporteLe: maintenant.toISOString(), versionAppli, ...p }, null, 2)}\n`;
}

export interface Resume {
  /** Cartes déjà révisées au moins une fois. */
  cartes: number;
  /** Quiz terminés. */
  quiz: number;
  /** Jours où l'on a révisé. */
  jours: number;
  /** Dates du compte à rebours. */
  dates: number;
  /** Textes du bac marqués « en cours » ou « maîtrisé ». */
  textes: number;
  /** Mini-contrôles notés. */
  controles: number;
}

export function resumer(p: Progression): Resume {
  return {
    cartes: Object.keys(p.cartes).length,
    quiz: Object.values(p.quiz).reduce((n, scores) => n + scores.length, 0),
    jours: Object.values(p.activite).filter((a) => a.cartes + a.questions > 0).length,
    dates: p.reglages.dates.length,
    textes: Object.keys(p.bac.textes).length,
    controles: p.controles.length,
  };
}

export type LectureSauvegarde =
  | { ok: true; progression: Progression; exporteLe: Date | null; resume: Resume }
  | { ok: false; erreur: string };

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Un fichier exporté par l'appli, ou une copie brute du stockage (même forme, sans la marque). */
function ressembleAUneSauvegarde(brut: Record<string, unknown>): boolean {
  if (brut.format === FORMAT_SAUVEGARDE) return true;
  return Number.isInteger(brut.version) && estObjet(brut.cartes) && estObjet(brut.reglages);
}

/** Lit un fichier choisi pour l'import. Rien n'est enregistré ici : l'écran demande d'abord confirmation. */
export function lireSauvegarde(texte: string): LectureSauvegarde {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: 'Ce fichier ne se lit pas : ce n’est pas une sauvegarde de Révisions.' };
  }
  if (!estObjet(brut) || !ressembleAUneSauvegarde(brut)) {
    return { ok: false, erreur: 'Ce fichier n’est pas une sauvegarde de Révisions.' };
  }
  let progression: Progression;
  try {
    progression = migrer(brut);
  } catch (e) {
    return { ok: false, erreur: e instanceof Error ? e.message : 'Cette sauvegarde n’a pas pu être lue.' };
  }
  const date = typeof brut.exporteLe === 'string' ? new Date(brut.exporteLe) : null;
  return {
    ok: true,
    progression,
    exporteLe: date && !Number.isNaN(date.getTime()) ? date : null,
    resume: resumer(progression),
  };
}

/**
 * Réinitialisation : efface les cartes, les quiz, les mini-contrôles, l'activité, la reprise et les recherches.
 * Les réglages (thème, taille du texte, dates…) sont gardés : ce n'est pas de la progression.
 */
export function progressionReinitialisee(p: Progression): Progression {
  return { ...progressionVide(), reglages: { ...p.reglages, dates: [...p.reglages.dates] } };
}
