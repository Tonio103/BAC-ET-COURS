// Arrivée depuis la recherche : les mots cherchés (paramètre « surligner » de l'adresse) sont entourés
// de <mark class="surlignage"> dans la partie ouverte, jusqu'à ce qu'on quitte la page.
import { normaliser } from '../partage/texte';
import { MOT } from './recherche';

/** Zones où l'on ne touche pas au texte : formules, schémas, marques déjà posées. */
const A_EVITER = '.katex, svg, figure, script, style, mark.surlignage';

/**
 * Entoure de <mark> les mots dont la forme comparable est dans `termes`, dans ces éléments.
 * Renvoie les marques posées (dans l'ordre du texte) et la fonction qui les retire.
 */
export function surligner(elements: Element[], termes: ReadonlySet<string>): { marques: HTMLElement[]; retirer: () => void } {
  const marques: HTMLElement[] = [];
  if (termes.size > 0) {
    for (const element of elements) {
      const textes: Text[] = [];
      const marcheur = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement?.closest(A_EVITER) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      while (marcheur.nextNode()) textes.push(marcheur.currentNode as Text);
      for (const texte of textes) {
        const valeur = texte.data;
        const trouves = [...valeur.matchAll(MOT)].filter((m) => termes.has(normaliser(m[0])));
        if (trouves.length === 0) continue;
        const fragment = document.createDocumentFragment();
        let position = 0;
        for (const m of trouves) {
          if (m.index > position) fragment.append(valeur.slice(position, m.index));
          const marque = document.createElement('mark');
          marque.className = 'surlignage';
          marque.textContent = m[0];
          fragment.append(marque);
          marques.push(marque);
          position = m.index + m[0].length;
        }
        if (position < valeur.length) fragment.append(valeur.slice(position));
        texte.replaceWith(fragment);
      }
    }
  }
  const retirer = () => {
    for (const marque of marques) {
      if (!marque.parentNode) continue;
      const texte = document.createTextNode(marque.textContent ?? '');
      marque.replaceWith(texte);
      // Recolle le texte avec ses voisins immédiats seulement : normalize() descendrait aussi
      // dans les schémas, que React gère.
      const avant = texte.previousSibling;
      if (avant instanceof Text) {
        texte.data = avant.data + texte.data;
        avant.remove();
      }
      const apres = texte.nextSibling;
      if (apres instanceof Text) {
        texte.data += apres.data;
        apres.remove();
      }
    }
  };
  return { marques, retirer };
}

/**
 * Éléments d'une partie du cours : son titre et les blocs qui le suivent, jusqu'au titre suivant
 * (## ou ###). Sans ancre : les blocs placés avant le premier titre.
 */
export function elementsDePartie(racine: Element, ancre: string | null): Element[] {
  const enfants = [...racine.children];
  const estTitre = (e: Element) => e.matches('h2, h3');
  const debut = ancre === null ? 0 : enfants.findIndex((e) => e.id === ancre);
  if (debut < 0) return [];
  const elements: Element[] = [];
  for (let i = debut; i < enfants.length; i++) {
    if (estTitre(enfants[i]) && (ancre === null || i > debut)) break;
    elements.push(enfants[i]);
  }
  return elements;
}

/** Fait défiler jusqu'à une marque, au milieu de l'écran. */
export function montrerMarque(marque: HTMLElement) {
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  marque.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
}
