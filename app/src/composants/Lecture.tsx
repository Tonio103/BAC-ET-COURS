// Reprendre la lecture d'un cours ou d'une fiche là où on s'était arrêté, et revenir au sommaire
// d'un long cours sans tout remonter au doigt.
import { useEffect, useState, type RefObject } from 'react';
import { ArrowDown, ArrowUp, Bookmark, X } from 'lucide-react';
import { noterPosition, oublierPosition, partieCourante, positionDe, type OngletLecture, type PositionLecture } from '../etat/lecture';

/** Titres repérés dans la zone : ceux du cours (h2, h3 avec ancre) ou les parties de la fiche. */
function titresDe(zone: HTMLElement): { ancre: string; titre: string; element: HTMLElement }[] {
  const parties = [...zone.querySelectorAll<HTMLElement>('section.partie-fiche[id]')];
  if (parties.length > 0) {
    return parties.map((p) => ({ ancre: p.id, titre: p.querySelector('h2')?.textContent?.trim() ?? '', element: p }));
  }
  return [...zone.querySelectorAll<HTMLElement>(':is(h2, h3)[id]')].map((t) => ({
    ancre: t.id,
    titre: t.textContent?.trim() ?? '',
    element: t,
  }));
}

/** Hauteur cachée par l'en-tête collant : un titre lu est juste en dessous. */
function ligneDeLecture(): number {
  return (document.querySelector('.en-tete')?.getBoundingClientRect().bottom ?? 0) + 32;
}

/**
 * Note, pendant la lecture, la partie en haut de l'écran. Au-dessus de la deuxième partie, le repère
 * est oublié : reprendre au début n'apporte rien.
 */
export function useSuiviLecture(zone: RefObject<HTMLElement | null>, chapitre: string, onglet: OngletLecture) {
  useEffect(() => {
    let image = 0;
    let attente = 0;
    const evaluer = () => {
      image = 0;
      const racine = zone.current;
      if (!racine) return;
      const titres = titresDe(racine);
      const limite = ligneDeLecture();
      const courante = partieCourante(
        titres.map((t) => ({ ancre: t.ancre, titre: t.titre, haut: t.element.getBoundingClientRect().top })),
        limite,
      );
      window.clearTimeout(attente);
      // Écriture un peu après l'arrêt du défilement, pas à chaque image.
      attente = window.setTimeout(() => {
        if (!courante || courante.ancre === titres[0]?.ancre) oublierPosition(chapitre, onglet);
        else noterPosition(chapitre, onglet, courante.ancre, courante.titre);
      }, 400);
    };
    const surDefilement = () => {
      if (!image) image = window.requestAnimationFrame(evaluer);
    };
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      window.removeEventListener('scroll', surDefilement);
      window.cancelAnimationFrame(image);
      window.clearTimeout(attente);
    };
  }, [zone, chapitre, onglet]);
}

/**
 * Bandeau « Reprendre ta lecture » en haut de l'onglet, quand on revient sur un cours ou une fiche
 * commencés. `actif` : faux quand on arrive sur un endroit précis (lien d'une carte, recherche…).
 */
export function RepriseLecture({
  chapitre,
  onglet,
  actif,
  onAller,
}: {
  chapitre: string;
  onglet: OngletLecture;
  actif: boolean;
  /** Fait défiler jusqu'à la partie et la surligne. */
  onAller: (element: HTMLElement) => void;
}) {
  // Lu une seule fois, à l'ouverture : le suivi de la lecture le remplace ensuite.
  const [position, setPosition] = useState<PositionLecture | null>(() => (actif ? positionDe(chapitre, onglet) : null));

  // La partie a pu disparaître du cours depuis (titre changé) : pas de bandeau.
  useEffect(() => {
    if (position && !document.getElementById(position.ancre)) setPosition(null);
  }, [position]);

  if (!position) return null;
  const aller = () => {
    const cible = document.getElementById(position.ancre);
    setPosition(null);
    if (cible) onAller(cible);
  };
  return (
    <div className="reprise-lecture bloc">
      <button type="button" className="reprise-lecture-bouton" onClick={aller}>
        <Bookmark size={20} aria-hidden="true" className="reprise-lecture-icone" />
        <span className="reprise-lecture-texte">
          <span className="reprise-lecture-action">Reprendre ta lecture</span>
          <span className="reprise-lecture-titre">{position.titre}</span>
        </span>
        <ArrowDown size={20} aria-hidden="true" className="reprise-lecture-icone" />
      </button>
      <button
        type="button"
        className="bouton-icone"
        aria-label="Ne pas reprendre"
        onClick={() => {
          oublierPosition(chapitre, onglet);
          setPosition(null);
        }}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Bouton « Sommaire » d'un long cours : il apparaît quand on remonte, loin du début (comme la barre
 * d'adresse d'un navigateur), et se cache pendant la lecture pour ne pas couvrir le texte.
 */
export function BoutonSommaire({ sommaire }: { sommaire: RefObject<HTMLDetailsElement | null> }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let image = 0;
    let precedent = window.scrollY;
    let remontee = 0;
    const evaluer = () => {
      image = 0;
      const y = window.scrollY;
      remontee = y < precedent ? remontee + (precedent - y) : 0;
      precedent = y;
      if (y < window.innerHeight * 1.5) setVisible(false);
      else if (remontee > 48) setVisible(true);
      else if (remontee === 0) setVisible(false);
    };
    const surDefilement = () => {
      if (!image) image = window.requestAnimationFrame(evaluer);
    };
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      window.removeEventListener('scroll', surDefilement);
      window.cancelAnimationFrame(image);
    };
  }, []);
  if (!visible) return null;
  const remonter = () => {
    const details = sommaire.current;
    if (!details) return;
    details.open = true;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduit ? 'auto' : 'smooth' });
    details.querySelector('summary')?.focus({ preventScroll: true });
  };
  return (
    <button type="button" className="haut-du-cours" onClick={remonter}>
      <ArrowUp size={18} aria-hidden="true" />
      Sommaire
    </button>
  );
}
