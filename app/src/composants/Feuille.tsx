// Panneau qui monte du bas de l'écran (fenêtre modale accessible : focus piégé, Échap pour fermer).
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Feuille({
  titre,
  onFermer,
  children,
  className = '',
}: {
  titre: string;
  onFermer: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialogue = ref.current;
    // Le panneau se ferme souvent en changeant d'adresse : il est alors retiré de la page avant
    // d'être fermé, et le navigateur ne rend pas le focus. On le rend nous-mêmes à ce qui l'avait.
    const precedent = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialogue && !dialogue.open) dialogue.showModal();
    return () => {
      if (dialogue?.open) dialogue.close();
      if (precedent?.isConnected && !precedent.closest('dialog')) precedent.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`feuille ${className}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onFermer();
      }}
      onClick={(e) => {
        // Un toucher sur le voile (hors du panneau) ferme.
        if (e.target === ref.current) onFermer();
      }}
    >
      <div className="feuille-panneau">
        <div className="feuille-tete">
          <h2 id={id} className="feuille-titre">
            {titre}
          </h2>
          <button type="button" className="bouton-icone" onClick={onFermer} aria-label="Fermer">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="feuille-corps">{children}</div>
      </div>
    </dialog>
  );
}
