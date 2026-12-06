// Système de Leitner à cinq boîtes (cahier des charges, section 11 ; précisions dans docs/decisions.md).

export type Boite = 1 | 2 | 3 | 4 | 5;
export type Reponse = 'rate' | 'difficile' | 'su';

/** Délai de retour d'une carte, en jours, selon sa boîte. */
export const INTERVALLES: Record<Boite, number> = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };

export interface EtatCarte {
  boite: Boite;
  /** Jour (voir jour.ts) à partir duquel la carte est à revoir. */
  prochaine: number;
  /** Historique compact : « <jour><r|d|s> » à la suite, par exemple « 20428s20431d ». */
  historique: string;
}

const CODES: Record<Reponse, string> = { rate: 'r', difficile: 'd', su: 's' };
const REPONSES: Record<string, Reponse> = { r: 'rate', d: 'difficile', s: 'su' };

/** Nouvel état d'une carte après une réponse donnée le jour `jour`. */
export function repondre(etat: EtatCarte | undefined, reponse: Reponse, jour: number): EtatCarte {
  const historique = `${etat?.historique ?? ''}${jour}${CODES[reponse]}`;
  // Première révision : la carte entre dans la boîte 1 et revient le lendemain, quelle que soit la réponse.
  if (!etat) return { boite: 1, prochaine: jour + 1, historique };
  if (reponse === 'rate') return { boite: 1, prochaine: jour + 1, historique };
  if (reponse === 'difficile') return { boite: etat.boite, prochaine: jour + 1, historique };
  // « Su » sur une carte revue en avance : rien ne change, sinon on monterait les boîtes sans attendre.
  if (etat.prochaine > jour) return { ...etat, historique };
  const boite = Math.min(5, etat.boite + 1) as Boite;
  return { boite, prochaine: jour + INTERVALLES[boite], historique };
}

export function estARevoir(etat: EtatCarte | undefined, jour: number): boolean {
  return etat !== undefined && etat.prochaine <= jour;
}

export function estMaitrisee(etat: EtatCarte | undefined): boolean {
  return etat !== undefined && etat.boite >= 4;
}

/** Réponses d'une carte, de la plus ancienne à la plus récente. */
export function lireHistorique(historique: string): { jour: number; reponse: Reponse }[] {
  return [...historique.matchAll(/(\d+)([rds])/g)].map((m) => ({ jour: Number(m[1]), reponse: REPONSES[m[2]] }));
}

export function derniereReponse(etat: EtatCarte | undefined): Reponse | null {
  if (!etat || !etat.historique) return null;
  return REPONSES[etat.historique.slice(-1)] ?? null;
}

export interface CarteRef {
  id: string;
  /** Clé du chapitre. */
  cle: string;
  matiere: string;
}

/**
 * Cartes du jour, dans l'ordre de passage : d'abord les cartes en retard (les plus anciennes
 * en premier), puis les nouvelles cartes jusqu'à la limite. Avec `melanger`, les nouvelles
 * cartes sont prises à tour de rôle dans chaque matière.
 */
export function cartesDuJour(
  cartes: CarteRef[],
  etats: Record<string, EtatCarte>,
  jour: number,
  nouvellesRestantes: number,
  melanger = false,
): { aRevoir: CarteRef[]; nouvelles: CarteRef[] } {
  const aRevoir = cartes
    .map((c, rang) => ({ c, rang, etat: etats[c.id] }))
    .filter((x) => estARevoir(x.etat, jour))
    .sort((a, b) => a.etat!.prochaine - b.etat!.prochaine || a.rang - b.rang)
    .map((x) => x.c);
  const neuves = cartes.filter((c) => etats[c.id] === undefined);
  const limite = Math.max(0, nouvellesRestantes);
  let nouvelles: CarteRef[];
  if (!melanger) {
    nouvelles = neuves.slice(0, limite);
  } else {
    const parMatiere = new Map<string, CarteRef[]>();
    for (const c of neuves) parMatiere.set(c.matiere, [...(parMatiere.get(c.matiere) ?? []), c]);
    const files = [...parMatiere.values()];
    nouvelles = [];
    for (let i = 0; nouvelles.length < limite && files.some((f) => i < f.length); i++) {
      for (const f of files) if (i < f.length && nouvelles.length < limite) nouvelles.push(f[i]);
    }
  }
  return { aRevoir, nouvelles };
}

/** Répartition des cartes : boîtes 1 à 5 (indices 0 à 4) et cartes jamais vues. */
export function repartition(ids: string[], etats: Record<string, EtatCarte>) {
  const boites = [0, 0, 0, 0, 0];
  let nouvelles = 0;
  for (const id of ids) {
    const e = etats[id];
    if (e) boites[e.boite - 1]++;
    else nouvelles++;
  }
  return { boites, nouvelles, maitrisees: boites[3] + boites[4], total: ids.length };
}
