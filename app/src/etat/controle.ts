// Mini-contrôles : composition, notation sur 20, copie en cours et notes enregistrées.
// Un mini-contrôle mêle des questions rédigées (controle.json, un point par attendu) et des QCM
// (quiz.json, un point chacun), tirés au hasard pour faire environ 20 points. Choix expliqués
// dans docs/decisions.md (2026-12-30). Rien ici ne dépend de React ni du contenu compilé, sauf
// les accès au stockage de la copie en cours, regroupés en bas du fichier et protégés par des try/catch.
import { melanger, type Aleatoire } from './quiz';
import type { NoteControle, Progression } from './progression';

export type NatureQuestion = 'qcm' | 'redigee';

/** Une question d'une copie de mini-contrôle. */
export interface ElementControle {
  nature: NatureQuestion;
  id: string;
  /** Chapitre (« matiere/dossier »). */
  cle: string;
  /** 1 pour un QCM, un par attendu pour une question rédigée. */
  points: number;
}

/** Ce qu'il faut savoir d'un chapitre pour composer un contrôle (voir ChapitreIndex). */
export interface ChapitreControlable {
  cle: string;
  /** Identifiants des questions du quiz (QCM). */
  questions: readonly string[];
  /** Questions rédigées, avec leurs points. */
  controle: readonly { id: string; points: number }[];
}

/** Points visés par un mini-contrôle ; la note est ensuite ramenée sur 20 si le total diffère. */
export const POINTS_VISES = 20;
/** Part des points donnée aux questions rédigées quand il y a assez de QCM pour le reste. */
export const PART_REDIGEE = 0.5;
/** Durée indicative : 45 secondes par QCM, une minute et demie par point de question rédigée. */
export const SECONDES_QCM = 45;
export const SECONDES_PAR_POINT_REDIGE = 90;
/** Notes gardées : au-delà, les plus anciennes sont oubliées. */
export const NOTES_GARDEES = 200;
/** Sous cette note (sur 20), le chapitre peut passer dans « À retravailler ». */
export const SEUIL_NOTE = 10;

/** Prend le premier élément de chaque liste, puis le deuxième, etc. : chaque chapitre a sa part. */
function entrelacer<T>(listes: T[][]): T[] {
  const sortie: T[] = [];
  const longueur = Math.max(0, ...listes.map((l) => l.length));
  for (let i = 0; i < longueur; i++) for (const l of listes) if (i < l.length) sortie.push(l[i]);
  return sortie;
}

/**
 * Compose une copie : les questions rédigées d'abord, jusqu'à la moitié des points (plus si les QCM
 * manquent), puis les QCM pour arriver à 20, et s'il manque encore des points, d'autres questions
 * rédigées qui tiennent dans le total. Jamais plus de `vise` points. Les chapitres sont servis à
 * tour de rôle. Ordre de la copie : les QCM, puis les questions rédigées dans l'ordre du cours.
 */
export function composerControle(
  chapitres: readonly ChapitreControlable[],
  aleatoire: Aleatoire = Math.random,
  vise = POINTS_VISES,
): ElementControle[] {
  const tour = melanger(chapitres, aleatoire);
  const redigees = entrelacer(
    tour.map((c) => melanger(c.controle.map((q) => ({ nature: 'redigee' as const, id: q.id, cle: c.cle, points: q.points })), aleatoire)),
  );
  const qcm = entrelacer(
    tour.map((c) => melanger(c.questions.map((id) => ({ nature: 'qcm' as const, id, cle: c.cle, points: 1 })), aleatoire)),
  );

  const cibleRedigee =
    redigees.length === 0 ? 0 : Math.min(vise, Math.max(Math.round(vise * PART_REDIGEE), vise - qcm.length));
  const choisies: ElementControle[] = [];
  const restantes: ElementControle[] = [];
  let points = 0;
  for (const q of redigees) {
    if (points + q.points <= cibleRedigee) {
      choisies.push(q);
      points += q.points;
    } else {
      restantes.push(q);
    }
  }
  // Toutes plus longues que la part prévue (petit total visé) : la plus courte, si elle tient.
  if (choisies.length === 0 && redigees.length > 0) {
    const plusCourte = redigees.reduce((a, b) => (b.points < a.points ? b : a));
    if (plusCourte.points <= vise) {
      choisies.push(plusCourte);
      restantes.splice(restantes.indexOf(plusCourte), 1);
      points += plusCourte.points;
    }
  }
  const qcmChoisis = qcm.slice(0, Math.max(0, vise - points));
  points += qcmChoisis.length;
  for (const q of [...restantes]) {
    if (points + q.points > vise) continue;
    choisies.push(q);
    restantes.splice(restantes.indexOf(q), 1);
    points += q.points;
  }
  // Encore des points à prendre : échanger une question rédigée contre une plus longue qui tient.
  for (let essais = 0; points < vise && essais < 20; essais++) {
    let i = -1;
    let j = -1;
    let gain = 0;
    for (let a = 0; a < choisies.length; a++) {
      for (let b = 0; b < restantes.length; b++) {
        const g = restantes[b].points - choisies[a].points;
        if (g > gain && points + g <= vise) [i, j, gain] = [a, b, g];
      }
    }
    if (gain === 0) break;
    [choisies[i], restantes[j]] = [restantes[j], choisies[i]];
    points += gain;
  }

  // Questions rédigées dans l'ordre des chapitres demandés, puis de controle.json (l'ordre du cours).
  const rang = new Map<string, number>();
  chapitres.forEach((c, i) => c.controle.forEach((q, j) => rang.set(`${c.cle}|${q.id}`, i * 1000 + j)));
  choisies.sort((a, b) => (rang.get(`${a.cle}|${a.id}`) ?? 0) - (rang.get(`${b.cle}|${b.id}`) ?? 0));
  return [...qcmChoisis, ...choisies];
}

export function totalPoints(elements: readonly ElementControle[]): number {
  return elements.reduce((s, e) => s + e.points, 0);
}

/** Durée indicative en minutes, arrondie aux 5 minutes du dessus (5 au moins). */
export function dureeIndicative(elements: readonly ElementControle[]): number {
  const secondes = elements.reduce(
    (s, e) => s + (e.nature === 'qcm' ? SECONDES_QCM : e.points * SECONDES_PAR_POINT_REDIGE),
    0,
  );
  return Math.max(5, Math.ceil(secondes / 60 / 5) * 5);
}

/** Note sur 20, arrondie au demi-point comme sur une copie. */
export function noteSur20(points: number, total: number): number {
  if (total <= 0) return 0;
  const note = Math.round((Math.max(0, Math.min(points, total)) / total) * 40) / 2;
  return note;
}

/** « 13,5 », « 20 » */
export function formaterNote(note: number): string {
  return String(note).replace('.', ',');
}

/** Ce que la correction doit savoir d'une question (tiré du détail du chapitre). */
export type Bareme = { nature: 'qcm'; bonneReponse: number; section: string } | { nature: 'redigee'; attendus: number; section: string };

export interface LigneCorrection {
  element: ElementControle;
  obtenus: number;
  possibles: number;
  section: string;
  /** Question laissée sans réponse. */
  blanc: boolean;
}

export interface Correction {
  lignes: LigneCorrection[];
  points: number;
  total: number;
  note: number;
}

/** Une réponse rédigée vide ne compte pas comme une réponse. */
export function estRepondue(e: ElementControle, reponses: Readonly<Record<string, number | string>>): boolean {
  const r = reponses[e.id];
  return e.nature === 'qcm' ? typeof r === 'number' : typeof r === 'string' && r.trim() !== '';
}

/**
 * Corrige une copie : un point par QCM juste, un point par attendu coché (seulement si une réponse a
 * été écrite). Une question disparue du contenu (barème introuvable) ne compte pas dans le total.
 */
export function corriger(
  elements: readonly ElementControle[],
  copie: Pick<CopieControle, 'reponses' | 'coches'>,
  bareme: (e: ElementControle) => Bareme | undefined,
): Correction {
  const lignes: LigneCorrection[] = [];
  for (const e of elements) {
    const b = bareme(e);
    if (!b || b.nature !== e.nature) continue;
    const blanc = !estRepondue(e, copie.reponses);
    if (b.nature === 'qcm') {
      lignes.push({ element: e, obtenus: copie.reponses[e.id] === b.bonneReponse ? 1 : 0, possibles: 1, section: b.section, blanc });
    } else {
      const coches = new Set((copie.coches[e.id] ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < b.attendus));
      lignes.push({ element: e, obtenus: blanc ? 0 : coches.size, possibles: b.attendus, section: b.section, blanc });
    }
  }
  const points = lignes.reduce((s, l) => s + l.obtenus, 0);
  const total = lignes.reduce((s, l) => s + l.possibles, 0);
  return { lignes, points, total, note: noteSur20(points, total) };
}

export interface PartieARevoir {
  cle: string;
  section: string;
  perdus: number;
  /** Première question de la copie qui porte sur cette partie (pour « Voir dans le cours »). */
  question: string;
}

/** Les parties du cours où des points ont été perdus, dans l'ordre de la copie. */
export function partiesARevoir(lignes: readonly LigneCorrection[]): PartieARevoir[] {
  const parties = new Map<string, PartieARevoir>();
  for (const l of lignes) {
    const perdus = l.possibles - l.obtenus;
    if (perdus <= 0) continue;
    const cle = `${l.element.cle}#${l.section}`;
    const p = parties.get(cle);
    if (p) p.perdus += perdus;
    else parties.set(cle, { cle: l.element.cle, section: l.section, perdus, question: l.element.id });
  }
  return [...parties.values()];
}

// --- Notes enregistrées dans la progression ---

/** Ajoute la note d'un contrôle (les plus anciennes au-delà de NOTES_GARDEES sont oubliées). */
export function enregistrerNote(p: Progression, note: NoteControle): Progression {
  if (note.total <= 0) return p;
  return { ...p, controles: [...p.controles, note].slice(-NOTES_GARDEES) };
}

/** Compte les questions répondues dans l'activité du jour (série de jours, écran Progrès). */
export function compterQuestions(p: Progression, jour: number, nombre: number): Progression {
  if (nombre <= 0) return p;
  const a = p.activite[jour] ?? { cartes: 0, nouvelles: 0, questions: 0 };
  return { ...p, activite: { ...p.activite, [jour]: { ...a, questions: a.questions + nombre } } };
}

/** Dernière note enregistrée sous cette clé (chapitre, « matiere:<id> » ou « libre »). */
export function derniereNote(notes: readonly NoteControle[], cle: string): NoteControle | null {
  for (let i = notes.length - 1; i >= 0; i--) if (notes[i].cle === cle) return notes[i];
  return null;
}

/**
 * Dernière note d'une sélection : sous sa clé, et pour « libre », seulement sur les mêmes chapitres
 * (deux sélections libres différentes ne se comparent pas).
 */
export function derniereNoteSelection(notes: readonly NoteControle[], cle: string, chapitres: readonly string[]): NoteControle | null {
  if (cle !== 'libre') return derniereNote(notes, cle);
  const voulus = new Set(chapitres);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n.cle === 'libre' && n.chapitres.length === voulus.size && n.chapitres.every((c) => voulus.has(c))) return n;
  }
  return null;
}

/** Les notes les plus récentes d'abord. */
export function notesRecentes(notes: readonly NoteControle[], nombre: number, garder: (n: NoteControle) => boolean = () => true) {
  const sortie: NoteControle[] = [];
  for (let i = notes.length - 1; i >= 0 && sortie.length < nombre; i--) if (garder(notes[i])) sortie.push(notes[i]);
  return sortie;
}

/** Clé de la note d'une sélection : le chapitre seul, toute la matière, ou « libre ». */
export function cleDeSelection(chapitres: readonly string[], matiere?: { id: string; chapitres: readonly string[] }): string {
  if (chapitres.length === 1) return chapitres[0];
  if (matiere && chapitres.length === matiere.chapitres.length && matiere.chapitres.every((c) => chapitres.includes(c))) {
    return `matiere:${matiere.id}`;
  }
  return 'libre';
}

// --- Copie en cours ---
// Une seule à la fois, dans localStorage sous sa propre clé : ce n'est pas de la progression (ni
// exportée ni versionnée avec elle), mais elle doit survivre à un rechargement et au téléphone qui
// ferme l'appli en arrière-plan. Effacée quand on en commence une autre ou qu'on quitte la note.

export const CLE_COPIE = 'revisions.controle';
export type PhaseControle = 'passage' | 'correction' | 'resultat';

export interface CopieControle {
  version: 1;
  /** Instant où la copie a été commencée (sert d'identifiant). */
  commenceeLe: number;
  /** Clé de la note : chapitre, « matiere:<id> » ou « libre ». */
  cle: string;
  /** Paramètres de l'adresse du contrôle, pour y revenir depuis un autre écran. */
  adresse: string;
  /** Pour dire de quel contrôle il s'agit (« Histoire-géo · toute la matière »). */
  titre: string;
  /** Chapitres de la sélection. */
  chapitres: string[];
  elements: ElementControle[];
  /** Ordre d'affichage des réponses de chaque QCM (indices d'origine). */
  ordres: Record<string, number[]>;
  /** QCM : indice d'origine de la réponse choisie ; question rédigée : le texte écrit. */
  reponses: Record<string, number | string>;
  /** Attendus cochés pendant la correction (indices). */
  coches: Record<string, number[]>;
  /** Questions dont la correction a été affichée. */
  vues: string[];
  phase: PhaseControle;
  position: number;
  chrono: boolean;
  /** Temps passé sur le sujet, en millisecondes (sans les moments où l'appli était cachée). */
  ecoule: number;
  /** Entrée de l'historique où le contrôle se passe : la recharger reprend la copie sans détour. */
  entree: string;
  /** Note précédente sur la même sélection (sur 20), relevée au moment d'enregistrer celle-ci. */
  precedente: number | null;
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const entierPositif = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Relit une copie enregistrée ; null si elle est abîmée ou d'un autre format. */
export function validerCopie(brut: unknown): CopieControle | null {
  if (!estObjet(brut) || brut.version !== 1) return null;
  const { cle, adresse, titre, entree, phase } = brut;
  if (typeof cle !== 'string' || typeof adresse !== 'string' || typeof titre !== 'string' || typeof entree !== 'string') return null;
  if (phase !== 'passage' && phase !== 'correction' && phase !== 'resultat') return null;
  if (!entierPositif(brut.commenceeLe) || !entierPositif(brut.position) || !entierPositif(brut.ecoule)) return null;
  if (!Array.isArray(brut.chapitres) || !brut.chapitres.every((c) => typeof c === 'string')) return null;
  if (!Array.isArray(brut.elements) || brut.elements.length === 0) return null;
  const elements: ElementControle[] = [];
  for (const e of brut.elements) {
    if (!estObjet(e) || (e.nature !== 'qcm' && e.nature !== 'redigee')) return null;
    if (typeof e.id !== 'string' || typeof e.cle !== 'string' || !entierPositif(e.points) || e.points === 0) return null;
    elements.push({ nature: e.nature, id: e.id, cle: e.cle, points: e.points });
  }
  const ordres: Record<string, number[]> = {};
  if (estObjet(brut.ordres)) {
    for (const [id, o] of Object.entries(brut.ordres)) if (Array.isArray(o) && o.every(entierPositif)) ordres[id] = o;
  }
  const reponses: Record<string, number | string> = {};
  if (estObjet(brut.reponses)) {
    for (const [id, r] of Object.entries(brut.reponses)) if (typeof r === 'string' || entierPositif(r)) reponses[id] = r;
  }
  const coches: Record<string, number[]> = {};
  if (estObjet(brut.coches)) {
    for (const [id, c] of Object.entries(brut.coches)) if (Array.isArray(c) && c.every(entierPositif)) coches[id] = c;
  }
  return {
    version: 1,
    commenceeLe: brut.commenceeLe,
    cle,
    adresse,
    titre,
    chapitres: brut.chapitres as string[],
    elements,
    ordres,
    reponses,
    coches,
    vues: Array.isArray(brut.vues) ? brut.vues.filter((v): v is string => typeof v === 'string') : [],
    phase,
    position: Math.min(brut.position, elements.length - 1),
    chrono: brut.chrono === true,
    ecoule: brut.ecoule,
    entree,
    precedente: typeof brut.precedente === 'number' && brut.precedente >= 0 && brut.precedente <= 20 ? brut.precedente : null,
  };
}

export function lireCopie(): CopieControle | null {
  try {
    const brut = localStorage.getItem(CLE_COPIE);
    return brut ? validerCopie(JSON.parse(brut)) : null;
  } catch {
    return null;
  }
}

/** Enregistre la copie ; faux si le navigateur refuse (elle reste alors seulement à l'écran). */
export function ecrireCopie(copie: CopieControle): boolean {
  try {
    localStorage.setItem(CLE_COPIE, JSON.stringify(copie));
    return true;
  } catch {
    return false;
  }
}

export function effacerCopie(): void {
  try {
    localStorage.removeItem(CLE_COPIE);
  } catch {
    // Stockage indisponible : il n'y a rien à effacer.
  }
}
