import { BookOpen } from 'lucide-react';
import { icones } from 'virtual:contenu/icones';

/** Icône Lucide d'une matière (liste générée au build à partir de matieres.json). */
export function IconeMatiere({ nom, taille = 24 }: { nom: string; taille?: number }) {
  const Icone = icones[nom] ?? BookOpen;
  return <Icone size={taille} aria-hidden="true" className="icone-matiere" />;
}
