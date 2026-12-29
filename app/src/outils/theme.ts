import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ChoixTheme, TailleTexte } from '../etat/progression';

const REQUETE_SOMBRE = '(prefers-color-scheme: dark)';

function themeSysteme(): 'clair' | 'sombre' {
  try {
    return window.matchMedia(REQUETE_SOMBRE).matches ? 'sombre' : 'clair';
  } catch {
    return 'clair';
  }
}

/**
 * Applique le thème, la taille du texte et le surlignage des mots importants à <html>,
 * et suit le thème du téléphone si demandé.
 */
export function useAppliquerApparence(choix: ChoixTheme, taille: TailleTexte, stabilo = true): 'clair' | 'sombre' {
  const [systeme, setSysteme] = useState(themeSysteme);
  useEffect(() => {
    const requete = window.matchMedia(REQUETE_SOMBRE);
    const surChangement = () => setSysteme(requete.matches ? 'sombre' : 'clair');
    requete.addEventListener('change', surChangement);
    return () => requete.removeEventListener('change', surChangement);
  }, []);
  const theme = choix === 'systeme' ? systeme : choix;
  useEffect(() => {
    const racine = document.documentElement;
    racine.dataset.theme = theme;
    racine.dataset.taille = taille;
    racine.dataset.stabilo = stabilo ? 'oui' : 'non';
    const fond = getComputedStyle(racine).getPropertyValue('--fond-page').trim();
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = fond || meta.content;
      meta.removeAttribute('media');
    }
  }, [theme, taille, stabilo]);
  return theme;
}

/** Thème effectif courant, lu sur <html> (pour Mermaid, par exemple). */
export function themeCourant(): 'clair' | 'sombre' {
  return document.documentElement.dataset.theme === 'sombre' ? 'sombre' : 'clair';
}

function abonnerTheme(changement: () => void) {
  const observateur = new MutationObserver(changement);
  observateur.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observateur.disconnect();
}

/** Thème effectif, mis à jour quand il change (pour redessiner les schémas). */
export function useThemeCourant(): 'clair' | 'sombre' {
  return useSyncExternalStore(abonnerTheme, themeCourant, () => 'clair');
}
