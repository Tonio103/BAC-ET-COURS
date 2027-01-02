// Lien vers l'espace Bac, sur l'accueil et l'écran Réviser.
import { Link } from 'react-router';
import { ChevronRight, GraduationCap } from 'lucide-react';
import { index } from '../contenu';
import { compterTextes } from '../etat/bac';
import { useProgression } from '../etat/progression';
import { accord } from '../partage/texte';

export function LienBac({ className = '' }: { className?: string }) {
  const p = useProgression();
  const fr = index.bac.francais;
  const compte = fr ? compterTextes(fr.textes, p.bac.textes) : null;
  const detail =
    compte && compte.total > 0
      ? `Français : ${compte.maitrises} ${accord(compte.maitrises, 'texte maîtrisé', 'textes maîtrisés')} sur ${compte.total}`
      : 'Français et maths : textes, œuvres, méthodes, formules';
  return (
    <Link to="/bac" className={`bloc bloc-lien lien-bac ${className}`}>
      <span className="pastille-icone" aria-hidden="true">
        <GraduationCap size={22} className="lien-bac-icone" />
      </span>
      <span className="bloc-lien-textes">
        <span className="bloc-lien-titre">Préparer le bac</span>
        <span className="petit discret">{detail}</span>
      </span>
      <ChevronRight size={20} aria-hidden="true" className="discret" />
    </Link>
  );
}
