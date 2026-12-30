// Petits éléments d'interface réutilisés partout.
import { useId, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/** Anneau de progression (pourcentage de 0 à 100). */
export function Anneau({ valeur, taille = 36, libelle }: { valeur: number | null; taille?: number; libelle: string }) {
  const epaisseur = 4;
  const rayon = (taille - epaisseur) / 2;
  const circonference = 2 * Math.PI * rayon;
  const part = Math.max(0, Math.min(100, valeur ?? 0)) / 100;
  return (
    <svg className="anneau" width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} role="img" aria-label={libelle}>
      <circle className="anneau-fond" cx={taille / 2} cy={taille / 2} r={rayon} strokeWidth={epaisseur} fill="none" />
      {/* À 0 %, le bout arrondi d'un arc vide dessinait quand même un point de couleur. */}
      {part > 0 && (
        <circle
          className="anneau-valeur"
          cx={taille / 2}
          cy={taille / 2}
          r={rayon}
          strokeWidth={epaisseur}
          fill="none"
          strokeDasharray={`${circonference * part} ${circonference}`}
          transform={`rotate(-90 ${taille / 2} ${taille / 2})`}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Barre de maîtrise horizontale. */
/** Barre de maîtrise. Sans `libelle`, elle est seulement décorative (l'information est donnée en texte à côté). */
export function BarreMaitrise({ valeur, libelle }: { valeur: number | null; libelle?: string }) {
  const accessible = libelle
    ? { role: 'meter', 'aria-label': libelle, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': valeur ?? 0 }
    : { 'aria-hidden': true };
  return (
    <div className="barre-maitrise" {...accessible}>
      <div className="barre-maitrise-valeur" style={{ width: `${valeur ?? 0}%` }} />
    </div>
  );
}

/** Écran ou bloc vide : dit pourquoi c'est vide et quoi faire. */
export function EtatVide({
  Icone,
  titre,
  children,
  action,
  principal = false,
}: {
  Icone?: LucideIcon;
  titre: string;
  children?: ReactNode;
  action?: ReactNode;
  /** Vrai sur un écran sans en-tête (session, quiz) : le titre devient le titre principal (h1). */
  principal?: boolean;
}) {
  const Titre = principal ? 'h1' : 'h2';
  return (
    <div className="etat-vide">
      {Icone && <Icone size={40} aria-hidden="true" className="etat-vide-icone" />}
      <Titre className="etat-vide-titre">{titre}</Titre>
      {children && <div className="etat-vide-texte">{children}</div>}
      {action && <div className="etat-vide-action">{action}</div>}
    </div>
  );
}

/** Interrupteur accessible (case à cocher stylée). */
export function Interrupteur({
  libelle,
  actif,
  onChange,
  aide,
  className = '',
}: {
  libelle: string;
  actif: boolean;
  onChange: (actif: boolean) => void;
  /** Identifiant d'un texte d'explication, lu après le libellé. */
  aide?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <label className={`interrupteur ${className}`} htmlFor={id}>
      <span>{libelle}</span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={actif}
        aria-describedby={aide}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="interrupteur-piste" aria-hidden="true">
        <span className="interrupteur-bouton" />
      </span>
    </label>
  );
}

/** Choix exclusif sous forme de boutons accolés (Première / Terminale / Tout). */
export function Segments<T extends string>({
  libelle,
  options,
  valeur,
  onChange,
}: {
  libelle: string;
  options: { valeur: T; libelle: string }[];
  valeur: T;
  onChange: (v: T) => void;
}) {
  const nom = useId();
  return (
    <fieldset className="segments">
      <legend className="visuellement-cache">{libelle}</legend>
      {options.map((o) => (
        <label key={o.valeur} className={`segment${o.valeur === valeur ? ' segment-actif' : ''}`}>
          <input
            type="radio"
            name={nom}
            value={o.valeur}
            checked={o.valeur === valeur}
            onChange={() => onChange(o.valeur)}
          />
          {o.libelle}
        </label>
      ))}
    </fieldset>
  );
}

export function Chargement({ texte = 'Chargement…' }: { texte?: string }) {
  return (
    <p className="chargement discret" role="status">
      {texte}
    </p>
  );
}
