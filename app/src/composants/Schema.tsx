// Un schéma Mermaid dans la page : dessin ajusté à la largeur, un toucher l'agrandit.
// Pendant le dessin, un cadre d'attente ; si le dessin échoue, une carte d'erreur
// avec le code, jamais un espace vide (cahier des charges, section 10).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Copy, Maximize2, RefreshCw, TriangleExclamationPoint, WifiOff } from 'lucide-react';
import { useAnnonce } from './Annonce';
import { copier } from '../outils/presse-papiers';
import { dessinerSchema, schemaEnMemoire, tailleNaturelle, type ResultatSchema } from '../outils/schemas';
import { useThemeCourant } from '../outils/theme';
import type { CouleursTheme, Theme } from '../partage/couleurs';

interface Props {
  code: string;
  /** Titre du schéma, pour le bouton « Agrandir » et le message d'erreur. */
  titre: string;
  couleurs: Record<Theme, CouleursTheme>;
  /** Fichier d'où vient le schéma, recopié avec le code en cas d'erreur. */
  fichier: string;
  onAgrandir?: () => void;
}

/** Dessine `code` avec le thème courant, et le redessine quand le thème change. */
export function useSchema(code: string, couleurs: Record<Theme, CouleursTheme>) {
  const theme = useThemeCourant();
  const c = couleurs[theme];
  const [essai, setEssai] = useState(0);
  const [resultat, setResultat] = useState<ResultatSchema | undefined>(() => schemaEnMemoire(code, theme, c));
  useEffect(() => {
    let actif = true;
    void dessinerSchema(code, theme, c).then((r) => {
      if (actif) setResultat(r);
    });
    return () => {
      actif = false;
    };
  }, [code, theme, c, essai]);
  /** Nouvel essai après un échec de téléchargement (retour de la connexion). */
  const reessayer = useCallback(() => {
    setResultat(undefined);
    setEssai((n) => n + 1);
  }, []);
  return { resultat, reessayer };
}

/**
 * Réduction maximale dans la page : en dessous, le texte (15 px) deviendrait trop petit.
 * Un schéma plus large que l'écran garde cette taille et défile de côté dans son cadre.
 */
const ECHELLE_MIN = 0.72;

export function Schema({ code, titre, couleurs, fichier, onAgrandir }: Props) {
  const { resultat, reessayer } = useSchema(code, couleurs);
  const cadre = useRef<HTMLDivElement>(null);
  const [defile, setDefile] = useState(false);
  const svg = resultat?.ok ? resultat.svg : null;

  // Le cadre défile-t-il ? Si oui : focus clavier possible, indication, et départ au centre.
  useLayoutEffect(() => {
    const el = cadre.current;
    if (!el || !svg) return;
    let centre = false;
    const mesurer = () => {
      const deborde = el.scrollWidth > el.clientWidth + 1;
      setDefile(deborde);
      if (deborde && !centre) {
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
        centre = true;
      }
    };
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(el);
    return () => observateur.disconnect();
  }, [svg]);

  if (!resultat) {
    return (
      <div className="schema-attente" role="status">
        Dessin du schéma…
      </div>
    );
  }
  if (!resultat.ok) return <ErreurSchema code={code} titre={titre} fichier={fichier} resultat={resultat} onReessayer={reessayer} />;
  const taille = tailleNaturelle(resultat.svg);
  const style = taille
    ? ({
        '--schema-largeur': `${Math.ceil(taille.largeur)}px`,
        '--schema-largeur-min': `${Math.ceil(taille.largeur * ECHELLE_MIN)}px`,
      } as CSSProperties)
    : undefined;
  return (
    <div className="schema">
      {/* Le toucher sur le dessin est un raccourci ; au clavier, c'est le bouton « Agrandir ». */}
      <div
        ref={cadre}
        className={`schema-dessin${onAgrandir ? ' schema-agrandissable' : ''}`}
        style={style}
        onClick={onAgrandir}
        {...(defile ? { tabIndex: 0, role: 'group', 'aria-label': `${titre} (défile de côté)` } : {})}
        dangerouslySetInnerHTML={{ __html: resultat.svg }}
      />
      {(onAgrandir || defile) && (
        <div className="schema-actions">
          {defile && <p className="petit discret">Fais glisser le schéma pour le voir en entier.</p>}
          {onAgrandir && (
            <button
              type="button"
              className="bouton bouton-secondaire bouton-petit"
              onClick={onAgrandir}
              aria-label={`Agrandir : ${titre}`}
            >
              <Maximize2 size={16} aria-hidden="true" />
              Agrandir
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface PropsErreur {
  code: string;
  titre: string;
  fichier: string;
  resultat: Extract<ResultatSchema, { ok: false }>;
  onReessayer: () => void;
}

export function ErreurSchema({ code, titre, fichier, resultat, onReessayer }: PropsErreur) {
  const annoncer = useAnnonce();
  const { erreur } = resultat;
  if (resultat.horsConnexion) {
    return (
      <div className="schema-erreur">
        <p className="schema-erreur-titre">
          <WifiOff size={20} aria-hidden="true" />
          Ce schéma ne s’affiche pas.
        </p>
        <p className="petit">Le module de dessin n’a pas pu être téléchargé : vérifie la connexion, puis réessaie.</p>
        <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={onReessayer}>
          <RefreshCw size={16} aria-hidden="true" />
          Réessayer
        </button>
      </div>
    );
  }
  const copierTout = async () => {
    const texte = `Schéma qui ne s’affiche pas : « ${titre} » (${fichier})\nErreur : ${erreur}\n\n${code}`;
    annoncer((await copier(texte)) ? 'Code du schéma copié.' : 'La copie a échoué : sélectionne le code à la main.');
  };
  return (
    <div className="schema-erreur">
      <p className="schema-erreur-titre">
        <TriangleExclamationPoint size={20} aria-hidden="true" />
        Ce schéma ne s’affiche pas.
      </p>
      <p className="petit">Copie son code et demande à Claude Code de le corriger.</p>
      <pre className="schema-erreur-detail">{erreur}</pre>
      <pre className="schema-erreur-code">
        <code>{code}</code>
      </pre>
      <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={() => void copierTout()}>
        <Copy size={16} aria-hidden="true" />
        Copier le code
      </button>
    </div>
  );
}
