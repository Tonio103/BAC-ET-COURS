// Partie du cours vers laquelle renvoie une carte (« Voir dans le cours » pendant une session).

/**
 * HTML d'une partie de `cours.md` (déjà converti au build) : ce qui suit son titre, jusqu'au
 * titre suivant de même niveau ou plus haut. Les schémas, dessinés seulement dans l'onglet
 * Cours, sont remplacés par une mention. Null si l'ancre n'existe pas.
 */
export function extraireSection(html: string, ancre: string): { titre: string; html: string } | null {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const racine = doc.body.firstElementChild;
  // Recherche par id sans sélecteur CSS : une ancre peut commencer par un chiffre (« 1789-… »).
  const titre = racine ? [...racine.querySelectorAll('h2, h3')].find((h) => h.id === ancre) : undefined;
  if (!titre) return null;
  const niveau = Number(titre.tagName[1]);
  const mention = () => {
    const p = doc.createElement('p');
    p.className = 'petit discret';
    p.textContent = 'Schéma : à voir dans l’onglet Cours.';
    return p;
  };
  const morceaux: string[] = [];
  for (let n = titre.nextElementSibling; n; n = n.nextElementSibling) {
    if (/^H[1-6]$/.test(n.tagName) && Number(n.tagName[1]) <= niveau) break;
    if (n.matches('figure.schema-cours')) {
      morceaux.push(mention().outerHTML);
      continue;
    }
    const copie = n.cloneNode(true) as Element;
    for (const s of copie.querySelectorAll('figure.schema-cours')) s.replaceWith(mention());
    morceaux.push(copie.outerHTML);
  }
  return { titre: titre.textContent?.trim() ?? '', html: morceaux.join('\n') };
}
