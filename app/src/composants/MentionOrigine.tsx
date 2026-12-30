// Sous-titre d'un chapitre et liste de ses sources (voir docs/decisions.md, 2026-12-30).
import { BookMarked } from 'lucide-react';
import { formaterDate } from '../etat/jour';
import type { ChapitreIndex, Reference } from '../partage/types';

/** Ligne sous le titre d'un chapitre dans les listes. */
export function sousTitreChapitre(c: ChapitreIndex): string {
  if (c.origine === 'fiche-claude') return 'Fiche de révision';
  return c.dateCours ? `Cours du ${formaterDate(c.dateCours)}` : 'Cours';
}

function LigneReference({ r }: { r: Reference }) {
  const details = [r.auteur, r.date].filter(Boolean).join(', ');
  return (
    <li>
      {r.url ? (
        <a href={r.url} target="_blank" rel="noopener noreferrer">
          {r.titre}
        </a>
      ) : (
        r.titre
      )}
      {details && `, ${details}`}
      {r.consulte && ` (consulté le ${formaterDate(r.consulte)})`}
    </li>
  );
}

/** Sources d'un chapitre, en bas de chaque onglet (repliées). */
export function MentionOrigine({ c }: { c: ChapitreIndex }) {
  const n = c.references.length;
  if (n === 0) return null;
  return (
    <details className="mention-origine">
      <summary>
        <BookMarked size={18} aria-hidden="true" />
        {n === 1 ? 'Source' : `Sources (${n})`}
      </summary>
      <ul>
        {c.references.map((r, i) => (
          <LigneReference key={i} r={r} />
        ))}
      </ul>
    </details>
  );
}
