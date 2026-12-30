// Où l'élève s'est arrêté dans le cours et dans la fiche de chaque chapitre, pour reprendre sa lecture.
// C'est un simple repère d'interface : il est gardé à part de la progression (clé revisions.lecture),
// n'est ni exporté ni importé, et s'efface avec la réinitialisation. Accès au stockage protégés.

export const CLE_LECTURE = 'revisions.lecture';
/** Nombre de repères gardés (les plus récents). */
export const POSITIONS_MAX = 60;

export type OngletLecture = 'cours' | 'fiche';

export interface PositionLecture {
  /** Ancre de la partie lue (titre `##` ou `###` du cours, partie de la fiche). */
  ancre: string;
  /** Titre de cette partie, tel qu'affiché. */
  titre: string;
  /** Date du repère (ms), pour ne garder que les plus récents. */
  quand: number;
}

export type Positions = Record<string, PositionLecture>;

const cleDe = (chapitre: string, onglet: OngletLecture) => `${chapitre}#${onglet}`;
const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Garde les repères bien formés d'un objet lu dans le stockage. */
export function nettoyerPositions(brut: unknown): Positions {
  const positions: Positions = {};
  if (!estObjet(brut)) return positions;
  for (const [cle, p] of Object.entries(brut)) {
    if (
      /#(cours|fiche)$/.test(cle) &&
      estObjet(p) &&
      typeof p.ancre === 'string' &&
      p.ancre !== '' &&
      typeof p.titre === 'string' &&
      typeof p.quand === 'number' &&
      Number.isFinite(p.quand)
    ) {
      positions[cle] = { ancre: p.ancre, titre: p.titre.slice(0, 200), quand: p.quand };
    }
  }
  return positions;
}

/** Ajoute ou remplace un repère, en ne gardant que les `max` plus récents. */
export function avecPosition(
  positions: Positions,
  chapitre: string,
  onglet: OngletLecture,
  position: PositionLecture,
  max = POSITIONS_MAX,
): Positions {
  const toutes = { ...positions, [cleDe(chapitre, onglet)]: position };
  const cles = Object.keys(toutes);
  if (cles.length <= max) return toutes;
  const gardees = cles.sort((a, b) => toutes[b].quand - toutes[a].quand).slice(0, max);
  return Object.fromEntries(gardees.map((c) => [c, toutes[c]]));
}

export function sansPosition(positions: Positions, chapitre: string, onglet: OngletLecture): Positions {
  const reste = { ...positions };
  delete reste[cleDe(chapitre, onglet)];
  return reste;
}

/**
 * Titre (avec son ancre) de la dernière partie dont le haut est passé sous la ligne `limite`
 * (en px depuis le haut de l'écran) : la partie en train d'être lue. Null avant le premier titre.
 */
export function partieCourante(titres: { ancre: string; titre: string; haut: number }[], limite: number) {
  let courante: { ancre: string; titre: string } | null = null;
  for (const t of titres) {
    if (t.haut <= limite) courante = { ancre: t.ancre, titre: t.titre };
    else break;
  }
  return courante;
}

// --- Stockage ---

function lire(): Positions {
  try {
    const brut = localStorage.getItem(CLE_LECTURE);
    return brut ? nettoyerPositions(JSON.parse(brut)) : {};
  } catch {
    return {};
  }
}

function ecrire(positions: Positions): void {
  try {
    if (Object.keys(positions).length === 0) localStorage.removeItem(CLE_LECTURE);
    else localStorage.setItem(CLE_LECTURE, JSON.stringify(positions));
  } catch {
    // Stockage plein ou refusé : le repère est perdu, rien de plus.
  }
}

export function positionDe(chapitre: string, onglet: OngletLecture): PositionLecture | null {
  return lire()[cleDe(chapitre, onglet)] ?? null;
}

export function noterPosition(chapitre: string, onglet: OngletLecture, ancre: string, titre: string, quand = Date.now()): void {
  const positions = lire();
  const actuelle = positions[cleDe(chapitre, onglet)];
  if (actuelle?.ancre === ancre && actuelle.titre === titre) return;
  ecrire(avecPosition(positions, chapitre, onglet, { ancre, titre, quand }));
}

/** Oublie le repère (lecture revenue au début, partie disparue du cours). */
export function oublierPosition(chapitre: string, onglet: OngletLecture): void {
  const positions = lire();
  if (positions[cleDe(chapitre, onglet)]) ecrire(sansPosition(positions, chapitre, onglet));
}

export function effacerPositions(): void {
  ecrire({});
}
