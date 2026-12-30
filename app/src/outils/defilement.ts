// Défilement : en-tête qui se réduit sans trembler, et indices pour les tableaux et les formules plus
// larges que l'écran (ils défilent de côté, sinon leurs dernières colonnes passent inaperçues).
import { useEffect, type RefObject } from 'react';

/** En dessous de cette position (px), l'en-tête réduit reprend sa taille. */
export const SEUIL_AGRANDIR = 8;
/** Position minimale (px) pour réduire l'en-tête, même s'il est très bas. */
export const SEUIL_REDUIRE_MIN = 24;

/**
 * L'en-tête doit-il être réduit ? Quand il se réduit, le navigateur garde le texte à sa place à
 * l'écran en remontant la page d'autant (« scroll anchoring ») : avec un seul seuil, la page repassait
 * sous le seuil, l'en-tête se rouvrait, et ainsi de suite (en-tête qui tremble près du haut de page).
 * On réduit donc seulement au-delà de la hauteur de l'en-tête ouvert, et on rouvre presque en haut :
 * l'écart entre les deux seuils est toujours plus grand que ce que l'en-tête gagne ou perd.
 */
export function enTeteReduit(reduit: boolean, y: number, hauteurOuvert: number): boolean {
  return reduit ? y > SEUIL_AGRANDIR : y > Math.max(SEUIL_REDUIRE_MIN, hauteurOuvert);
}

export type PositionDefilement = 'aucun' | 'debut' | 'milieu' | 'fin';

/** Où en est un élément qui défile de côté : rien à faire défiler, au début, au milieu ou au bout. */
export function positionDefilement(decalage: number, largeurVisible: number, largeurTotale: number): PositionDefilement {
  if (largeurTotale <= largeurVisible + 1) return 'aucun';
  if (decalage <= 1) return 'debut';
  if (decalage + largeurVisible >= largeurTotale - 1) return 'fin';
  return 'milieu';
}

const DEFILANTS = 'table, .katex-display';
const TEXTE_INDICE = 'Tableau plus large que l’écran : fais-le glisser pour voir la suite.';

/**
 * Dans le HTML d'un cours ou d'une fiche : les tableaux et les formules qui débordent reçoivent
 * `data-defile` (fondu sur le bord qui cache encore du contenu), et un tableau qui déborde est précédé
 * d'une phrase qui le dit. `cle` : ce qui change le HTML affiché (pour tout recalculer).
 */
export function useIndicesDefilement(zone: RefObject<HTMLElement | null>, cle: unknown) {
  useEffect(() => {
    const racine = zone.current;
    if (!racine) return;
    const elements = [...racine.querySelectorAll<HTMLElement>(DEFILANTS)].filter((e) => !e.closest('figure'));
    if (elements.length === 0) return;
    const indices = new Map<HTMLElement, HTMLElement>();

    const mettreAJour = (e: HTMLElement) => {
      const position = positionDefilement(e.scrollLeft, e.clientWidth, e.scrollWidth);
      if (position === 'aucun') e.removeAttribute('data-defile');
      else e.setAttribute('data-defile', position);
      if (e.tagName !== 'TABLE') return;
      const indice = indices.get(e);
      if (position !== 'aucun' && !indice) {
        const p = document.createElement('p');
        p.className = 'indice-defilement petit discret';
        p.setAttribute('aria-hidden', 'true');
        p.textContent = TEXTE_INDICE;
        e.before(p);
        indices.set(e, p);
      } else if (position === 'aucun' && indice) {
        indice.remove();
        indices.delete(e);
      }
    };
    const surDefilement = (ev: Event) => mettreAJour(ev.currentTarget as HTMLElement);
    for (const e of elements) {
      mettreAJour(e);
      e.addEventListener('scroll', surDefilement, { passive: true });
    }
    // Changement de taille du texte, rotation de l'écran : on recalcule.
    let attente = 0;
    const observateur = new ResizeObserver(() => {
      window.cancelAnimationFrame(attente);
      attente = window.requestAnimationFrame(() => elements.forEach(mettreAJour));
    });
    observateur.observe(racine);
    return () => {
      observateur.disconnect();
      window.cancelAnimationFrame(attente);
      for (const e of elements) {
        e.removeEventListener('scroll', surDefilement);
        e.removeAttribute('data-defile');
      }
      for (const p of indices.values()) p.remove();
    };
  }, [zone, cle]);
}
