// Données dérivées de la progression : cartes du jour, maîtrise, série de jours.
import { useEffect, useMemo, useState } from 'react';
import { tousLesChapitres } from '../contenu';
import type { ChapitreIndex } from '../partage/types';
import { jourDe, prochainChangement } from './jour';
import { cartesDuJour, repartition, type CarteRef, type EtatCarte } from './leitner';
import { useProgression, type Activite, type Progression } from './progression';

/** Jour de révision courant, mis à jour à 4 h et au retour sur l'appli. */
export function useJour(): number {
  const [jour, setJour] = useState(() => jourDe());
  useEffect(() => {
    let minuteur = 0;
    const planifier = () => {
      window.clearTimeout(minuteur);
      const delai = Math.min(prochainChangement().getTime() - Date.now() + 1000, 2 ** 31 - 1);
      minuteur = window.setTimeout(() => {
        setJour(jourDe());
        planifier();
      }, delai);
    };
    const auRetour = () => {
      if (document.visibilityState === 'visible') {
        setJour(jourDe());
        planifier();
      }
    };
    planifier();
    document.addEventListener('visibilitychange', auRetour);
    return () => {
      window.clearTimeout(minuteur);
      document.removeEventListener('visibilitychange', auRetour);
    };
  }, []);
  return jour;
}

export function cartesDe(chapitres: ChapitreIndex[]): CarteRef[] {
  return chapitres.flatMap((c) => c.cartes.map((k) => ({ id: k.id, cle: c.cle, matiere: c.matiere })));
}

export function nouvellesRestantes(p: Progression, jour: number): number {
  return Math.max(0, p.reglages.nouvellesParJour - (p.activite[jour]?.nouvelles ?? 0));
}

export interface CartesDuJour {
  aRevoir: CarteRef[];
  nouvelles: CarteRef[];
  total: number;
  parMatiere: Map<string, number>;
  /** Nombre total de cartes dans le périmètre (niveau choisi). */
  cartesDisponibles: number;
}

/** Cartes du jour pour le niveau choisi sur l'accueil. */
export function useCartesDuJour(): CartesDuJour {
  const p = useProgression();
  const jour = useJour();
  return useMemo(() => {
    const cartes = cartesDe(tousLesChapitres(p.reglages.niveau));
    const r = cartesDuJour(cartes, p.cartes, jour, nouvellesRestantes(p, jour), p.reglages.melangerMatieres);
    const parMatiere = new Map<string, number>();
    for (const c of [...r.aRevoir, ...r.nouvelles]) parMatiere.set(c.matiere, (parMatiere.get(c.matiere) ?? 0) + 1);
    return { ...r, total: r.aRevoir.length + r.nouvelles.length, parMatiere, cartesDisponibles: cartes.length };
  }, [p, jour]);
}

/** Pourcentage de cartes maîtrisées (boîte 4 ou 5), ou null s'il n'y a aucune carte. */
export function maitrise(ids: string[], etats: Record<string, EtatCarte>): number | null {
  if (ids.length === 0) return null;
  return Math.round((repartition(ids, etats).maitrisees / ids.length) * 100);
}

/** Jours d'affilée avec au moins une carte ou une question. Si rien encore aujourd'hui, la série court jusqu'à hier. */
export function serie(activite: Record<string, Activite>, jour: number): number {
  const actif = (j: number) => {
    const a = activite[j];
    return a !== undefined && a.cartes + a.questions > 0;
  };
  let j = actif(jour) ? jour : jour - 1;
  let n = 0;
  while (actif(j)) {
    n++;
    j--;
  }
  return n;
}

/** Temps estimé : dix secondes par carte (cahier des charges, section 10). */
export function dureeEstimee(cartes: number): string {
  const secondes = cartes * 10;
  if (secondes < 60) return 'moins d’une minute';
  const minutes = Math.round(secondes / 60);
  return minutes === 1 ? 'environ 1 minute' : `environ ${minutes} minutes`;
}
