// Barre du haut des écrans plein écran (session de cartes, quiz) : quitter, progression, compteur.
import { X } from 'lucide-react';

export function BarreSession({
  faits: nombreFaits,
  numero,
  total,
  libelleQuitter,
  libelleProgression,
  onQuitter,
}: {
  /** Nombre d'éléments faits (la barre). */
  faits: number;
  /** Numéro de l'élément affiché, à partir de 1 (le compteur « 3 / 10 »). */
  numero: number;
  total: number;
  libelleQuitter: string;
  libelleProgression: string;
  onQuitter: () => void;
}) {
  const faits = Math.min(nombreFaits, total);
  return (
    <div className="session-tete">
      <button type="button" className="bouton-icone" onClick={onQuitter} aria-label={libelleQuitter}>
        <X size={24} aria-hidden="true" />
      </button>
      <div
        className="session-barre"
        role="progressbar"
        aria-label={libelleProgression}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={faits}
      >
        <span className="session-barre-valeur" style={{ width: `${total ? (faits / total) * 100 : 0}%` }} />
      </div>
      <span className="session-compteur" aria-hidden="true">
        {Math.min(numero, total)} / {total}
      </span>
    </div>
  );
}
