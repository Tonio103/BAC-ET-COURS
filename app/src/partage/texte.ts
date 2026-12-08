// Fonctions de texte partagées entre le build (Node) et l'appli (navigateur).

const LIGATURES: Record<string, string> = { œ: 'oe', Œ: 'OE', æ: 'ae', Æ: 'AE', ß: 'ss' };

/** Retire les accents et les ligatures : « Révolution » → « Revolution ». */
export function sansAccents(texte: string): string {
  return texte
    .replace(/[œŒæÆß]/g, (c) => LIGATURES[c] ?? c)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Forme comparable d'un texte : sans accents, en minuscules. */
export function normaliser(texte: string): string {
  return sansAccents(texte).toLowerCase();
}

/** « L'Europe en 1789 » → « l-europe-en-1789 ». Renvoie « section » si rien ne reste. */
export function slug(texte: string): string {
  const s = normaliser(texte)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'section';
}

// Numérotation de plan en tête de titre : « I. », « II - », « A. », « b) », « 1. », « 1.2 », « Partie 1 : ».
// Une année (« 1789 : … ») n'est pas une numérotation : on se limite à deux chiffres.
const NUMEROTATION =
  /^\s*(?:(?:partie|chapitre|section)\s+(?:\d{1,2}|[ivxlc]{1,6})\s*[:.\-–—]?\s+|[ivxlc]{1,6}\s*[.)\-–—]\s+|[a-z]\s*[.)]\s+|\d{1,2}(?:\.\d{1,2})+\.?\s+|\d{1,2}\s*[.)]\s+)/i;

/** Retire la numérotation de plan au début d'un titre. */
export function sansNumerotation(titre: string): string {
  const reste = titre.replace(NUMEROTATION, '');
  return reste.trim() ? reste : titre;
}

/** Ancre d'un titre : sans numérotation, sans accents. « I. La Révolution de 1789 » → « la-revolution-de-1789 ». */
export function ancreDeTitre(titre: string): string {
  return slug(sansNumerotation(titre));
}

/** Attribue des ancres uniques dans un document : un doublon reçoit « -2 », « -3 »… */
export function creerAttributeurAncres(): (titre: string) => string {
  const vues = new Map<string, number>();
  return (titre: string) => {
    const base = ancreDeTitre(titre);
    const n = (vues.get(base) ?? 0) + 1;
    vues.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
}

/** Accord à la française (singulier pour 0 et 1) : pluriel(3, 'carte') → « 3 cartes ». */
export function pluriel(n: number, singulier: string, plurielForme?: string): string {
  return `${n.toLocaleString('fr-FR')} ${accord(n, singulier, plurielForme)}`;
}

/** Le mot seul, accordé au nombre (pluriel à partir de 2, comme en français : « 0 carte », « 1 jour »). */
export function accord(n: number, singulier: string, plurielForme?: string): string {
  return Math.abs(n) >= 2 ? (plurielForme ?? `${singulier}s`) : singulier;
}
