import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { insecables, lireSchemas, rendreCours, rendreEnLigne, rendreFiche, texteBrut } from '../scripts/contenu/markdown';

const COURS = `<!-- photos : p01.jpg, p02.jpg -->

<!-- photo : p01.jpg -->

## I. La Révolution de 1789

### A. Les causes

Une crise [illisible] et financière.

<!-- photo : p02.jpg -->

### B. Les étapes

La date est [incertain : 1789 / 1786].

:::a-retenir
Texte encadré.
:::

:::definition[Monarchie absolue]
Le roi détient tous les pouvoirs.
:::

## II. Conclusion

## III. Conclusion

\`\`\`mermaid
flowchart LR
  A --> B
\`\`\`
`;

describe('rendreCours', () => {
  const r = rendreCours(COURS);

  it('donne des ancres stables aux titres ## et ###', () => {
    expect(r.sommaire.map((e) => e.ancre)).toEqual([
      'la-revolution-de-1789',
      'les-causes',
      'les-etapes',
      'conclusion',
      'conclusion-2',
    ]);
    expect(r.html).toContain('<h2 id="la-revolution-de-1789">I. La Révolution de 1789</h2>');
    expect(r.html).toContain('<h3 id="les-causes">A. Les causes</h3>');
  });

  it('surligne les marqueurs et les relie à leur partie et à leur photo', () => {
    expect(r.marqueurs).toHaveLength(2);
    expect(r.marqueurs[0]).toMatchObject({ marqueur: '[illisible]', ancre: 'les-causes', photo: 'p01.jpg' });
    expect(r.marqueurs[1]).toMatchObject({ marqueur: '[incertain : 1789 / 1786]', ancre: 'les-etapes', photo: 'p02.jpg' });
    expect(r.html).toMatch(/<mark class="a-verifier" data-marqueur="1"[^>]*data-photo="p01.jpg"[^>]*>\[illisible\]<\/mark>/);
  });

  it('lit la liste des photos et les repères', () => {
    expect(r.photosListe).toEqual(['p01.jpg', 'p02.jpg']);
    expect(r.photosReperes).toEqual(['p01.jpg', 'p02.jpg']);
    expect(r.html).not.toContain('<!--');
  });

  it('transforme les encadrés', () => {
    expect(r.html).toContain('<aside class="encadre encadre-a-retenir"><p class="encadre-titre">À retenir</p>');
    expect(r.html).toContain('<p class="encadre-titre">Monarchie absolue</p>');
  });

  it('repère les schémas Mermaid', () => {
    expect(r.schemasMermaid).toHaveLength(1);
    expect(r.messages.filter((m) => m.niveau === 'erreur')).toEqual([]);
  });

  it('refuse le bloc hors cours dans cours.md', () => {
    const m = rendreCours(':::hors-cours\nComplément.\n:::\n').messages;
    expect(m.some((x) => x.niveau === 'erreur' && x.message.includes('hors-cours'))).toBe(true);
  });

  it('signale un bloc inconnu et une formule illisible', () => {
    const m = rendreCours(':::bidule\nTexte.\n:::\n\n$\\frac{1}{$\n').messages;
    expect(m.some((x) => x.message.includes(':::bidule'))).toBe(true);
    expect(m.some((x) => x.message.startsWith('formule LaTeX illisible'))).toBe(true);
  });

  it('ne fait pas disparaître le texte qui ressemble à une directive', () => {
    expect(rendreCours('Voir Ex:Paris et 10:30.').html).toContain('Voir Ex:Paris et 10:30.');
  });

  it('rend les tableaux et les formules centrées accessibles au clavier (ils peuvent défiler)', () => {
    const html = rendreCours('| A | B |\n| --- | --- |\n| 1 | 2 |\n\n$$\nx^2\n$$\n').html;
    expect(html).toContain('<table tabindex="0">');
    expect(html).toMatch(/<span class="katex-display" tabindex="0">/);
  });

  it('centre une formule $$…$$ seule dans son paragraphe, même écrite sur une ligne', () => {
    const html = rendreCours('Avant.\n\n$$x^2$$\n\nAprès, $$y$$ reste en ligne.\n').html;
    expect(html.match(/class="katex-display"/g)).toHaveLength(1);
    expect(html.match(/class="katex"/g)).toHaveLength(2);
    expect(html).toContain('Après, <span class="katex">');
  });
});

describe('surlignage au stabilo', () => {
  it('rend ==mot== en <mark class="stabilo"> sans changer le texte', () => {
    const r = rendreCours('## I. Partie\n\nLa ==captatio benevolentiae== ouvre le discours, **==l’ironie==** aussi.\n');
    expect(r.html).toContain('<mark class="stabilo">captatio benevolentiae</mark>');
    expect(r.html).toContain('<strong><mark class="stabilo">l’ironie</mark></strong>');
    expect(r.html).not.toContain('==');
    expect(r.passages.map((p) => p.texte).join(' ')).toContain('La captatio benevolentiae ouvre le discours');
    expect(r.messages).toEqual([]);
  });

  it('laisse un marqueur à vérifier fonctionner dans un mot surligné', () => {
    const r = rendreCours('Le ==jeu [incertain : miroir / mineur]== des répliques.\n');
    expect(r.marqueurs).toHaveLength(1);
    expect(r.html).toContain('class="stabilo"');
  });

  it('prévient pour un « == » mal fermé ou dans un titre', () => {
    const m1 = rendreCours('Un ==mot mal fermé.\n').messages;
    expect(m1.some((x) => x.message.includes('mal fermé'))).toBe(true);
    const m2 = rendreCours('## Les ==causes==\n\nTexte.\n');
    expect(m2.messages.some((x) => x.message.includes('dans un titre'))).toBe(true);
    expect(m2.sommaire[0].ancre).toBe('les-causes');
  });

  it('accepte un « = » seul dans le passage surligné', () => {
    const html = rendreCours('⇒ ==enfance = paradis perdu== et ==P = révélateur==.\n').html;
    expect(html).toContain('<mark class="stabilo">enfance = paradis perdu</mark>');
    expect(html).toContain('<mark class="stabilo">P = révélateur</mark>');
  });

  it('ne touche ni aux formules ni au code', () => {
    const html = rendreCours('Si $a == b$ alors `x == y`.\n').html;
    expect(html).not.toContain('class="stabilo"');
  });
});

describe('rendreFiche', () => {
  const FICHE = `Intro courte.

## Les notions

**Souveraineté nationale** : le pouvoir appartient à la nation.

**Tiers état :** ceux qui ne sont ni nobles ni clercs.

**Seul en gras**

## Les dates

- 1789 : prise de la Bastille

:::hors-cours
Un complément.
:::
`;
  const r = rendreFiche(FICHE);

  it('découpe la fiche par partie', () => {
    expect(r.intro).toContain('Intro courte.');
    expect(r.parties.map((p) => p.ancre)).toEqual(['les-notions', 'les-dates']);
  });

  it('marque les définitions à cacher', () => {
    expect(r.definitions).toBe(2);
    expect(r.parties[0].html).toContain(
      '<strong>Souveraineté nationale</strong>\u00A0: <span class="definition"><span class="definition-texte">le pouvoir appartient à la nation.</span></span>',
    );
    expect(r.parties[0].html).toContain('<strong>Tiers état\u00A0:</strong> <span class="definition"><span class="definition-texte">ceux qui');
    expect(r.parties[0].html).toContain('<p><strong>Seul en gras</strong></p>');
  });

  it('met le bloc hors cours à part, bien étiqueté', () => {
    expect(r.horsCours).toContain('<aside class="hors-cours"');
    expect(r.horsCours).toContain('Compléments et points à vérifier');
    expect(r.parties[1].html).not.toContain('complément');
  });

  it('garde une définition à cacher quand elle contient un mot surligné', () => {
    const f = rendreFiche('## Notions\n\n**Harangue** : ==discours solennel== devant une assemblée.\n\n- Une ==gradation== finale.\n');
    expect(f.definitions).toBe(1);
    expect(f.parties[0].html).toContain(
      '<span class="definition-texte"><mark class="stabilo">discours solennel</mark> devant une assemblée.</span>',
    );
    expect(f.parties[0].html).toContain('<mark class="stabilo">gradation</mark>');
    expect(f.messages).toEqual([]);
  });

  it('prévient si le bloc hors cours n’est pas à la fin', () => {
    const m = rendreFiche(':::hors-cours\nA.\n:::\n\n## Partie\n\nB.\n').messages;
    expect(m.some((x) => x.message.includes('à la fin'))).toBe(true);
  });
});

describe('lireSchemas', () => {
  it('lit titre, code et légende', () => {
    const { schemas, messages } = lireSchemas('## Étapes\n\n```mermaid\ntimeline\n  1789 : Bastille\n```\n\nLégende courte.\n');
    expect(messages).toEqual([]);
    expect(schemas).toEqual([
      { titre: 'Étapes', ancre: 'etapes', code: 'timeline\n  1789 : Bastille', legende: 'Légende courte.', ligne: 1 },
    ]);
  });

  it('signale un schéma sans bloc Mermaid', () => {
    const { messages } = lireSchemas('## Vide\n\nRien.\n');
    expect(messages[0].niveau).toBe('erreur');
  });
});

describe('rendreEnLigne', () => {
  it('rend un paragraphe sans balise <p> et sans espaces ajoutés', () => {
    const r = rendreEnLigne('L’eau H$_2$O, **gras**');
    expect(r.html.startsWith('L’eau H<span class="katex">')).toBe(true);
    expect(r.html).toMatch(/<\/span>O, <strong>gras<\/strong>$/);
    expect(r.formules).toBe(true);
    expect(r.texte).toBe('L’eau H_2O, gras');
  });

  it('garde les paragraphes s’il y en a plusieurs', () => {
    expect(rendreEnLigne('Un\n\nDeux').html).toBe('<p>Un</p>\n<p>Deux</p>');
  });

  it('donne le texte brut', () => {
    expect(texteBrut('**Gras** et *italique*\n\n- liste')).toBe('Gras et italique liste');
  });

  it('empêche la coupure avant : ; ! ? et à l’intérieur des guillemets, sans toucher au code', () => {
    expect(insecables('« Su » : oui ; non ! quoi ?')).toBe('«\u00A0Su\u00A0»\u00A0: oui\u00A0; non\u00A0! quoi\u00A0?');
    expect(insecables('Note: rien à faire')).toBe('Note: rien à faire');
    const r = rendreEnLigne('Voir `a : b` et $x : y$, puis « ici »');
    expect(r.html).toContain('<code>a : b</code>');
    expect(r.html).toContain('«\u00A0ici\u00A0»');
  });
});

describe('formules : HTML du build et feuille de style de l’appli', () => {
  it('viennent de la même version de KaTeX', () => {
    const exiger = createRequire(import.meta.url);
    const versionAppli = (exiger('katex/package.json') as { version: string }).version;
    const versionBuild = (createRequire(exiger.resolve('rehype-katex'))('katex/package.json') as { version: string }).version;
    expect(versionBuild).toBe(versionAppli);
  });

  it('les classes des indices et exposants existent dans la feuille de style', () => {
    const { html } = rendreEnLigne('$u_0 + x^2$');
    const classes = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')));
    const tailles = [...classes].filter((c) => /sizing$/.test(c));
    expect(tailles.length).toBeGreaterThan(0);
    const css = readFileSync(createRequire(import.meta.url).resolve('katex/dist/katex.min.css'), 'utf8');
    for (const c of tailles) expect(css, `.${c}`).toContain(`.${c}.`);
  });
});

describe('accessibilité du HTML produit', () => {
  it('remplace une case de liste de tâches par un carré et un libellé caché', () => {
    const html = rendreCours('## Partie\n\n- [ ] Relire\n- [x] Apprendre\n').html;
    expect(html).not.toContain('<input');
    expect(html).toMatch(/visuellement-cache">À faire\s:/);
    expect(html).toMatch(/visuellement-cache">Fait\s:/);
    expect(html).toContain('case-liste-cochee');
  });
  it('change une cellule d’en-tête vide en cellule ordinaire', () => {
    const html = rendreCours('## Partie\n\n| x | | 0 |\n|---|---|---|\n| a | b | c |\n').html;
    expect(html).toContain('<th>x</th>');
    expect(html).toContain('<td></td>');
    expect(html).not.toMatch(/<th>\s*<\/th>/);
  });
});
