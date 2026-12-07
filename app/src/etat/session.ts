// Session de flashcards : choix des cartes selon le mode, réponses et annulation
// (cahier des charges, sections 10 et 11 ; précisions dans docs/decisions.md).
// Rien ici ne dépend du contenu compilé ni de React : tout se teste avec Vitest.
import { cartesDuJour, derniereReponse, estARevoir, repondre, type CarteRef, type EtatCarte, type Reponse } from './leitner';
import type { Activite, Progression } from './progression';

/**
 * - jour : cartes du jour (à revoir, puis nouvelles jusqu'à la limite quotidienne) ;
 * - tout : toutes les cartes, dans l'ordre du cours ;
 * - ratees : celles dont la dernière réponse est « Raté » ;
 * - libre : révision libre, les plus utiles d'abord, jusqu'au nombre demandé.
 */
export type ModeSession = 'jour' | 'tout' | 'ratees' | 'libre';
export const MODES: readonly ModeSession[] = ['jour', 'tout', 'ratees', 'libre'];

/** Nouvelles cartes qu'on peut encore découvrir aujourd'hui. */
export function nouvellesRestantes(p: Pick<Progression, 'activite' | 'reglages'>, jour: number): number {
  return Math.max(0, p.reglages.nouvellesParJour - (p.activite[jour]?.nouvelles ?? 0));
}

/** Cartes d'une session, dans l'ordre de passage. `cartes` : le périmètre, dans l'ordre du contenu. */
export function choisirCartes(
  mode: ModeSession,
  cartes: CarteRef[],
  p: Pick<Progression, 'cartes' | 'activite' | 'reglages'>,
  jour: number,
  nombre?: number,
): CarteRef[] {
  if (mode === 'jour') {
    const r = cartesDuJour(cartes, p.cartes, jour, nouvellesRestantes(p, jour), p.reglages.melangerMatieres);
    return [...r.aRevoir, ...r.nouvelles];
  }
  if (mode === 'tout') return cartes;
  if (mode === 'ratees') return cartes.filter((c) => derniereReponse(p.cartes[c.id]) === 'rate');
  // Révision libre : à revoir (les plus anciennes d'abord), jamais vues, puis les autres des boîtes basses aux hautes.
  const cle = (e: EtatCarte | undefined): [number, number] => {
    if (!e) return [1, 0];
    if (estARevoir(e, jour)) return [0, e.prochaine];
    return [2, e.boite * 1_000_000 + e.prochaine];
  };
  const triees = cartes
    .map((c, rang) => ({ c, rang, cle: cle(p.cartes[c.id]) }))
    .sort((a, b) => a.cle[0] - b.cle[0] || a.cle[1] - b.cle[1] || a.rang - b.rang)
    .map((x) => x.c);
  return nombre && nombre > 0 ? triees.slice(0, nombre) : triees;
}

/** De quoi revenir sur une réponse (bouton « Annuler »). */
export interface Annulation {
  id: string;
  /** État de la carte avant la réponse (undefined : carte jamais vue). */
  avant: EtatCarte | undefined;
  jour: number;
}

const ACTIVITE_VIDE: Activite = { cartes: 0, nouvelles: 0, questions: 0 };

/** Enregistre une réponse : nouvel état de la carte et activité du jour. */
export function appliquerReponse(
  p: Progression,
  id: string,
  reponse: Reponse,
  jour: number,
): { progression: Progression; annulation: Annulation } {
  const avant = p.cartes[id];
  const a = p.activite[jour] ?? ACTIVITE_VIDE;
  return {
    progression: {
      ...p,
      cartes: { ...p.cartes, [id]: repondre(avant, reponse, jour) },
      activite: { ...p.activite, [jour]: { ...a, cartes: a.cartes + 1, nouvelles: a.nouvelles + (avant ? 0 : 1) } },
    },
    annulation: { id, avant, jour },
  };
}

/**
 * Revient sur une réponse : la carte retrouve son état, et l'activité du jour est diminuée
 * d'autant (sans écraser ce qui a pu être fait entre-temps, dans un autre onglet par exemple).
 */
export function annulerReponse(p: Progression, a: Annulation): Progression {
  const cartes = { ...p.cartes };
  if (a.avant) cartes[a.id] = a.avant;
  else delete cartes[a.id];
  const activite = { ...p.activite };
  const act = activite[a.jour];
  if (act) {
    const corrigee = {
      ...act,
      cartes: Math.max(0, act.cartes - 1),
      nouvelles: Math.max(0, act.nouvelles - (a.avant ? 0 : 1)),
    };
    if (corrigee.cartes + corrigee.nouvelles + corrigee.questions === 0) delete activite[a.jour];
    else activite[a.jour] = corrigee;
  }
  return { ...p, cartes, activite };
}

/** Bilan d'une session : réponses par type. */
export function bilan(reponses: Reponse[]): Record<Reponse, number> {
  const r: Record<Reponse, number> = { rate: 0, difficile: 0, su: 0 };
  for (const x of reponses) r[x]++;
  return r;
}

/** « 4 min 05 s », « 45 s ». */
export function formaterDuree(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  const reste = s % 60;
  return reste === 0 ? `${min} min` : `${min} min ${String(reste).padStart(2, '0')} s`;
}
