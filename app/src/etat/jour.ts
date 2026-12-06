// Jours de révision. La journée change à 4 h du matin (cahier des charges, section 11) :
// une révision faite tard le soir compte pour le jour même.
// Un jour est un nombre : le nombre de jours écoulés depuis le 1er janvier 1970.

export const HEURE_CHANGEMENT_JOUR = 4;
const MS_PAR_JOUR = 86_400_000;

function numeroDeDate(annee: number, mois: number, jourDuMois: number): number {
  return Math.round(Date.UTC(annee, mois, jourDuMois) / MS_PAR_JOUR);
}

/** Jour de révision d'un instant, en heure locale, avec le changement de jour à 4 h. */
export function jourDe(instant: Date = new Date()): number {
  const d = new Date(instant.getFullYear(), instant.getMonth(), instant.getDate());
  if (instant.getHours() < HEURE_CHANGEMENT_JOUR) d.setDate(d.getDate() - 1);
  return numeroDeDate(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Jour du calendrier (changement à minuit), pour les comptes à rebours. */
export function jourCalendaire(instant: Date = new Date()): number {
  return numeroDeDate(instant.getFullYear(), instant.getMonth(), instant.getDate());
}

/** Instant du prochain changement de jour de révision (le prochain 4 h du matin). */
export function prochainChangement(instant: Date = new Date()): Date {
  const d = new Date(instant.getFullYear(), instant.getMonth(), instant.getDate(), HEURE_CHANGEMENT_JOUR);
  if (d.getTime() <= instant.getTime()) d.setDate(d.getDate() + 1);
  return d;
}

export function jourVersIso(jour: number): string {
  return new Date(jour * MS_PAR_JOUR).toISOString().slice(0, 10);
}

export function isoVersJour(iso: string): number {
  const [a, m, j] = iso.split('-').map(Number);
  return numeroDeDate(a, m - 1, j);
}

/** Lundi = 0 … dimanche = 6. */
export function jourDeLaSemaine(jour: number): number {
  return (new Date(jour * MS_PAR_JOUR).getUTCDay() + 6) % 7;
}

/** « 17 novembre 2026 » (ou sans l'année si `sansAnnee`). */
export function formaterDate(iso: string, sansAnnee = false): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    ...(sansAnnee ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
}

/** « aujourd’hui », « demain », « dans 4 jours ». */
export function formaterEcart(jours: number): string {
  if (jours === 0) return 'aujourd’hui';
  if (jours === 1) return 'demain';
  if (jours === -1) return 'hier';
  return jours > 0 ? `dans ${jours} jours` : `il y a ${-jours} jours`;
}
