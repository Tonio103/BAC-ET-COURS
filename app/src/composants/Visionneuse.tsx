// Visionneuse plein écran des photos d'origine : zoom au pincement et à la molette,
// déplacement au doigt une fois zoomé, passage d'une photo à l'autre en glissant.
import { useEffect, useRef, useState } from 'react';
import Panzoom, { type PanzoomObject } from '@panzoom/panzoom';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, RotateCcw, X } from 'lucide-react';
import type { PhotoSource } from '../partage/types';

/** Les photos sont listées depuis la racine (« /sources/… ») : sur GitHub Pages, l’appli vit dans un sous-dossier. */
function adressePhoto(src: string): string {
  return import.meta.env.BASE_URL + src.replace(/^\//, '');
}

interface Props {
  photos: PhotoSource[];
  index: number;
  onChanger: (index: number) => void;
  onFermer: () => void;
}

const SEUIL_GLISSER = 60;

export default function Visionneuse({ photos, index, onChanger, onFermer }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const panzoom = useRef<PanzoomObject | null>(null);
  const [zoome, setZoome] = useState(false);
  const [erreur, setErreur] = useState(false);
  const photo = photos[index];
  const precedente = index > 0 ? index - 1 : null;
  const suivante = index < photos.length - 1 ? index + 1 : null;

  useEffect(() => {
    const d = dialogue.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  // Zoom : une instance Panzoom par photo affichée.
  useEffect(() => {
    setErreur(false);
    setZoome(false);
    const el = image.current;
    const parent = scene.current;
    if (!el || !parent || photo?.type !== 'image') return;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pz = Panzoom(el, { minScale: 1, maxScale: 6, step: 0.4, panOnlyWhenZoomed: true, animate: !reduit, cursor: 'grab' });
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
  }, [photo]);

  // Glisser vers la gauche ou la droite quand la photo n'est pas zoomée.
  useEffect(() => {
    const parent = scene.current;
    if (!parent) return;
    const pointeurs = new Map<number, { x: number; y: number }>();
    let depart: { x: number; y: number } | null = null;
    const bas = (e: PointerEvent) => {
      pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      depart = pointeurs.size === 1 ? { x: e.clientX, y: e.clientY } : null;
    };
    const haut = (e: PointerEvent) => {
      pointeurs.delete(e.pointerId);
      if (!depart || (panzoom.current && panzoom.current.getScale() > 1.01)) return;
      const dx = e.clientX - depart.x;
      const dy = e.clientY - depart.y;
      depart = null;
      if (Math.abs(dx) < SEUIL_GLISSER || Math.abs(dy) > Math.abs(dx)) return;
      if (dx < 0 && suivante !== null) onChanger(suivante);
      if (dx > 0 && precedente !== null) onChanger(precedente);
    };
    const annule = (e: PointerEvent) => {
      pointeurs.delete(e.pointerId);
      depart = null;
    };
    parent.addEventListener('pointerdown', bas, { capture: true });
    window.addEventListener('pointerup', haut, { capture: true });
    window.addEventListener('pointercancel', annule, { capture: true });
    return () => {
      parent.removeEventListener('pointerdown', bas, { capture: true });
      window.removeEventListener('pointerup', haut, { capture: true });
      window.removeEventListener('pointercancel', annule, { capture: true });
    };
  }, [onChanger, precedente, suivante]);

  const surClavier = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' && precedente !== null) onChanger(precedente);
    if (e.key === 'ArrowRight' && suivante !== null) onChanger(suivante);
  };

  if (!photo) return null;
  return (
    <dialog
      ref={dialogue}
      className="visionneuse"
      aria-label="Photos d’origine"
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      onKeyDown={surClavier}
    >
      <div className="visionneuse-barre">
        <button type="button" className="bouton-icone bouton-sur-sombre" onClick={onFermer} aria-label="Fermer la visionneuse">
          <X size={24} aria-hidden="true" />
        </button>
        <p className="visionneuse-legende" aria-live="polite">
          Photo {index + 1} sur {photos.length} · {photo.nom}
        </p>
        {zoome ? (
          <button
            type="button"
            className="bouton-icone bouton-sur-sombre"
            onClick={() => panzoom.current?.reset()}
            aria-label="Revenir à la taille normale"
          >
            <RotateCcw size={22} aria-hidden="true" />
          </button>
        ) : (
          <span className="bouton-icone-place" />
        )}
      </div>
      <div
        ref={scene}
        className="visionneuse-scene"
        onDoubleClick={(e) => {
          const pz = panzoom.current;
          if (!pz) return;
          if (pz.getScale() > 1.01) pz.reset();
          else pz.zoomToPoint(2.5, { clientX: e.clientX, clientY: e.clientY });
        }}
      >
        {photo.type === 'image' ? (
          erreur ? (
            <p className="visionneuse-erreur">
              Impossible d’afficher cette photo (hors connexion, et pas encore enregistrée sur cet appareil ?).
            </p>
          ) : (
            <img
              key={photo.src}
              ref={image}
              src={adressePhoto(photo.src)}
              alt={`Photo d’origine ${index + 1} sur ${photos.length}`}
              draggable={false}
              onError={() => setErreur(true)}
            />
          )
        ) : (
          <div className="visionneuse-pdf">
            <FileText size={48} aria-hidden="true" />
            <p>{photo.nom}</p>
            <a className="bouton bouton-principal" href={adressePhoto(photo.src)} target="_blank" rel="noreferrer">
              Ouvrir le PDF <ExternalLink size={18} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
      {photos.length > 1 && (
        <div className="visionneuse-navigation">
          <button
            type="button"
            className="bouton-icone bouton-sur-sombre"
            onClick={() => precedente !== null && onChanger(precedente)}
            disabled={precedente === null}
            aria-label="Photo précédente"
          >
            <ChevronLeft size={28} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="bouton-icone bouton-sur-sombre"
            onClick={() => suivante !== null && onChanger(suivante)}
            disabled={suivante === null}
            aria-label="Photo suivante"
          >
            <ChevronRight size={28} aria-hidden="true" />
          </button>
        </div>
      )}
    </dialog>
  );
}
