// Correcteur automatique des réponses écrites (mini-contrôles), partagé entre le build et l'appli.
// Le build tire de chaque élément attendu (et du verso de chaque carte) ses « clés » : des mots
// (« électrons »), des valeurs (« #0,20 ») et des formules (« $cu2++2e-=cu ») ; l'appli les cherche
// dans la réponse de l'élève. Sans serveur ni modèle de langue : il repère des mots et des valeurs,
// il ne comprend pas le sens. L'élève garde la main et coche ou décoche (docs/decisions.md, 2027-01-02).
import { sansAccents } from './texte';

/**
 * Clés d'un élément attendu : mots, valeurs (préfixe « # ») et formules (préfixe « $ »). Un mot
 * très courant dans le chapitre (préfixe « ~ ») compte moitié.
 */
export type Cles = string[];

// --- Texte brut d'une source Markdown avec formules ---

const GRECS: Record<string, string> = {
  alpha: 'alpha', beta: 'beta', gamma: 'gamma', Gamma: 'gamma', delta: 'delta', Delta: 'delta',
  epsilon: 'epsilon', varepsilon: 'epsilon', eta: 'eta', theta: 'theta', Theta: 'theta',
  lambda: 'lambda', Lambda: 'lambda', mu: 'mu', nu: 'nu', xi: 'xi', pi: 'pi', Pi: 'pi', rho: 'rho',
  sigma: 'sigma', Sigma: 'sigma', tau: 'tau', phi: 'phi', varphi: 'phi', Phi: 'phi', chi: 'chi',
  psi: 'psi', omega: 'omega', Omega: 'omega',
};
const SYMBOLES: Record<string, string> = {
  times: '×', cdot: '×', div: '/', pm: '±', to: '→', rightarrow: '→', longrightarrow: '→',
  Rightarrow: '→', Longrightarrow: '→', implies: '→', leftarrow: '←', leftrightarrow: '↔',
  Leftrightarrow: '↔', iff: '↔', le: '≤', leq: '≤', leqslant: '≤', ge: '≥', geq: '≥',
  geqslant: '≥', neq: '≠', ne: '≠', approx: '≈', simeq: '≈', infty: 'infini', degree: '°', circ: '°',
  ell: 'l', dots: '...', ldots: '...', cdots: '...', prime: "'", exp: 'exp', ln: 'ln', log: 'log',
  sin: 'sin', cos: 'cos', tan: 'tan', lim: 'lim', max: 'max', min: 'min',
};
/** Lettres grecques tapées par l'élève (λ, Δ…) : écrites en toutes lettres, comme dans les clés. */
const GRECS_UNICODE: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', Γ: 'gamma', δ: 'delta', Δ: 'delta', ε: 'epsilon', η: 'eta',
  θ: 'theta', λ: 'lambda', Λ: 'lambda', μ: 'mu', µ: 'mu', ν: 'nu', ξ: 'xi', π: 'pi', Π: 'pi', ρ: 'rho',
  σ: 'sigma', Σ: 'sigma', τ: 'tau', φ: 'phi', ϕ: 'phi', Φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega', Ω: 'omega',
};

/** Chiffres en exposant ou en indice tapés par l'élève (x², H₂O) : écrits normalement, un caractère pour un. */
const CHIFFRES_HAUTS = '⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉⁺⁻₊₋';
const CHIFFRES_BAS = '01234567890123456789+-+-';
const chiffresSimples = (s: string) => s.replace(/[⁰¹²³⁴-⁹₀-₉⁺⁻₊₋]/g, (c) => CHIFFRES_BAS[CHIFFRES_HAUTS.indexOf(c)] ?? c);

/** Formule LaTeX en texte lisible : « \text{Cu}^{2+} + 2\text{e}^- » → « Cu^2+ + 2e^- ». */
export function latexEnTexte(latex: string): string {
  let s = latex;
  // Commandes dont on garde l'argument (plusieurs passes pour les imbrications).
  for (let i = 0; i < 4; i++) {
    s = s
      .replace(
        /\\(?:text|textbf|textit|textrm|mathrm|mathbf|mathit|mathsf|mathcal|mathbb|operatorname|boldsymbol|vec|overrightarrow|overline|underline|hat|bar|widehat|mbox)\s*\{([^{}]*)\}/g,
        '$1',
      )
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)')
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, 'racine($1)');
  }
  s = s
    .replace(/\{,\}/g, ',')
    .replace(/\\(?:begin|end)\s*\{[^{}]*\}/g, ' ')
    .replace(/&/g, ' ')
    .replace(/\\%/g, '%')
    .replace(/\\(?:quad|qquad)\b/g, ' ')
    .replace(/\\[,;:! ]|~/g, ' ')
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\([A-Za-z]+)/g, (_, nom: string) => (GRECS[nom] ? ` ${GRECS[nom]} ` : SYMBOLES[nom] ? ` ${SYMBOLES[nom]} ` : ' '))
    .replace(/[{}]/g, '')
    .replace(/\\/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

const MATHS = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

const sansMarkdown = (s: string) =>
  s
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/:::[a-z-]*(?:\[[^\]]*\])?/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/==|\*\*|\*|`|~~/g, '');

/**
 * Texte brut d'une source Markdown : avec ses formules écrites en texte (`texte`), sans elles
 * (`horsFormules`), et la liste de ses formules.
 */
export function sourceEnTexte(source: string): { texte: string; horsFormules: string; formules: string[] } {
  const formules: string[] = [];
  const texte = sansMarkdown(
    source.replace(MATHS, (_, bloc?: string, ligne?: string) => {
      const t = latexEnTexte(bloc ?? ligne ?? '');
      formules.push(t);
      return ` ${t} `;
    }),
  );
  return { texte, horsFormules: sansMarkdown(source.replace(MATHS, ' ')), formules };
}

// --- Mots ---

// Mots trop courants pour dire quoi que ce soit (français et anglais), sans accents.
const VIDES = new Set(
  `a à ai aie ainsi alors an apres au aucun aucune aupres auquel aussi autre autres aux auxquels avant avec avoir avait
  avaient ayant bien c ca car ce ceci cela celle celles celui ces cet cette ceux chaque chez ci comme comment d dans de
  des dont donc du elle elles en encore entre es est et etaient etait etant ete etre eu eux faire fait faut il ils j je
  jusqu l la laquelle le lequel les lesquels leur leurs lors lorsqu lorsque lui m ma mais me meme memes mes moi moins mon
  n ne ni non nos notre nous on ont or ou par parce pas peu peut peuvent plus plusieurs pour pourquoi qu quand que quel
  quelle quelles quels qui quoi s sa sans se selon ses si sien soi soit sommes son sont sous suis sur t ta te tel telle
  tels tes toi ton tous tout toute toutes tres tu un une unes uns vers via voici voila vos votre vous y
  capable capables certain certaine certains certaines chose choses cas fois exemple ex etc cf ici surtout souvent
  toujours deja notamment egalement seulement permet permettent grace afin aq
  the a an and or nor of to in on at by for with from as is are was were be been being it its this that these those
  his her hers their theirs he she they them we us you your i me my our not but so than then there which who whom whose
  what when where why how into onto about all also more most very can could would should will shall may might must has
  have had do does did just only such some any each other no yes if because while one`
    .split(/\s+/)
    .filter(Boolean),
);

const SUFFIXES = [
  'issements', 'issement', 'ements', 'ement', 'ations', 'ation', 'atrices', 'atrice', 'ateurs', 'ateur',
  'ances', 'ance', 'ences', 'ence', 'ismes', 'isme', 'istes', 'iste', 'iques', 'ique', 'ives', 'ive',
  'euses', 'euse', 'eurs', 'eur', 'ants', 'ant', 'ents', 'ent', 'ees', 'ee', 'ing', 'ies', 'ie',
  'es', 'er', 'ez', 'ir', 'ed', 'ly', 'e',
];

/** Racine grossière d'un mot sans accents : « céder », « cède », « cèdent » → « ced ». */
export function racine(mot: string): string {
  let m = mot;
  if (m.length > 3 && /[sx]$/.test(m)) m = m.slice(0, -1);
  for (const s of SUFFIXES) {
    if (m.length - s.length >= 3 && m.endsWith(s)) return m.slice(0, -s.length);
  }
  return m;
}

/** Deux mots de même famille (« oxydant » et « oxydation », « capte » et « capter »). */
export function motsProches(a: string, b: string): boolean {
  if (a === b) return true;
  const x = racine(a);
  const y = racine(b);
  if (x === y) return true;
  const court = Math.min(x.length, y.length);
  if (court < 4 || /\d/.test(x) || /\d/.test(y)) return false;
  let i = 0;
  while (i < court && x[i] === y[i]) i++;
  return i >= Math.max(4, court - 1);
}

interface Mot {
  /** Forme comparable : minuscules, sans accents. */
  norme: string;
  /** Forme d'origine en minuscules (pour l'affichage). */
  brut: string;
  debut: number;
  fin: number;
}

const JETON = /[\p{L}\p{N}]+/gu;

/** Mots d'un texte, avec leur position ; « hν » donne « h » et « nu », « 14H » donne « 14 » et « h ». */
function motsDe(texte: string): Mot[] {
  const mots: Mot[] = [];
  for (const m of texte.matchAll(JETON)) {
    const debut = m.index ?? 0;
    const fin = debut + m[0].length;
    const brut = m[0].toLowerCase();
    const parties = sansAccents(chiffresSimples(m[0]).replace(/[α-ωΑ-Ωµϕ]/g, (c) => ` ${GRECS_UNICODE[c] ?? ''} `))
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((p) => {
        const coefficient = /^(\d+)([a-z].*)$/.exec(p);
        return coefficient ? [coefficient[1], coefficient[2]] : [p];
      });
    for (const p of parties) mots.push({ norme: p, brut: parties.length === 1 ? brut : p, debut, fin });
  }
  return mots;
}

const estMotCle = (m: string) => m.length >= 2 && !/^\d+$/.test(m) && !VIDES.has(m);

// --- Valeurs ---

interface Nombre {
  valeur: number;
  /** Écrit sans virgule ni puissance de dix : une date ou un entier, à retrouver exactement. */
  entier: boolean;
  texte: string;
  debut: number;
  fin: number;
}

// « 0,20 », « 1,60 × 10^-19 », « 6,02.10^23 », « 3,2e3 », « 10^-3 », « 12 000 » (espace insécable).
const NOMBRE =
  /(?<![\p{L}\d.,])(?:(\d{1,3}(?:[\u00a0\u202f]\d{3})+|\d+)(?:[.,](\d+))?(?:\s*[x×*·.]\s*10\s*\^\s*\(?\s*([-−–+]?)\s*(\d+)\s*\)?|\s*[eE]([-+−–]?)(\d+)(?![\p{L}]))?|10\s*\^\s*\(?\s*([-−–+]?)\s*(\d+)\s*\)?)/gu;

function nombresDe(texte: string): Nombre[] {
  const nombres: Nombre[] = [];
  for (const m of texte.matchAll(NOMBRE)) {
    const debut = m.index ?? 0;
    const signe = (s: string | undefined) => (s && /[-−–]/.test(s) ? -1 : 1);
    let valeur: number;
    let entier = false;
    if (m[1] !== undefined) {
      const base = Number(`${m[1].replace(/[\u00a0\u202f]/g, '')}${m[2] ? `.${m[2]}` : ''}`);
      const exposant = m[4] !== undefined ? signe(m[3]) * Number(m[4]) : m[6] !== undefined ? signe(m[5]) * Number(m[6]) : null;
      valeur = exposant === null ? base : base * 10 ** exposant;
      entier = m[2] === undefined && exposant === null;
    } else {
      valeur = 10 ** (signe(m[7]) * Number(m[8]));
    }
    if (Number.isFinite(valeur)) nombres.push({ valeur, entier, texte: m[0].trim(), debut, fin: debut + m[0].length });
  }
  return nombres;
}

/** Une valeur qui compte : décimale, avec une puissance de dix, ou au moins 10 (les petits entiers sont des coefficients). */
const significatif = (n: Nombre) => !n.entier || n.valeur >= 10;

/** Même valeur : exactement pour un entier (une date), à 2 % près sinon (arrondis). */
function memesValeurs(attendu: Nombre, lu: Nombre): boolean {
  if (attendu.entier) return lu.valeur === attendu.valeur;
  const a = Math.abs(attendu.valeur);
  const b = Math.abs(lu.valeur);
  return Math.abs(a - b) <= 0.02 * Math.max(a, b);
}

// --- Formules ---

/**
 * Forme compacte d'une formule pour la comparer : sans espaces, sans parenthèses ni signes de
 * multiplication, états physiques retirés, flèches et « = » confondus.
 * « $\text{Cu}^{2+}(\text{aq}) + 2\text{e}^- = \text{Cu}(\text{s})$ » → « cu2++2e-=cu ».
 */
export function signatureDe(texte: string): string {
  return sansAccents(chiffresSimples(texte).replace(/[α-ωΑ-Ωµϕ]/g, (c) => GRECS_UNICODE[c] ?? ''))
    .toLowerCase()
    .replace(/\((?:aq|s|l|g)\)/g, '')
    .replace(/-+>|=+>|[→⟶⇒⇔↔]/g, '=')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/[−–]/g, '-')
    .replace(/\s[x×*·.]\s/g, '')
    .replace(/[\s×*·.,;:!?'"’«»(){}[\]\\_^]/g, '');
}

/**
 * Formule à chercher telle quelle : une relation (« = », « < »…) d'au moins 4 caractères ; s'il n'y a
 * rien d'autre à chercher, toute expression d'au moins 3 caractères (« -1/x2 »).
 */
const formuleUtile = (sig: string, seule = false) =>
  seule ? sig.length >= 3 && /[=+/<>≤≥≠-]/.test(sig) : sig.length >= 4 && /[=<>≤≥≠]/.test(sig);

// --- Clés d'un élément attendu (build) ---

/**
 * Clés d'un élément attendu ou d'un verso de carte, tirées de sa source Markdown : les mots du texte
 * (pas ceux des formules, qui se cherchent en entier), toutes les valeurs qui comptent, et les
 * formules. Les mots déjà dans la consigne (`consigne`) ne comptent pas, sauf s'il ne restait rien
 * d'autre à chercher : l'élève les recopie, ils ne prouvent rien.
 */
export function clesDe(source: string, consigne = '', frequents: ReadonlySet<string> = new Set()): Cles {
  const { texte, horsFormules, formules } = sourceEnTexte(source);
  // Une étiquette en tête (« Unité : mol », « Résultat : … ») dit de quoi il s'agit, pas la réponse.
  const etiquette = /^\s*([^:]{1,60}?)\s+:\s+\S/.exec(source)?.[1] ?? '';
  const dejaDits = motsDe(`${sourceEnTexte(consigne).texte} ${sourceEnTexte(etiquette).horsFormules}`)
    .map((m) => m.norme)
    .filter(estMotCle);
  const mots: Mot[] = [];
  for (const m of motsDe(horsFormules)) {
    if (!estMotCle(m.norme) || mots.some((x) => motsProches(x.norme, m.norme))) continue;
    mots.push(m);
  }
  const nombres: string[] = [];
  for (const n of nombresDe(texte)) if (significatif(n) && !nombres.includes(`#${n.texte}`)) nombres.push(`#${n.texte}`);
  let signatures = [...new Set(formules.map(signatureDe).filter((s) => formuleUtile(s)))].map((s) => `$${s}`);
  if (mots.length === 0 && nombres.length === 0 && signatures.length === 0) {
    signatures = [...new Set(formules.map(signatureDe).filter((s) => formuleUtile(s, true)))].map((s) => `$${s}`);
  }
  const nouveaux = mots.filter((m) => !dejaDits.some((d) => motsProches(d, m.norme)));
  const gardes = nouveaux.length > 0 || nombres.length > 0 || signatures.length > 0 ? nouveaux : mots;
  return [...gardes.map((m) => (frequents.has(racine(m.norme)) ? `~${m.brut}` : m.brut)), ...nombres, ...signatures];
}

/**
 * Racines des mots présents dans au moins `part` des textes d'un chapitre (ses éléments attendus, ou
 * les versos de ses cartes) : « espèce », « chimique »… comptent alors moitié. Rien sous 8 textes.
 */
export function motsFrequents(sources: readonly string[], part = 0.15): Set<string> {
  if (sources.length < 8) return new Set();
  const compte = new Map<string, number>();
  for (const s of sources) {
    const vus = new Set(motsDe(sourceEnTexte(s).horsFormules).map((m) => m.norme).filter(estMotCle).map(racine));
    for (const r of vus) compte.set(r, (compte.get(r) ?? 0) + 1);
  }
  return new Set([...compte].filter(([, n]) => n >= part * sources.length).map(([r]) => r));
}

// --- Recherche dans la réponse de l'élève (appli) ---

export interface ReponseAnalysee {
  mots: Mot[];
  nombres: Nombre[];
  signature: string;
}

export function analyserReponse(reponse: string): ReponseAnalysee {
  return { mots: motsDe(reponse), nombres: nombresDe(chiffresSimples(reponse)), signature: signatureDe(reponse) };
}

/**
 * Formule retrouvée dans la réponse : entière, ou seulement son membre de droite quand celui de
 * gauche n'est qu'un nom de grandeur (« x0=-b/2a » : « -b/2a » suffit).
 */
function formuleDans(signature: string, reponse: string): boolean {
  if (reponse.includes(signature)) return true;
  const membres = signature.split('=');
  return membres.length === 2 && membres[0].length <= 3 && membres[1].length >= 3 && reponse.includes(membres[1]);
}

export interface ResultatCles {
  /**
   * « present » : l'élément est tenu pour présent ; « partiel » : une partie seulement de ses clés
   * est là, ou trop peu de clés pour trancher (l'élève décide) ; « absent » : aucune clé trouvée.
   */
  etat: 'present' | 'partiel' | 'absent';
  /** Raccourci : etat === 'present'. */
  present: boolean;
  /** Clés retrouvées et clés absentes, pour l'affichage (« la formule » pour une formule). */
  trouvees: string[];
  manquantes: string[];
  /** Passages de la réponse qui correspondent à une clé : [début, fin[. */
  passages: [number, number][];
}

/** Part des mots (pondérés) à retrouver pour tenir un élément pour présent. */
export const PART_MOTS = 0.6;

const afficherCle = (c: string) => (c.startsWith('$') ? 'la formule' : c.startsWith('#') || c.startsWith('~') ? c.slice(1) : c);

/**
 * Cherche les clés d'un élément dans une réponse. Présent si sa formule y est, ou si toutes ses
 * valeurs y sont avec assez de ses mots ; un seul mot à chercher ne suffit pas à trancher.
 */
export function chercherCles(cles: Cles, reponse: ReponseAnalysee): ResultatCles {
  const trouvees: string[] = [];
  const manquantes: string[] = [];
  const passages: [number, number][] = [];
  let formuleTrouvee = false;
  let mots = 0;
  let poids = 0;
  let poidsTrouve = 0;
  let valeursManquantes = 0;
  for (const cle of cles) {
    let ok = false;
    if (cle.startsWith('$')) {
      ok = formuleDans(cle.slice(1), reponse.signature);
      formuleTrouvee ||= ok;
    } else if (cle.startsWith('#')) {
      const attendu = nombresDe(cle.slice(1))[0];
      const lus = attendu ? reponse.nombres.filter((n) => memesValeurs(attendu, n)) : [];
      ok = lus.length > 0;
      for (const n of lus) passages.push([n.debut, n.fin]);
      if (!ok) valeursManquantes++;
    } else {
      const frequent = cle.startsWith('~');
      const norme = sansAccents(frequent ? cle.slice(1) : cle).toLowerCase();
      const lus = reponse.mots.filter((m) => motsProches(norme, m.norme));
      ok = lus.length > 0;
      for (const m of lus) passages.push([m.debut, m.fin]);
      mots++;
      poids += frequent ? 0.5 : 1;
      if (ok) poidsTrouve += frequent ? 0.5 : 1;
    }
    (ok ? trouvees : manquantes).push(afficherCle(cle));
  }
  const aDesValeurs = cles.some((c) => c.startsWith('#'));
  const fiable = mots >= 2 || aDesValeurs;
  const present =
    formuleTrouvee || (fiable && valeursManquantes === 0 && poidsTrouve >= PART_MOTS * poids - 1e-9);
  const etat = present ? 'present' : trouvees.length > 0 ? 'partiel' : 'absent';
  return { etat, present, trouvees, manquantes, passages: fusionner(passages) };
}

/** Passages triés, ceux qui se chevauchent réunis. */
export function fusionner(passages: [number, number][]): [number, number][] {
  const tries = [...passages].sort((a, b) => a[0] - b[0]);
  const sortie: [number, number][] = [];
  for (const [d, f] of tries) {
    const dernier = sortie.at(-1);
    if (dernier && d <= dernier[1]) dernier[1] = Math.max(dernier[1], f);
    else sortie.push([d, f]);
  }
  return sortie;
}
