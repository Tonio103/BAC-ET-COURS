// Origine d'un chapitre qui ne vient pas d'un cours en photos (voir docs/decisions.md).
import { Info } from 'lucide-react';
import { formaterDate } from '../etat/jour';
import { pluriel } from '../partage/texte';
import type { ChapitreIndex, Reference } from '../partage/types';

/** Ligne sous le titre d'un chapitre dans les listes. */
export function sousTitreChapitre(c: ChapitreIndex): string {
  if (c.origine === 'fiche-claude') return 'Fiche faite avec Claude, pas ton cours';
  if (c.origine === 'sources') return 'D’après des sources, pas ton cours';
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

/** Encadré en tête de chaque onglet d'un chapitre « fiche-claude » ou « sources ». */
export function MentionOrigine({ c }: { c: ChapitreIndex }) {
  if (c.origine === 'cours') return null;
  const texte =
    c.origine === 'fiche-claude'
      ? 'Ce chapitre reprend une fiche faite avec Claude, pas la transcription de ton cours : elle peut contenir des ajouts ou des erreurs. En cas de doute, c’est ton cours qui compte.'
      : 'Ce chapitre est rédigé d’après les sources citées, pas d’après ton cours : ton professeur a pu présenter les notions autrement. En cas de doute, c’est ton cours qui compte.';
  const n = c.references.length;
  const resume =
    c.origine !== 'sources' ? 'Voir la fiche d’origine' : n === 1 ? 'Voir la source' : `Voir les ${pluriel(n, 'source')}`;
  return (
    <aside className="mention-origine" aria-label="Origine du chapitre">
      <p className="mention-origine-titre">
        <Info size={18} aria-hidden="true" />
        Pas d’après ton cours
      </p>
      <p>{texte}</p>
      {c.references.length > 0 && (
        <details>
          <summary>{resume}</summary>
          <ul>
            {c.references.map((r, i) => (
              <LigneReference key={i} r={r} />
            ))}
          </ul>
        </details>
      )}
    </aside>
  );
}
