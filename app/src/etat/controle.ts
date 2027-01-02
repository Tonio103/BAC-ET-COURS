// Mini-contrôles : composition, notation sur 20, copie en cours et notes enregistrées.
// Un mini-contrôle mêle des questions rédigées (controle.json, un point par attendu), des questions
// de cours (le recto d'une carte, à compléter par écrit, un point) et des QCM (quiz.json, un point
// chacun), tirés au hasard selon le niveau choisi. Choix expliqués dans docs/decisions.md
// (2026-12-30, 2027-01-02). Rien ici ne dépend de React ni du contenu compilé, sauf
// les accès au stockage de la copie en cours, regroupés en bas du fichier et protégés par des try/catch.
import { melanger, type Aleatoire } from './quiz';
import type { NoteControle, Progression } from './progression';
import { analyserReponse, chercherCles, type ResultatCles } from '../partage/correcteur';

export type NatureQuestion = 'qcm' | 'courte' | 'redigee';

/** Une question d'une copie de mini-contrôle. */
export interface ElementControle {
  nature: NatureQuestion;
  id: string;
  /** Chapitre (« matiere/dossier »). */
  cle: string;
  /** 1 pour un QCM ou une question courte, un par attendu pour une question rédigée. */
  points: number;
}

/** Ce qu'il faut savoir d'un chapitre pour composer un contrôle (voir ChapitreIndex). */
export interface ChapitreControlable {
  cle: string;
  /** Identifiants des questions du quiz (QCM). */
  questions: readonly string[];
  /** Questions rédigées, avec leurs points. */
  controle: readonly { id: string; points: number }[];
  /** Cartes du chapitre : leur recto devient une question courte (un point). */
  cartes?: readonly { id: string }[];
}

export type NiveauControle = 'express' | 'classique' | 'exigeant';

export interface ReglageNiveau {
  nom: string;
  description: string;
  /** Points visés (la note est ensuite ramenée sur 20). */
  vise: number;
  /** Parts des points visées pour les questions rédigées et les questions courtes ; les QCM font le reste. */
  redigee: number;
  courte: number;
  /** Faux : aucun QCM, sauf s'il n'y a rien d'autre pour arriver au total. */
  qcm: boolean;
}

export const NIVEAUX: Record<NiveauControle, ReglageNiveau> = {
  express: {
    nom: 'Express',
    description: 'QCM et questions courtes, sur 10 points.',
    vise: 10,
    redigee: 0,
    courte: 0.5,
    qcm: true,
  },
  classique: {
    nom: 'Classique',
    description: 'QCM, questions courtes et questions rédigées.',
    vise: 20,
    redigee: 0.5,
    courte: 0.25,
    qcm: true,
  },
  exigeant: {
    nom: 'Exigeant',
    description: 'Aucun QCM : tout se rédige, comme un vrai contrôle.',
    vise: 20,
    redigee: 0.7,
    courte: 0.3,
    qcm: false,
  },
};
export const NIVEAU_PAR_DEFAUT: NiveauControle = 'classique';
export const estNiveau = (v: unknown): v is NiveauControle => v === 'express' || v === 'classique' || v === 'exigeant';

/** Points visés par un mini-contrôle ; la note est ensuite ramenée sur 20 si le total diffère. */
export const POINTS_VISES = 20;
/** Part des points donnée aux questions rédigées quand il y a assez de QCM pour le reste. */
export const PART_REDIGEE = 0.5;
/** Durée indicative : 45 secondes par QCM, une minute par question courte, une minute et demie par point de question rédigée. */
export const SECONDES_QCM = 45;
export const SECONDES_COURTE = 60;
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
 * Compose une copie selon le niveau : les questions rédigées d'abord, jusqu'à leur part des points
 * (plus si le reste manque), puis les questions courtes jusqu'à leur part, puis les QCM pour arriver
 * au total, et s'il manque encore des points, d'autres questions qui tiennent dans le total. Jamais
 * plus de points que visé. Les chapitres sont servis à tour de rôle. Ordre de la copie : les QCM,
 * puis les questions courtes, puis les questions rédigées, dans l'ordre du cours. `reglage` : un
 * niveau, ou un nombre de points visés (niveau classique).
 */
export function composerControle(
  chapitres: readonly ChapitreControlable[],
  aleatoire: Aleatoire = Math.random,
  reglage: NiveauControle | number = NIVEAU_PAR_DEFAUT,
): ElementControle[] {
  const niveau = typeof reglage === 'number' ? { ...NIVEAUX.classique, vise: reglage } : NIVEAUX[reglage];
  const vise = niveau.vise;
  const tour = melanger(chapitres, aleatoire);
  const redigees = entrelacer(
    tour.map((c) => melanger(c.controle.map((q) => ({ nature: 'redigee' as const, id: q.id, cle: c.cle, points: q.points })), aleatoire)),
  );
  const qcm = entrelacer(
    tour.map((c) => melanger(c.questions.map((id) => ({ nature: 'qcm' as const, id, cle: c.cle, points: 1 })), aleatoire)),
  );
  const courtes = entrelacer(
    tour.map((c) => melanger((c.cartes ?? []).map((k) => ({ nature: 'courte' as const, id: k.id, cle: c.cle, points: 1 })), aleatoire)),
  );
  const qcmPermis = niveau.qcm ? qcm.length : 0;
  // Pas de questions rédigées au niveau express, sauf s'il n'y a rien d'autre.
  const avecRedigees = niveau.redigee > 0 || courtes.length + qcm.length === 0;

  const cibleRedigee =
    redigees.length === 0 || !avecRedigees
      ? 0
      : Math.min(vise, Math.max(Math.round(vise * niveau.redigee), vise - courtes.length - qcmPermis));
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
  if (choisies.length === 0 && cibleRedigee > 0) {
    const plusCourte = redigees.reduce((a, b) => (b.points < a.points ? b : a));
    if (plusCourte.points <= vise) {
      choisies.push(plusCourte);
      restantes.splice(restantes.indexOf(plusCourte), 1);
      points += plusCourte.points;
    }
  }
  const cibleCourte = Math.min(vise - points, Math.max(Math.round(vise * niveau.courte), vise - points - qcmPermis));
  const courtesChoisies = courtes.slice(0, Math.max(0, cibleCourte));
  points += courtesChoisies.length;
  const qcmChoisis = qcm.slice(0, niveau.qcm ? Math.max(0, vise - points) : 0);
  points += qcmChoisis.length;
  if (avecRedigees) {
    for (const q of [...restantes]) {
      if (points + q.points > vise) continue;
      choisies.push(q);
      restantes.splice(restantes.indexOf(q), 1);
      points += q.points;
    }
  }
  for (const q of courtes.slice(courtesChoisies.length)) {
    if (points >= vise) break;
    courtesChoisies.push(q);
    points++;
  }
  // Niveau sans QCM : seulement s'il n'y a rien d'autre pour arriver au total.
  if (!niveau.qcm) {
    for (const q of qcm) {
      if (points >= vise) break;
      qcmChoisis.push(q);
      points++;
    }
  }
  // Encore des points à prendre : échanger une question rédigée contre une plus longue qui tient.
  for (let essais = 0; avecRedigees && points < vise && essais < 20; essais++) {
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

  // Questions courtes et questions rédigées dans l'ordre des chapitres demandés, puis de leur fichier (l'ordre du cours).
  const rang = new Map<string, number>();
  chapitres.forEach((c, i) => {
    c.controle.forEach((q, j) => rang.set(`${c.cle}|${q.id}`, i * 10_000 + j));
    (c.cartes ?? []).forEach((k, j) => rang.set(`${c.cle}|${k.id}`, i * 10_000 + j));
  });
  const parRang = (a: ElementControle, b: ElementControle) => (rang.get(`${a.cle}|${a.id}`) ?? 0) - (rang.get(`${b.cle}|${b.id}`) ?? 0);
  choisies.sort(parRang);
  courtesChoisies.sort(parRang);
  return [...qcmChoisis, ...courtesChoisies, ...choisies];
}

export function totalPoints(elements: readonly ElementControle[]): number {
  return elements.reduce((s, e) => s + e.points, 0);
}

/** Durée indicative en minutes, arrondie aux 5 minutes du dessus (5 au moins). */
export function dureeIndicative(elements: readonly ElementControle[]): number {
  const secondes = elements.reduce(
    (s, e) =>
      s + (e.nature === 'qcm' ? SECONDES_QCM : e.nature === 'courte' ? SECONDES_COURTE : e.points * SECONDES_PAR_POINT_REDIGE),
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
export type Bareme =
  | { nature: 'qcm'; bonneReponse: number; section: string }
  | { nature: 'courte'; section: string }
  | { nature: 'redigee'; attendus: number; section: string };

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
 * Corrige une copie : un point par QCM juste, un point par question courte jugée juste (case 0
 * cochée), un point par attendu coché ; rien sans réponse écrite. Une question disparue du contenu
 * (barème introuvable) ne compte pas dans le total.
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
    } else if (b.nature === 'courte') {
      const juste = !blanc && (copie.coches[e.id] ?? []).includes(0);
      lignes.push({ element: e, obtenus: juste ? 1 : 0, possibles: 1, section: b.section, blanc });
    } else {
      const coches = new Set((copie.coches[e.id] ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < b.attendus));
      lignes.push({ element: e, obtenus: blanc ? 0 : coches.size, possibles: b.attendus, section: b.section, blanc });
    }
  }
  const points = lignes.reduce((s, l) => s + l.obtenus, 0);
  const total = lignes.reduce((s, l) => s + l.possibles, 0);
  return { lignes, points, total, note: noteSur20(points, total) };
}

// --- Correcteur automatique (partage/correcteur.ts) ---

/** Ce que le correcteur trouve de chaque élément attendu (ou du verso d'une carte) dans une réponse écrite. */
export function analyserEcrit(reponse: string, cles: readonly (readonly string[])[]): ResultatCles[] {
  const r = analyserReponse(reponse);
  return cles.map((c) => chercherCles([...c], r));
}

/** Cases cochées d'office à la remise de la copie : les éléments que le correcteur tient pour présents. */
export function cochesAutomatiques(resultats: readonly ResultatCles[]): number[] {
  return resultats.flatMap((r, i) => (r.present ? [i] : []));
}

/** Une phrase sur la note, comme en marge d'une copie. */
export function appreciation(note: number): { titre: string; conseil: string } {
  if (note >= 16) return { titre: 'Très bon contrôle', conseil: 'Tu maîtrises ce qui était demandé. Continue les cartes pour le garder en mémoire.' };
  if (note >= 13) return { titre: 'Bon contrôle', conseil: 'L’essentiel est su. Revois les parties ci-dessous pour aller chercher les derniers points.' };
  if (note >= 10)
    return { titre: 'Contrôle correct', conseil: 'Les bases sont là, mais plusieurs points manquent. Reprends les parties ci-dessous, puis refais un contrôle.' };
  if (note >= 7)
    return { titre: 'Contrôle fragile', conseil: 'Une partie du cours n’est pas encore sue. Relis la fiche, refais les cartes, puis retente un contrôle.' };
  return { titre: 'Contrôle à reprendre', conseil: 'Le cours n’est pas encore assez su pour ce contrôle. Commence par la fiche et les cartes avant de recommencer.' };
}

export interface BilanType {
  libelle: string;
  obtenus: number;
  possibles: number;
}

/** Points par type de question (QCM, questions courtes, restitution…), dans l'ordre de la copie. */
export function bilanParType(lignes: readonly LigneCorrection[], typeDe: (e: ElementControle) => string): BilanType[] {
  const types = new Map<string, BilanType>();
  for (const l of lignes) {
    const libelle = typeDe(l.element);
    const t = types.get(libelle) ?? { libelle, obtenus: 0, possibles: 0 };
    t.obtenus += l.obtenus;
    t.possibles += l.possibles;
    types.set(libelle, t);
  }
  return [...types.values()];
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
  /** Niveau choisi au départ (classique pour une copie d'avant les niveaux). */
  niveau: NiveauControle;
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
    if (!estObjet(e) || (e.nature !== 'qcm' && e.nature !== 'courte' && e.nature !== 'redigee')) return null;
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
    niveau: estNiveau(brut.niveau) ? brut.niveau : NIVEAU_PAR_DEFAUT,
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
