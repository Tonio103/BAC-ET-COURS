// Conversion du Markdown de contenu/ en HTML, au moment du build.
// Gère : ancres des titres, marqueurs [illisible] / [incertain : …], repères de photos,
// encadrés (:::encadre[Titre]), bloc :::hors-cours de la fiche, définitions « **Terme** : … ».
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import { findAndReplace, type RegExpMatchObject } from 'mdast-util-find-and-replace';
import { toString } from 'mdast-util-to-string';
import { VFile } from 'vfile';
import type { Root, RootContent, Nodes, Paragraph, PhrasingContent, Text, Heading } from 'mdast';
import type { ContainerDirective, LeafDirective, TextDirective } from 'mdast-util-directive';
import type { Element, ElementContent, Root as RacineHtml } from 'hast';
import { creerAttributeurAncres } from '../../app/src/partage/texte';
import type { EntreeSommaire, PartieFiche } from '../../app/src/partage/types';

export interface Message {
  niveau: 'erreur' | 'avertissement';
  message: string;
  ligne?: number;
}

export interface MarqueurTrouve {
  numero: number;
  marqueur: string;
  extrait: string;
  ancre: string | null;
  titreSection: string | null;
  photo: string | null;
  ligne?: number;
}

/** [illisible] ou [incertain : lecture 1 / lecture 2] */
export const REGEX_MARQUEUR = /\[(?:illisible|incertain\s*:[^\]\n]*)\]/g;

const REGEX_LISTE_PHOTOS = /^<!--\s*photos\s*:\s*([\s\S]*?)\s*-->$/i;
const REGEX_REPERE_PHOTO = /^<!--\s*photo\s*:\s*([^\s>]+)\s*-->$/i;
const REGEX_COMMENTAIRE = /^<!--[\s\S]*-->$/;

const analyseur = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkDirective).freeze();
/**
 * Une formule centrée ($$…$$) ou un tableau trop large pour l'écran défile horizontalement :
 * il doit pouvoir recevoir le focus pour qu'on le fasse défiler au clavier.
 */
function rehypeBlocsDefilables() {
  return (arbre: RacineHtml) => {
    visit(arbre, 'element', (el: Element) => {
      const classes = el.properties.className;
      if (el.tagName === 'table' || (Array.isArray(classes) && classes.includes('katex-display'))) {
        el.properties.tabIndex = 0;
        return SKIP;
      }
    });
  };
}

/**
 * Bloc ```mermaid du cours : une <figure class="schema-cours"> que l'appli dessine.
 * Le code reste dedans : l'appli le lit, et l'affiche si le dessin échoue.
 */
function rehypeSchemasMermaid() {
  return (arbre: RacineHtml) => {
    visit(arbre, 'element', (el: Element, i, parent) => {
      if (el.tagName !== 'pre' || !parent || i === undefined) return;
      const code = el.children[0];
      if (code?.type !== 'element' || code.tagName !== 'code') return;
      const classes = code.properties.className;
      if (!Array.isArray(classes) || !classes.includes('language-mermaid')) return;
      const figure: Element = {
        type: 'element',
        tagName: 'figure',
        properties: { className: ['schema-cours'] },
        children: [{ ...el, properties: { className: ['schema-source'] } }],
      };
      parent.children[i] = figure;
      return SKIP;
    });
  };
}

/**
 * Accessibilité du HTML produit par GFM :
 * - une case de liste de tâches (« - [ ] ») devient un carré dessiné, avec « À faire : » ou
 *   « Fait : » pour les lecteurs d'écran, au lieu d'une case à cocher désactivée sans libellé ;
 * - une cellule d'en-tête vide (tableau de signes ou de variations) devient une cellule ordinaire.
 */
function rehypeAccessibilite() {
  return (arbre: RacineHtml) => {
    visit(arbre, 'element', (el: Element, i, parent) => {
      if (el.tagName === 'input' && el.properties.type === 'checkbox' && parent && i !== undefined) {
        const cochee = Boolean(el.properties.checked);
        const remplacement: ElementContent[] = [
          {
            type: 'element',
            tagName: 'span',
            properties: { className: cochee ? ['case-liste', 'case-liste-cochee'] : ['case-liste'], ariaHidden: 'true' },
            children: [],
          },
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['visuellement-cache'] },
            children: [{ type: 'text', value: cochee ? 'Fait : ' : 'À faire : ' }],
          },
        ];
        parent.children.splice(i, 1, ...remplacement);
        return [SKIP, i + remplacement.length];
      }
      if (el.tagName === 'th' && el.children.every((n) => n.type === 'text' && !n.value.trim())) {
        el.tagName = 'td';
      }
    });
  };
}

/** Balises dont le texte est laissé tel quel (code, formules). */
const BALISES_BRUTES = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style']);

/**
 * Espaces insécables du français, seulement là où le texte a déjà une espace :
 * après « et avant », : ; ! ?. Aucun caractère visible ne change ; on empêche
 * seulement qu'un « : » ou un « » » se retrouve seul en début de ligne.
 */
export function insecables(texte: string): string {
  return texte
    .replace(/«[ \n]+/g, '«\u00A0')
    .replace(/[ \n]+»/g, '\u00A0»')
    .replace(/[ \n]+([:;!?])/g, '\u00A0$1');
}

function rehypeEspacesInsecables() {
  const parcourir = (enfants: ElementContent[]) => {
    for (const n of enfants) {
      if (n.type === 'text') n.value = insecables(n.value);
      else if (n.type === 'element') {
        const classes = n.properties.className;
        const katex = Array.isArray(classes) && classes.some((c) => String(c).startsWith('katex'));
        if (!katex && !BALISES_BRUTES.has(n.tagName)) parcourir(n.children);
      }
    }
  };
  return (arbre: RacineHtml) => {
    parcourir(arbre.children.filter((n): n is ElementContent => n.type === 'element' || n.type === 'text'));
  };
}

const versHtml = unified()
  .use(remarkRehype)
  .use(rehypeKatex)
  .use(rehypeBlocsDefilables)
  .use(rehypeAccessibilite)
  .use(rehypeSchemasMermaid)
  .use(rehypeEspacesInsecables)
  .use(rehypeStringify)
  .freeze();

/**
 * `$$…$$` seul dans son paragraphe, même sur une seule ligne : une formule centrée,
 * comme avec `$$` sur des lignes à part (remark-math en ferait une formule en ligne).
 */
function centrerFormulesSeules(arbre: Root, source: string) {
  visit(arbre, 'paragraph', (p: Paragraph, i, parent) => {
    if (!parent || i === undefined) return;
    const enfants = p.children.filter((n) => n.type !== 'text' || n.value.trim() !== '');
    const formule = enfants[0];
    if (enfants.length !== 1 || formule.type !== 'inlineMath') return;
    const debut = formule.position?.start.offset;
    if (debut === undefined || !source.startsWith('$$', debut)) return;
    const bloc = analyseur.parse(`$$\n${formule.value}\n$$`).children[0];
    if (bloc?.type !== 'math') return;
    bloc.position = p.position;
    (parent.children as RootContent[])[i] = bloc;
    return SKIP;
  });
}

/**
 * Mots surlignés au « stabilo » : `==mot important==`, à l'intérieur d'un même texte
 * (on peut écrire `**==mot==**`, pas `==**mot**==`). Rendu en <mark class="stabilo">.
 * Le texte du cours ne change pas : seuls les `==` sont ajoutés.
 */
export const REGEX_STABILO = /==(?=\S)((?:[^=\n]|=(?!=))*?[^\s=])==/g;

function surlignerStabilo(arbre: Root) {
  findAndReplace(arbre, [
    [
      REGEX_STABILO,
      (_tout: string, mots: string) =>
        // Un nœud « emphasis » renommé en <mark>, comme pour les marqueurs (voir rendreCours).
        ({
          type: 'emphasis',
          data: { hName: 'mark', hProperties: { className: ['stabilo'] } },
          children: [{ type: 'text', value: mots }],
        }) as PhrasingContent,
    ],
  ]);
}

const estStabilo = (n: Nodes) => {
  if (n.type !== 'emphasis' || n.data?.hName !== 'mark') return false;
  const classes = n.data.hProperties?.className;
  return Array.isArray(classes) && classes.includes('stabilo');
};

/** `==` resté seul (surlignage mal fermé ou coupé par une mise en forme) et surlignage dans un titre. */
function verifierStabilo(arbre: Root, messages: Message[]) {
  visit(arbre, 'text', (t: Text) => {
    if (t.value.includes('==')) {
      messages.push({
        niveau: 'avertissement',
        message: `surlignage « == » mal fermé ou coupé par une mise en forme : ${t.value.trim().slice(0, 50)}`,
        ligne: t.position?.start.line,
      });
    }
  });
  visit(arbre, 'heading', (h: Heading) => {
    let dedans = false;
    visit(h, (n) => {
      if (estStabilo(n as Nodes)) dedans = true;
    });
    if (dedans) {
      messages.push({ niveau: 'avertissement', message: 'pas de surlignage « == » dans un titre', ligne: h.position?.start.line });
    }
  });
}

function analyser(source: string): Root {
  const arbre = analyseur.parse(source);
  centrerFormulesSeules(arbre, source);
  surlignerStabilo(arbre);
  return arbre;
}

/** Convertit un arbre mdast en HTML ; les erreurs de formules KaTeX remontent dans `messages`. */
function html(arbre: Root, messages: Message[]): string {
  const fichier = new VFile();
  const hast = versHtml.runSync(structuredClone(arbre), fichier);
  const sortie = String(versHtml.stringify(hast, fichier));
  for (const m of fichier.messages) {
    const cause = m.cause instanceof Error ? m.cause.message : m.reason;
    messages.push({ niveau: 'erreur', message: `formule LaTeX illisible : ${cause}`, ligne: m.line ?? undefined });
  }
  return sortie;
}

// Nœuds dont les enfants sont des blocs : on sépare leurs textes par une espace
// (toString de mdast colle « italique » et « liste » en « italiqueliste »).
const CONTENEURS_DE_BLOCS = new Set([
  'root',
  'list',
  'listItem',
  'blockquote',
  'table',
  'tableRow',
  'containerDirective',
  'footnoteDefinition',
]);

const SYMBOLES: Record<string, string> = {
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  approx: '≈', simeq: '≃', equiv: '≡', infty: '∞', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒',
  Leftrightarrow: '⇔', iff: '⇔', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', emptyset: '∅',
  forall: '∀', exists: '∃', sum: 'Σ', prod: 'Π', int: '∫', partial: '∂', nabla: '∇', degree: '°', circ: '°',
  alpha: 'α', beta: 'β', gamma: 'γ', Gamma: 'Γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ', lambda: 'λ', Lambda: 'Λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
  Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ', varphi: 'φ', Phi: 'Φ', chi: 'χ', psi: 'ψ',
  Psi: 'Ψ', omega: 'ω', Omega: 'Ω', ldots: '…', dots: '…', cdots: '…', quad: ' ', qquad: ' ',
};

/**
 * Texte lisible d'une formule LaTeX, pour la recherche et les extraits :
 * « \frac{\text{masse}}{\text{volume}} \times 100 » → « (masse) / (volume) × 100 ».
 */
export function texteFormule(latex: string): string {
  let t = latex.replace(
    /\\(?:text|textbf|textit|mathrm|mathbf|mathit|mathbb|operatorname|vec|overrightarrow|bar|hat)\s*\{([^{}]*)\}/g,
    '$1',
  );
  for (let i = 0; i < 4 && /\\[dt]?frac/.test(t); i++) {
    t = t.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1) / ($2)');
  }
  t = t.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
  t = t.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, '');
  t = t.replace(/\\([a-zA-Z]+)/g, (_, nom: string) => SYMBOLES[nom] ?? ' ');
  t = t.replace(/\\[,;:! ]/g, ' ').replace(/\\\\/g, ' ').replace(/[{}&]/g, '');
  return espacesNormalises(t);
}

/** Texte lisible d'un nœud, blocs séparés par des espaces, sans HTML brut ni code Mermaid. */
export function texteDe(noeud: Nodes): string {
  if (noeud.type === 'html') return '';
  if (noeud.type === 'code' && noeud.lang === 'mermaid') return '';
  if (noeud.type === 'math' || noeud.type === 'inlineMath') return texteFormule(noeud.value);
  if (noeud.type === 'break') return ' ';
  if ('value' in noeud && typeof noeud.value === 'string') return noeud.value;
  if ('children' in noeud) {
    const separateur = CONTENEURS_DE_BLOCS.has(noeud.type) ? ' ' : '';
    return (noeud.children as Nodes[]).map(texteDe).join(separateur);
  }
  return '';
}

const espacesNormalises = (texte: string) => texte.replace(/\s+/g, ' ').trim();

function aDesFormules(arbre: Nodes): boolean {
  let trouve = false;
  visit(arbre, (n) => {
    if (n.type === 'math' || n.type === 'inlineMath') trouve = true;
  });
  return trouve;
}

function etiquetteDirective(noeud: ContainerDirective): string | null {
  const premier = noeud.children[0];
  if (premier && premier.type === 'paragraph' && premier.data?.directiveLabel) {
    noeud.children.shift();
    return toString(premier).trim() || null;
  }
  return null;
}

const ENCADRES: Record<string, string> = {
  encadre: 'Encadré',
  'a-retenir': 'À retenir',
  definition: 'Définition',
  exemple: 'Exemple',
  methode: 'Méthode',
  remarque: 'Remarque',
};

/**
 * Traite les directives : encadrés reconnus, :::hors-cours (fiche seulement),
 * directives inconnues remises en texte brut (« Ex:Paris » ne doit pas disparaître).
 */
function traiterDirectives(arbre: Root, source: string, contexte: 'cours' | 'fiche' | 'ligne', messages: Message[]) {
  visit(arbre, (noeud, index, parent) => {
    if (noeud.type !== 'containerDirective' && noeud.type !== 'leafDirective' && noeud.type !== 'textDirective') return;
    const directive = noeud as ContainerDirective | LeafDirective | TextDirective;
    const ligne = directive.position?.start.line;
    if (directive.type === 'containerDirective') {
      if (directive.name === 'hors-cours') {
        if (contexte !== 'fiche') {
          messages.push({ niveau: 'erreur', message: 'le bloc :::hors-cours n’a sa place que dans fiche.md', ligne });
        }
        directive.data = {
          hName: 'aside',
          hProperties: { className: ['hors-cours'], 'aria-label': 'Compléments et points à vérifier' },
        };
        directive.children.unshift({
          type: 'paragraph',
          data: { hName: 'p', hProperties: { className: ['hors-cours-titre'] } },
          children: [{ type: 'text', value: 'Compléments et points à vérifier' }],
        });
        return;
      }
      if (directive.name in ENCADRES) {
        const titre = etiquetteDirective(directive) ?? ENCADRES[directive.name];
        directive.data = { hName: 'aside', hProperties: { className: ['encadre', `encadre-${directive.name}`] } };
        directive.children.unshift({
          type: 'paragraph',
          data: { hName: 'p', hProperties: { className: ['encadre-titre'] } },
          children: [{ type: 'text', value: titre }],
        });
        return;
      }
      messages.push({ niveau: 'erreur', message: `bloc :::${directive.name} inconnu`, ligne });
      directive.data = { hName: 'div' };
      return;
    }
    // Directive de texte ou de feuille inconnue : on remet le texte d'origine.
    if (parent && typeof index === 'number' && directive.position) {
      const brut = source.slice(directive.position.start.offset, directive.position.end.offset);
      const remplacement: Text = { type: 'text', value: brut };
      if (directive.type === 'leafDirective') {
        parent.children[index] = { type: 'paragraph', children: [remplacement] } as RootContent;
      } else {
        parent.children[index] = remplacement as RootContent;
      }
      return SKIP;
    }
  });
}

/** Repères de photo, liste des photos en tête, HTML brut (refusé). */
function traiterHtml(arbre: Root, messages: Message[]) {
  const liste: string[] = [];
  let listeTrouvee = false;
  const reperes: string[] = [];
  visit(arbre, 'html', (noeud, index, parent) => {
    const valeur = noeud.value.trim();
    const ligne = noeud.position?.start.line;
    const mListe = REGEX_LISTE_PHOTOS.exec(valeur);
    const mRepere = REGEX_REPERE_PHOTO.exec(valeur);
    if (mListe) {
      listeTrouvee = true;
      liste.push(...mListe[1].split(/[,\s]+/).filter(Boolean));
    } else if (mRepere) {
      reperes.push(mRepere[1]);
    } else if (!REGEX_COMMENTAIRE.test(valeur)) {
      messages.push({ niveau: 'avertissement', message: `HTML brut ignoré : ${valeur.slice(0, 40)}`, ligne });
    }
    if (parent && typeof index === 'number') {
      parent.children.splice(index, 1);
      return [SKIP, index];
    }
  });
  return { liste: listeTrouvee ? liste : null, reperes };
}

/** Texte d'une partie (cours ou fiche), pour la recherche. */
export interface PassageTexte {
  /** Ancre du titre, ou null pour le texte placé avant le premier titre. */
  ancre: string | null;
  titre: string | null;
  /** Pour une sous-partie « ### » : le titre « ## » au-dessus. */
  parent: string | null;
  texte: string;
}

/** Encadré :::methode du cours, rendu à part pour l'espace Bac. */
export interface MethodeLue {
  /** Ancre de la partie où se trouve l'encadré (null avant le premier titre). */
  ancre: string | null;
  titre: string;
  html: string;
}

export interface ResultatCours {
  html: string;
  methodes: MethodeLue[];
  sommaire: EntreeSommaire[];
  /** Toutes les ancres de titres (## et ###). */
  ancres: Map<string, string>;
  /** Texte de chaque partie, dans l'ordre (un passage par titre ## ou ###). */
  passages: PassageTexte[];
  marqueurs: MarqueurTrouve[];
  photosListe: string[] | null;
  photosReperes: string[];
  schemasMermaid: { code: string; ligne?: number }[];
  formules: boolean;
  messages: Message[];
}

const BLOCS_CONTEXTE = new Set(['paragraph', 'heading', 'tableCell', 'listItem', 'blockquote']);

function extraitAutour(match: RegExpMatchObject, marqueur: string): string {
  const pile = match.stack as Nodes[];
  let bloc: Nodes | undefined;
  for (let i = pile.length - 1; i >= 0; i--) {
    if (BLOCS_CONTEXTE.has(pile[i].type)) {
      bloc = pile[i];
      break;
    }
  }
  const texte = espacesNormalises(bloc ? texteDe(bloc) : match.input);
  const position = texte.indexOf(marqueur);
  if (position < 0) return texte.slice(0, 140);
  const debut = Math.max(0, position - 60);
  const fin = Math.min(texte.length, position + marqueur.length + 60);
  return `${debut > 0 ? '…' : ''}${texte.slice(debut, fin)}${fin < texte.length ? '…' : ''}`;
}

/** Rend cours.md : ancres, sommaire, marqueurs à vérifier reliés à leur photo. */
export function rendreCours(source: string): ResultatCours {
  const messages: Message[] = [];
  const arbre = analyser(source);
  verifierStabilo(arbre, messages);
  traiterDirectives(arbre, source, 'cours', messages);

  const attribuer = creerAttributeurAncres();
  const ancres = new Map<string, string>();
  const sommaire: EntreeSommaire[] = [];
  const marqueurs: MarqueurTrouve[] = [];
  const schemasMermaid: { code: string; ligne?: number }[] = [];
  const photosReperes: string[] = [];
  let photosListe: string[] | null = null;

  let ancreCourante: string | null = null;
  let titreCourant: string | null = null;
  let photoCourante: string | null = null;
  const encadresMethode: { ancre: string | null; titre: string; noeud: ContainerDirective }[] = [];
  let titrePartie: string | null = null;
  const passages: PassageTexte[] = [{ ancre: null, titre: null, parent: null, texte: '' }];
  const ajouterTexte = (texte: string) => {
    const dernier = passages[passages.length - 1];
    dernier.texte = espacesNormalises(`${dernier.texte} ${texte}`);
  };

  // Parcours des blocs de premier niveau, dans l'ordre, pour savoir à quelle partie
  // et à quelle photo appartient chaque passage.
  const enfants: RootContent[] = [];
  for (const bloc of arbre.children) {
    if (bloc.type === 'html') {
      const valeur = bloc.value.trim();
      const mListe = REGEX_LISTE_PHOTOS.exec(valeur);
      const mRepere = REGEX_REPERE_PHOTO.exec(valeur);
      if (mListe) photosListe = [...(photosListe ?? []), ...mListe[1].split(/[,\s]+/).filter(Boolean)];
      else if (mRepere) {
        photoCourante = mRepere[1];
        photosReperes.push(mRepere[1]);
      } else if (!REGEX_COMMENTAIRE.test(valeur)) {
        messages.push({
          niveau: 'avertissement',
          message: `HTML brut ignoré : ${valeur.slice(0, 40)}`,
          ligne: bloc.position?.start.line,
        });
      }
      continue;
    }
    if (bloc.type === 'heading') {
      const titre = toString(bloc).trim();
      const ligne = bloc.position?.start.line;
      if (bloc.depth === 1) {
        messages.push({ niveau: 'avertissement', message: 'titre « # » inattendu : les parties sont en « ## »', ligne });
      }
      if (bloc.depth === 2 || bloc.depth === 3) {
        const ancre = attribuer(titre);
        bloc.data = { ...bloc.data, hProperties: { ...(bloc.data?.hProperties ?? {}), id: ancre } };
        ancres.set(ancre, titre);
        sommaire.push({ niveau: bloc.depth, titre, ancre });
        ancreCourante = ancre;
        titreCourant = titre;
        if (bloc.depth === 2) titrePartie = titre;
        passages.push({ ancre, titre, parent: bloc.depth === 3 ? titrePartie : null, texte: '' });
      } else {
        ajouterTexte(texteDe(bloc));
      }
    } else {
      ajouterTexte(texteDe(bloc));
    }
    visit(bloc, 'code', (code) => {
      if (code.lang === 'mermaid') schemasMermaid.push({ code: code.value, ligne: code.position?.start.line });
    });
    // Copie prise avant le repérage des marqueurs : « [illisible] » y reste écrit tel quel.
    visit(bloc, 'containerDirective', (encadre: ContainerDirective) => {
      if (encadre.name !== 'methode') return;
      encadresMethode.push({ ancre: ancreCourante, titre: toString(encadre.children[0]).trim(), noeud: structuredClone(encadre) });
      return SKIP;
    });
    findAndReplace(bloc, [
      [
        REGEX_MARQUEUR,
        (valeur: string, match: RegExpMatchObject) => {
          const numero = marqueurs.length + 1;
          const texte = match.stack[match.stack.length - 1] as Text;
          marqueurs.push({
            numero,
            marqueur: valeur,
            extrait: extraitAutour(match, valeur),
            ancre: ancreCourante,
            titreSection: titreCourant,
            photo: photoCourante,
            ligne: texte.position?.start.line,
          });
          const proprietes: Record<string, string> = {
            className: 'a-verifier',
            'data-marqueur': String(numero),
            tabIndex: '0',
            role: 'button',
          };
          if (photoCourante) proprietes['data-photo'] = photoCourante;
          // Un nœud « emphasis » renommé en <mark> : un nœud texte serait fusionné avec ses voisins
          // par findAndReplace, et son data perdu.
          return {
            type: 'emphasis',
            data: { hName: 'mark', hProperties: proprietes },
            children: [{ type: 'text', value: valeur }],
          } as PhrasingContent;
        },
      ],
    ]);
    enfants.push(bloc);
  }
  arbre.children = enfants;
  // HTML en ligne restant (rare) : retiré avec avertissement.
  traiterHtml(arbre, messages);

  const brut = source.match(REGEX_MARQUEUR)?.length ?? 0;
  if (brut !== marqueurs.length) {
    messages.push({
      niveau: 'avertissement',
      message: `${brut} marqueurs dans le texte, ${marqueurs.length} repérés à l’affichage (marqueur coupé par une mise en forme ?)`,
    });
  }

  return {
    html: html(arbre, messages),
    // Les erreurs de formules d'un encadré sont déjà signalées avec le reste du cours.
    methodes: encadresMethode.map((m) => ({ ancre: m.ancre, titre: m.titre, html: html({ type: 'root', children: [m.noeud] }, []) })),
    sommaire,
    ancres,
    // Le texte d'avant le premier titre n'est gardé que s'il existe.
    passages: passages.filter((p) => p.ancre !== null || p.texte !== ''),
    marqueurs,
    photosListe,
    photosReperes,
    schemasMermaid,
    formules: aDesFormules(arbre),
    messages,
  };
}

/**
 * Dans la fiche, « **Terme** : définition » : la définition est entourée de
 * <span class="definition"><span class="definition-texte"> pour le mode « Cacher les définitions ».
 * Accepte aussi « **Terme :** définition » et « **Term**: definition ».
 */
function marquerDefinitions(arbre: Root): number {
  let total = 0;
  visit(arbre, 'paragraph', (paragraphe: Paragraph) => {
    const [premier, second, ...reste] = paragraphe.children;
    if (!premier || premier.type !== 'strong') return;
    const dernierDuTerme = premier.children[premier.children.length - 1];
    let apres: PhrasingContent[] | null = null;
    let separateur = '';
    if (dernierDuTerme?.type === 'text' && /\s*:\s*$/.test(dernierDuTerme.value) && second) {
      // « **Terme :** définition » : l'espace avant la définition reste hors du <span>.
      const debut = second.type === 'text' ? ({ ...second, value: second.value.replace(/^\s+/, '') } as Text) : second;
      apres = [...(debut.type === 'text' && !debut.value ? [] : [debut]), ...reste];
    } else if (second?.type === 'text' && /^\s*:/.test(second.value)) {
      // « **Terme** : définition »
      const m = /^(\s*:\s*)([\s\S]*)$/.exec(second.value)!;
      separateur = m[1];
      apres = [...(m[2] ? [{ type: 'text', value: m[2] } as Text] : []), ...reste];
    }
    if (!apres || apres.length === 0) return;
    const texteDefinition = apres.map((n) => toString(n)).join('').trim();
    if (!texteDefinition) return;
    total++;
    // Le texte est dans un second <span> : en mode « cacher », on masque ce texte
    // (il sort aussi de l'arbre d'accessibilité) et on garde le cadre cliquable.
    const span = {
      type: 'emphasis',
      data: { hName: 'span', hProperties: { className: ['definition'] } },
      children: [
        {
          type: 'emphasis',
          data: { hName: 'span', hProperties: { className: ['definition-texte'] } },
          children: apres,
        },
      ],
    } as PhrasingContent;
    paragraphe.children = [premier, ...(separateur ? [{ type: 'text', value: separateur } as Text] : [{ type: 'text', value: ' ' } as Text]), span];
    return SKIP;
  });
  return total;
}

export interface ResultatFiche {
  intro: string | null;
  parties: PartieFiche[];
  horsCours: string | null;
  /** Texte de l'introduction et de chaque partie, pour la recherche (sans le bloc hors cours). */
  passages: PassageTexte[];
  definitions: number;
  formules: boolean;
  messages: Message[];
}

/** Rend fiche.md : une partie par titre « ## », bloc hors cours à part. */
export function rendreFiche(source: string): ResultatFiche {
  const messages: Message[] = [];
  const arbre = analyser(source);
  verifierStabilo(arbre, messages);
  traiterDirectives(arbre, source, 'fiche', messages);
  traiterHtml(arbre, messages);
  const definitions = marquerDefinitions(arbre);

  const attribuer = creerAttributeurAncres();
  const groupes: { titre: string | null; ancre: string | null; blocs: RootContent[] }[] = [
    { titre: null, ancre: null, blocs: [] },
  ];
  const horsCours: RootContent[] = [];
  arbre.children.forEach((bloc, i) => {
    if (bloc.type === 'containerDirective' && bloc.name === 'hors-cours') {
      const restantsUtiles = arbre.children.slice(i + 1).filter((b) => !(b.type === 'containerDirective' && b.name === 'hors-cours'));
      if (restantsUtiles.length > 0) {
        messages.push({
          niveau: 'avertissement',
          message: 'le bloc :::hors-cours doit être à la fin de la fiche',
          ligne: bloc.position?.start.line,
        });
      }
      horsCours.push(bloc);
      return;
    }
    if (bloc.type === 'heading' && bloc.depth === 2) {
      const titre = toString(bloc).trim();
      groupes.push({ titre, ancre: attribuer(titre), blocs: [] });
      return;
    }
    if (bloc.type === 'heading' && bloc.depth === 1) {
      messages.push({ niveau: 'avertissement', message: 'titre « # » inattendu dans la fiche', ligne: bloc.position?.start.line });
    }
    groupes[groupes.length - 1].blocs.push(bloc);
  });
  if (horsCours.length > 1) {
    messages.push({ niveau: 'avertissement', message: 'plusieurs blocs :::hors-cours : un seul est attendu' });
  }

  const [introGroupe, ...partiesGroupes] = groupes;
  const intro = introGroupe.blocs.length ? html({ type: 'root', children: introGroupe.blocs }, messages) : null;
  const parties = partiesGroupes.map((g) => ({
    titre: g.titre ?? '',
    ancre: g.ancre ?? '',
    html: html({ type: 'root', children: g.blocs }, messages),
  }));
  if (parties.length === 0) {
    messages.push({ niveau: 'avertissement', message: 'aucune partie « ## » dans la fiche' });
  }
  const passages: PassageTexte[] = groupes
    .map((g) => ({
      ancre: g.ancre,
      titre: g.titre,
      parent: null,
      texte: espacesNormalises(g.blocs.map(texteDe).join(' ')),
    }))
    .filter((p) => p.ancre !== null || p.texte !== '');
  return {
    intro,
    parties,
    horsCours: horsCours.length ? html({ type: 'root', children: horsCours }, messages) : null,
    passages,
    definitions,
    formules: aDesFormules(arbre),
    messages,
  };
}

export interface SchemaLu {
  titre: string;
  ancre: string;
  code: string;
  legende: string | null;
  ligne?: number;
}

/** Lit schemas.md : pour chaque « ## », un bloc ```mermaid puis une légende facultative. */
export function lireSchemas(source: string): { schemas: SchemaLu[]; messages: Message[] } {
  const messages: Message[] = [];
  const arbre = analyser(source);
  const attribuer = creerAttributeurAncres();
  const schemas: SchemaLu[] = [];
  let courant: (SchemaLu & { blocs: RootContent[] }) | null = null;
  const fermer = () => {
    if (!courant) return;
    const codes = courant.blocs.filter((b) => b.type === 'code' && b.lang === 'mermaid');
    if (codes.length === 0) {
      messages.push({ niveau: 'erreur', message: `schéma « ${courant.titre} » sans bloc \`\`\`mermaid`, ligne: courant.ligne });
    } else {
      if (codes.length > 1) {
        messages.push({ niveau: 'avertissement', message: `schéma « ${courant.titre} » : un seul bloc mermaid attendu`, ligne: courant.ligne });
      }
      const code = codes[0] as { value: string };
      const apres = courant.blocs.slice(courant.blocs.indexOf(codes[0]) + 1).filter((b) => b.type === 'paragraph');
      const legende = apres.length ? toString(apres[0]).trim() || null : null;
      schemas.push({ titre: courant.titre, ancre: courant.ancre, code: code.value, legende, ligne: courant.ligne });
    }
    courant = null;
  };
  for (const bloc of arbre.children) {
    if (bloc.type === 'heading' && bloc.depth === 2) {
      fermer();
      const titre = toString(bloc as Heading).trim();
      courant = { titre, ancre: attribuer(titre), code: '', legende: null, ligne: bloc.position?.start.line, blocs: [] };
    } else if (courant) {
      courant.blocs.push(bloc);
    } else if (bloc.type !== 'html') {
      messages.push({ niveau: 'avertissement', message: 'contenu avant le premier titre « ## » ignoré', ligne: bloc.position?.start.line });
    }
  }
  fermer();
  return { schemas, messages };
}

/** Rend un petit texte (recto, verso, question…) : Markdown en ligne et formules. */
export function rendreEnLigne(source: string): { html: string; texte: string; formules: boolean; messages: Message[] } {
  const messages: Message[] = [];
  const arbre = analyser(source);
  traiterDirectives(arbre, source, 'ligne', messages);
  traiterHtml(arbre, messages);
  const texte = espacesNormalises(texteDe(arbre));
  let sortie = html(arbre, messages).trim();
  // Un seul paragraphe : on retire <p>…</p> pour pouvoir placer le texte n'importe où.
  // (Rendre directement les enfants du paragraphe ajouterait des retours à la ligne entre eux,
  // donc des espaces visibles : « H$_2$O » deviendrait « H ₂ O ».)
  const unSeulParagraphe = arbre.children.length === 1 && arbre.children[0].type === 'paragraph';
  if (unSeulParagraphe && sortie.startsWith('<p>') && sortie.endsWith('</p>')) sortie = sortie.slice(3, -4);
  return { html: sortie, texte, formules: aDesFormules(arbre), messages };
}

/** Texte brut d'un Markdown (pour la recherche et les contrôles de longueur). */
export function texteBrut(source: string): string {
  return espacesNormalises(texteDe(analyser(source)));
}
