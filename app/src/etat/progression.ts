// Progression enregistrée dans le navigateur : un seul objet versionné (cahier des charges, section 11).
// Tous les accès au stockage sont protégés : en navigation privée ou si le stockage est plein,
// l'appli continue de marcher et prévient que la progression ne sera pas gardée.
import { useSyncExternalStore } from 'react';
import { NOTES_GARDEES } from './controle';
import type { EtatCarte } from './leitner';

export const CLE_STOCKAGE = 'revisions.progression';
/**
 * Version 2 : ajout de « bac » (état des textes du récapitulatif de français).
 * Version 3 : ajout de « controles » (notes des mini-contrôles).
 */
export const VERSION_PROGRESSION = 3;

export type ChoixTheme = 'systeme' | 'clair' | 'sombre';
export type TailleTexte = 'petit' | 'moyen' | 'grand';
export type FiltreNiveau = 'premiere' | 'terminale' | 'tout';

export interface DatePerso {
  id: string;
  nom: string;
  /** AAAA-MM-JJ */
  date: string;
}

export interface Reglages {
  theme: ChoixTheme;
  taille: TailleTexte;
  nouvellesParJour: number;
  melangerMatieres: boolean;
  /** Mots importants surlignés au stabilo dans les cours et les fiches (`==mot==`). */
  stabilo: boolean;
  niveau: FiltreNiveau;
  dates: DatePerso[];
}

export interface ScoreQuiz {
  jour: number;
  score: number;
  total: number;
}

/** Note d'un mini-contrôle (etat/controle.ts) : points obtenus sur le total, ramenés sur 20 à l'affichage. */
export interface NoteControle {
  jour: number;
  /** Chapitre (« matiere/dossier »), « matiere:<id> » ou « libre » (chapitres choisis). */
  cle: string;
  /** Chapitres sur lesquels portait le contrôle. */
  chapitres: string[];
  points: number;
  total: number;
  /** Temps passé sur le sujet, en secondes. */
  duree?: number;
}

/** État d'un texte du bac choisi par l'élève ; sans état, le texte est « à travailler ». */
export type StatutTexte = 'en-cours' | 'maitrise';
export const STATUTS_TEXTE: readonly StatutTexte[] = ['en-cours', 'maitrise'];

export interface Activite {
  cartes: number;
  nouvelles: number;
  questions: number;
}

export interface Progression {
  version: typeof VERSION_PROGRESSION;
  /** État de chaque carte, par identifiant. Gardé même si la carte disparaît du contenu. */
  cartes: Record<string, EtatCarte>;
  /** Scores de quiz : clé = chapitre (« matiere/dossier »), « matiere:<id> » ou « melange ». */
  quiz: Record<string, ScoreQuiz[]>;
  /** Activité par jour de révision (clé : numéro du jour). */
  activite: Record<string, Activite>;
  reglages: Reglages;
  /** Dernier chapitre ouvert, pour le bloc « Reprendre ». */
  reprise: { cle: string; onglet: string } | null;
  recherches: string[];
  /** Espace Bac : état de chaque texte, par identifiant. Gardé même si le texte disparaît du contenu. */
  bac: { textes: Record<string, StatutTexte> };
  /** Notes des mini-contrôles, de la plus ancienne à la plus récente. */
  controles: NoteControle[];
}

export const REGLAGES_PAR_DEFAUT: Reglages = {
  theme: 'systeme',
  taille: 'moyen',
  nouvellesParJour: 20,
  melangerMatieres: true,
  stabilo: true,
  niveau: 'tout',
  dates: [],
};

export function progressionVide(): Progression {
  return {
    version: VERSION_PROGRESSION,
    cartes: {},
    quiz: {},
    activite: {},
    reglages: { ...REGLAGES_PAR_DEFAUT, dates: [] },
    reprise: null,
    recherches: [],
    bac: { textes: {} },
    controles: [],
  };
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Remet un objet lu (stockage ou fichier importé) au format courant.
 * Les champs inconnus ou abîmés sont remplacés par leur valeur par défaut, sans tout effacer.
 * Quand le format changera, ajouter ici le passage de la version N à N + 1.
 */
export function migrer(brut: unknown): Progression {
  const vide = progressionVide();
  if (!estObjet(brut)) return vide;
  const version = typeof brut.version === 'number' ? brut.version : 0;
  if (version > VERSION_PROGRESSION) {
    throw new Error('Cette sauvegarde vient d’une version plus récente de l’appli.');
  }
  const cartes: Record<string, EtatCarte> = {};
  if (estObjet(brut.cartes)) {
    for (const [id, e] of Object.entries(brut.cartes)) {
      if (
        estObjet(e) &&
        [1, 2, 3, 4, 5].includes(e.boite as number) &&
        Number.isInteger(e.prochaine) &&
        typeof e.historique === 'string'
      ) {
        cartes[id] = { boite: e.boite as EtatCarte['boite'], prochaine: e.prochaine as number, historique: e.historique };
      }
    }
  }
  const quiz: Record<string, ScoreQuiz[]> = {};
  if (estObjet(brut.quiz)) {
    for (const [cle, liste] of Object.entries(brut.quiz)) {
      if (!Array.isArray(liste)) continue;
      quiz[cle] = liste.filter(
        (s): s is ScoreQuiz =>
          estObjet(s) && Number.isInteger(s.jour) && Number.isInteger(s.score) && Number.isInteger(s.total) && (s.total as number) > 0,
      );
    }
  }
  const activite: Record<string, Activite> = {};
  if (estObjet(brut.activite)) {
    for (const [jour, a] of Object.entries(brut.activite)) {
      if (!/^\d+$/.test(jour) || !estObjet(a)) continue;
      const nombre = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);
      activite[jour] = { cartes: nombre(a.cartes), nouvelles: nombre(a.nouvelles), questions: nombre(a.questions) };
    }
  }
  const r = estObjet(brut.reglages) ? brut.reglages : {};
  const parmi = <T extends string>(v: unknown, valeurs: readonly T[], defaut: T): T =>
    valeurs.includes(v as T) ? (v as T) : defaut;
  const reglages: Reglages = {
    theme: parmi(r.theme, ['systeme', 'clair', 'sombre'], vide.reglages.theme),
    taille: parmi(r.taille, ['petit', 'moyen', 'grand'], vide.reglages.taille),
    nouvellesParJour:
      Number.isInteger(r.nouvellesParJour) && (r.nouvellesParJour as number) >= 0 && (r.nouvellesParJour as number) <= 500
        ? (r.nouvellesParJour as number)
        : vide.reglages.nouvellesParJour,
    melangerMatieres: typeof r.melangerMatieres === 'boolean' ? r.melangerMatieres : vide.reglages.melangerMatieres,
    stabilo: typeof r.stabilo === 'boolean' ? r.stabilo : vide.reglages.stabilo,
    niveau: parmi(r.niveau, ['premiere', 'terminale', 'tout'], vide.reglages.niveau),
    dates: Array.isArray(r.dates)
      ? r.dates.filter(
          (d): d is DatePerso =>
            estObjet(d) &&
            typeof d.id === 'string' &&
            typeof d.nom === 'string' &&
            typeof d.date === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(d.date),
        )
      : [],
  };
  const reprise =
    estObjet(brut.reprise) && typeof brut.reprise.cle === 'string' && typeof brut.reprise.onglet === 'string'
      ? { cle: brut.reprise.cle, onglet: brut.reprise.onglet }
      : null;
  const recherches = Array.isArray(brut.recherches)
    ? brut.recherches.filter((s): s is string => typeof s === 'string').slice(0, 5)
    : [];
  // Version 1 → 2 : « bac » n'existait pas ; il commence vide.
  const textes: Record<string, StatutTexte> = {};
  if (estObjet(brut.bac) && estObjet(brut.bac.textes)) {
    for (const [id, statut] of Object.entries(brut.bac.textes)) {
      if (STATUTS_TEXTE.includes(statut as StatutTexte)) textes[id] = statut as StatutTexte;
    }
  }
  // Version 2 → 3 : « controles » n'existait pas ; la liste commence vide.
  const controles: NoteControle[] = [];
  if (Array.isArray(brut.controles)) {
    for (const n of brut.controles) {
      if (
        !estObjet(n) ||
        !Number.isInteger(n.jour) ||
        typeof n.cle !== 'string' ||
        !Array.isArray(n.chapitres) ||
        !n.chapitres.every((c) => typeof c === 'string') ||
        !Number.isInteger(n.points) ||
        !Number.isInteger(n.total) ||
        (n.total as number) <= 0 ||
        (n.points as number) < 0 ||
        (n.points as number) > (n.total as number)
      ) {
        continue;
      }
      const note: NoteControle = {
        jour: n.jour as number,
        cle: n.cle,
        chapitres: n.chapitres as string[],
        points: n.points as number,
        total: n.total as number,
      };
      if (Number.isInteger(n.duree) && (n.duree as number) >= 0) note.duree = n.duree as number;
      controles.push(note);
    }
  }
  return {
    version: VERSION_PROGRESSION,
    cartes,
    quiz,
    activite,
    reglages,
    reprise,
    recherches,
    bac: { textes },
    controles: controles.slice(-NOTES_GARDEES),
  };
}

// --- Accès au stockage, toujours protégés ---

function testerStockage(): boolean {
  try {
    const cle = `${CLE_STOCKAGE}.test`;
    localStorage.setItem(cle, '1');
    localStorage.removeItem(cle);
    return true;
  } catch {
    return false;
  }
}

function lireStockage(): Progression {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    return brut ? migrer(JSON.parse(brut)) : progressionVide();
  } catch {
    return progressionVide();
  }
}

function ecrireStockage(p: Progression): boolean {
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

// --- Magasin partagé par toute l'appli ---

let etat: Progression = progressionVide();
let disponible = false;
let derniereEcritureRatee = false;
let initialise = false;
const ecouteurs = new Set<() => void>();

function initialiser() {
  if (initialise) return;
  initialise = true;
  disponible = typeof window !== 'undefined' && testerStockage();
  if (disponible) etat = lireStockage();
  if (typeof window !== 'undefined') {
    // Un autre onglet a modifié la progression : on la relit.
    window.addEventListener('storage', (e) => {
      if (e.key !== CLE_STOCKAGE) return;
      etat = lireStockage();
      for (const f of ecouteurs) f();
    });
  }
}

function abonner(f: () => void) {
  initialiser();
  ecouteurs.add(f);
  return () => ecouteurs.delete(f);
}

export function lireProgression(): Progression {
  initialiser();
  return etat;
}

/** Modifie la progression (sans muter l'objet courant) et l'enregistre aussitôt. */
export function modifierProgression(modification: (p: Progression) => Progression): void {
  initialiser();
  etat = modification(etat);
  derniereEcritureRatee = disponible ? !ecrireStockage(etat) : true;
  for (const f of ecouteurs) f();
}

/** Remplace toute la progression (import, réinitialisation). */
export function remplacerProgression(p: Progression): void {
  modifierProgression(() => p);
}

/** Vrai si la progression peut être enregistrée (faux en navigation privée stricte, stockage plein…). */
export function stockageFonctionne(): boolean {
  initialiser();
  return disponible && !derniereEcritureRatee;
}

export function useProgression(): Progression {
  return useSyncExternalStore(abonner, lireProgression, progressionVide);
}

export function useReglages(): Reglages {
  return useProgression().reglages;
}

export function modifierReglages(changement: Partial<Reglages>): void {
  modifierProgression((p) => ({ ...p, reglages: { ...p.reglages, ...changement } }));
}

/** Change l'état d'un texte du bac (null : « à travailler »). */
export function modifierStatutTexte(id: string, statut: StatutTexte | null): void {
  modifierProgression((p) => {
    const textes = { ...p.bac.textes };
    if (statut) textes[id] = statut;
    else delete textes[id];
    return { ...p, bac: { ...p.bac, textes } };
  });
}

/** Demande au navigateur de ne pas effacer les données de l'appli (sans effet si refusé). */
export async function demanderStockagePersistant(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
