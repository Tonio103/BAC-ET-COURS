// Dessin des schémas Mermaid dans le navigateur (cahier des charges, section 10, onglet Schémas).
// Mermaid, qui est gros, n'est téléchargé qu'au premier schéma affiché. Les dessins se font
// un par un, parce que Mermaid garde une configuration globale, et restent en mémoire.
import type { MermaidConfig } from 'mermaid';
import { FONDS, type CouleursTheme, type Theme } from '../partage/couleurs';

export type ResultatSchema =
  | { ok: true; svg: string; /** id de l'élément <svg>, repris dans ses styles et ses flèches */ id: string }
  | { ok: false; erreur: string; /** Module de dessin non téléchargé : le schéma n'y est pour rien. */ horsConnexion?: true };

const HORS_CONNEXION: ResultatSchema = {
  ok: false,
  erreur: 'Le module de dessin n’a pas pu être téléchargé (hors connexion ?).',
  horsConnexion: true,
};
/** Message du navigateur quand un module importé à la demande ne se télécharge pas (Chrome, Safari, Firefox). */
const MODULE_NON_TELECHARGE = /dynamically imported module|module script failed/i;

type Mermaid = (typeof import('mermaid'))['default'];

let chargement: Promise<Mermaid> | null = null;
function chargerMermaid(): Promise<Mermaid> {
  chargement ??= import('mermaid').then(
    (m) => m.default,
    (e: unknown) => {
      chargement = null; // nouvel essai au prochain schéma (retour de la connexion…)
      throw e;
    },
  );
  return chargement;
}

/**
 * Couleurs des cartes mentales et des frises. Le thème « base » de Mermaid assombrit
 * toujours les couleurs de section qu'on lui donne : on les impose donc par CSS,
 * pour garder le texte lisible (contrastes calculés dans partage/couleurs.ts).
 */
function cssSections(theme: Theme, c: CouleursTheme): string {
  const { texte } = FONDS[theme];
  const regles: string[] = [];
  for (let i = -1; i < 12; i++) {
    regles.push(
      `.section-${i} rect, .section-${i} path, .section-${i} circle, .section-${i} polygon { fill: ${c.teinte}; stroke: ${c.trait}; stroke-width: 1px; }`,
      `.section-${i} text { fill: ${texte}; }`,
      `.section-${i} span { color: ${texte}; }`,
      `.section-${i} line { stroke: ${c.trait}; }`,
      `.section-edge-${i} { stroke: ${c.trait}; }`,
    );
  }
  // La racine d'une carte mentale prend la couleur pleine de la matière.
  regles.push(
    `.section-root rect, .section-root path, .section-root circle, .section-root polygon { fill: ${c.bandeau}; stroke: ${c.bandeau}; }`,
    `.section-root text { fill: ${c.surBandeau}; }`,
    `.section-root span { color: ${c.surBandeau}; }`,
  );
  return regles.join('\n');
}

function configuration(theme: Theme, c: CouleursTheme): MermaidConfig {
  const f = FONDS[theme];
  const police = getComputedStyle(document.documentElement).getPropertyValue('--police').trim() || 'sans-serif';
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    look: 'classic',
    fontFamily: police,
    themeVariables: {
      darkMode: theme === 'sombre',
      fontFamily: police,
      fontSize: '15px',
      background: f.surface,
      primaryColor: c.teinte,
      primaryBorderColor: c.trait,
      primaryTextColor: f.texte,
      secondaryColor: c.teinte,
      secondaryBorderColor: c.trait,
      secondaryTextColor: f.texte,
      tertiaryColor: f.page,
      tertiaryBorderColor: f.discret,
      tertiaryTextColor: f.texte,
      mainBkg: c.teinte,
      nodeBorder: c.trait,
      nodeTextColor: f.texte,
      textColor: f.texte,
      titleColor: f.texte,
      labelTextColor: f.texte,
      lineColor: f.discret,
      arrowheadColor: f.discret,
      edgeLabelBackground: f.surface,
      clusterBkg: f.page,
      clusterBorder: f.discret,
      git0: c.bandeau,
      gitBranchLabel0: c.surBandeau,
      useGradient: false,
      dropShadow: 'none',
    },
    themeCSS: cssSections(theme, c),
    // Réglages plus serrés que ceux de Mermaid : les schémas sont lus sur un téléphone.
    flowchart: { nodeSpacing: 24, rankSpacing: 36, padding: 8, diagramPadding: 4, wrappingWidth: 120 },
    mindmap: { padding: 6, maxNodeWidth: 140 },
    timeline: { width: 120, padding: 4, leftMargin: 0, diagramMarginX: 4, diagramMarginY: 4 },
  };
}

/** Largeur et hauteur naturelles du dessin, lues dans le viewBox du SVG. */
export function tailleNaturelle(svg: string): { largeur: number; hauteur: number } | null {
  const m = /viewBox="\s*[-\d.e]+[\s,]+[-\d.e]+[\s,]+([\d.e]+)[\s,]+([\d.e]+)\s*"/.exec(svg);
  return m ? { largeur: Number(m[1]), hauteur: Number(m[2]) } : null;
}

function messageErreur(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e !== null && 'str' in e) return String((e as { str: unknown }).str);
  return String(e);
}

let compteur = 0;
let file: Promise<unknown> = Promise.resolve();
const enCours = new Map<string, Promise<ResultatSchema>>();
const termines = new Map<string, ResultatSchema>();
const MAX_EN_MEMOIRE = 60;

const cleDe = (code: string, theme: Theme, c: CouleursTheme) => `${theme}|${c.trait}|${c.teinte}|${c.bandeau}|${code}`;

async function dessiner(code: string, theme: Theme, c: CouleursTheme, cle: string): Promise<ResultatSchema> {
  let mermaid: Mermaid;
  try {
    mermaid = await chargerMermaid();
  } catch {
    enCours.delete(cle); // pas gardé : on réessaiera
    return HORS_CONNEXION;
  }
  const id = `schema-mermaid-${++compteur}`;
  let resultat: ResultatSchema;
  try {
    mermaid.initialize(configuration(theme, c));
    const { svg } = await mermaid.render(id, code);
    resultat = { ok: true, svg, id };
  } catch (e) {
    // Mermaid peut laisser son élément de travail dans la page après une erreur.
    document.getElementById(id)?.remove();
    document.getElementById(`d${id}`)?.remove();
    const erreur = messageErreur(e);
    // Chaque type de schéma est un module à part, téléchargé au premier dessin.
    if (MODULE_NON_TELECHARGE.test(erreur)) {
      enCours.delete(cle);
      return HORS_CONNEXION;
    }
    resultat = { ok: false, erreur };
  }
  termines.set(cle, resultat);
  if (termines.size > MAX_EN_MEMOIRE) {
    const plusAncienne = termines.keys().next().value as string;
    termines.delete(plusAncienne);
    enCours.delete(plusAncienne);
  }
  return resultat;
}

/** Dessin déjà fait, pour l'afficher tout de suite sans attente. */
export function schemaEnMemoire(code: string, theme: Theme, c: CouleursTheme): ResultatSchema | undefined {
  return termines.get(cleDe(code, theme, c));
}

/** Dessine un schéma avec les couleurs de la matière ; ne rejette jamais (l'erreur est dans le résultat). */
export function dessinerSchema(code: string, theme: Theme, c: CouleursTheme): Promise<ResultatSchema> {
  const cle = cleDe(code, theme, c);
  const existant = enCours.get(cle);
  if (existant) return existant;
  const tache = file.then(() => dessiner(code, theme, c, cle));
  file = tache;
  enCours.set(cle, tache);
  return tache;
}

/** Copie d'un SVG avec d'autres identifiants, pour l'afficher deux fois dans la page (plein écran). */
export function svgAvecAutreId(resultat: Extract<ResultatSchema, { ok: true }>, suffixe: string): string {
  return resultat.svg.replaceAll(resultat.id, `${resultat.id}-${suffixe}`);
}
