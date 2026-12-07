// Schéma en plein écran : zoom au pincement, à la molette et aux boutons, déplacement au doigt
// ou à la souris, double toucher pour zoomer ou revenir. Échap ou le geste retour ferment.
import { useEffect, useRef, useState } from 'react';
import Panzoom, { type PanzoomObject } from '@panzoom/panzoom';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { ErreurSchema, useSchema } from './Schema';
import { svgAvecAutreId } from '../outils/schemas';
import type { CouleursTheme, Theme } from '../partage/couleurs';

interface Props {
  code: string;
  titre: string;
  couleurs: Record<Theme, CouleursTheme>;
  fichier: string;
  onFermer: () => void;
}

const ZOOM_MAX = 8;

export default function SchemaPleinEcran({ code, titre, couleurs, fichier, onFermer }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const dessin = useRef<HTMLDivElement>(null);
  const panzoom = useRef<PanzoomObject | null>(null);
  const [zoome, setZoome] = useState(false);
  const { resultat, reessayer } = useSchema(code, couleurs);
  // Le même schéma est déjà dans la page : ses identifiants internes doivent être différents.
  const svg = resultat?.ok ? svgAvecAutreId(resultat, 'plein') : null;

  useEffect(() => {
    const d = dialogue.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  useEffect(() => {
    const el = dessin.current;
    const parent = scene.current;
    if (!el || !parent || !svg) return;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pz = Panzoom(el, { minScale: 1, maxScale: ZOOM_MAX, step: 0.35, canvas: true, animate: !reduit, cursor: 'grab' });
    panzoom.current = pz;
    const surMolette = (e: WheelEvent) => pz.zoomWithWheel(e);
    const surChangement = () => setZoome(pz.getScale() > 1.01);
    parent.addEventListener('wheel', surMolette, { passive: false });
    el.addEventListener('panzoomchange', surChangement);
    return () => {
      parent.removeEventListener('wheel', surMolette);
      el.removeEventListener('panzoomchange', surChangement);
      pz.destroy();
      panzoom.current = null;
    };
  }, [svg]);

  const surClavier = (e: React.KeyboardEvent) => {
    const pz = panzoom.current;
    if (!pz) return;
    if (e.key === '+' || e.key === '=') pz.zoomIn();
    else if (e.key === '-') pz.zoomOut();
    else if (e.key === '0') pz.reset();
  };

  return (
    <dialog
      ref={dialogue}
      className="schema-plein"
      aria-label={`Schéma : ${titre}`}
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      onKeyDown={surClavier}
    >
      <div className="schema-plein-barre">
        <button type="button" className="bouton-icone" onClick={onFermer} aria-label="Fermer le schéma">
          <X size={24} aria-hidden="true" />
        </button>
        <p className="schema-plein-titre">{titre}</p>
        {svg && (
          <>
            <button type="button" className="bouton-icone" onClick={() => panzoom.current?.zoomOut()} aria-label="Dézoomer" disabled={!zoome}>
              <Minus size={22} aria-hidden="true" />
            </button>
            <button type="button" className="bouton-icone" onClick={() => panzoom.current?.zoomIn()} aria-label="Zoomer">
              <Plus size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="bouton-icone"
              onClick={() => panzoom.current?.reset()}
              aria-label="Revenir à la taille de l’écran"
              disabled={!zoome}
            >
              <RotateCcw size={20} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      <div
        ref={scene}
        className="schema-plein-scene"
        onDoubleClick={(e) => {
          const pz = panzoom.current;
          if (!pz) return;
          if (pz.getScale() > 1.01) pz.reset();
          else pz.zoomToPoint(2.5, { clientX: e.clientX, clientY: e.clientY });
        }}
      >
        {svg ? (
          <div ref={dessin} className="schema-plein-dessin" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : resultat && !resultat.ok ? (
          <div className="schema-plein-erreur">
            <ErreurSchema code={code} titre={titre} fichier={fichier} resultat={resultat} onReessayer={reessayer} />
          </div>
        ) : (
          <p className="schema-attente" role="status">
            Dessin du schéma…
          </p>
        )}
      </div>
    </dialog>
  );
}
