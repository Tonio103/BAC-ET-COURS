// « À retravailler » (écrans Réviser et Progrès) : les chapitres aux résultats les plus faibles.
// Règle dans etat/retravailler.ts et docs/decisions.md.
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { tousLesChapitres, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { useProgression, type FiltreNiveau } from '../etat/progression';
import { formaterNote, SEUIL_NOTE } from '../etat/controle';
import { chapitresARetravailler, SEUIL_QUIZ } from '../etat/retravailler';
import { styleMatiere } from '../outils/matiere';
import { IconeMatiere } from './IconeMatiere';

export function ARetravailler({ niveau, className = '' }: { niveau: FiltreNiveau; className?: string }) {
  const p = useProgression();
  const faibles = useMemo(() => chapitresARetravailler(tousLesChapitres(niveau), p), [niveau, p]);
  return (
    <section className={`bloc bloc-retravailler ${className}`} aria-labelledby="titre-retravailler">
      <h2 id="titre-retravailler" className="bloc-titre">
        À retravailler
      </h2>
      {faibles.length === 0 ? (
        <p className="discret">
          Rien pour l’instant. Un chapitre apparaît ici quand la moyenne de ses quiz passe sous {SEUIL_QUIZ} %, quand
          son dernier mini-contrôle est sous {SEUIL_NOTE} / 20 ou quand beaucoup de ses cartes sont ratées.
        </p>
      ) : (
        <ul className="liste-chapitres">
          {faibles.map((f) => {
            const c = trouverChapitre(f.cle);
            if (!c) return null;
            const m = trouverMatiere(c.matiere);
            const raisons = [
              f.quiz !== null ? `moyenne des quiz : ${f.quiz} %` : null,
              f.ratees !== null ? `${f.ratees} % des cartes vues ratées` : null,
              f.controle !== null ? `dernier mini-contrôle : ${formaterNote(f.controle)} / 20` : null,
            ].filter(Boolean);
            return (
              <li key={f.cle}>
                <Link
                  to={urlChapitre(c, f.ratees !== null ? 'cartes' : 'fiche')}
                  className="ligne-chapitre avec-matiere"
                  style={styleMatiere(m)}
                >
                  <IconeMatiere nom={m?.icone ?? ''} taille={22} />
                  <span className="ligne-chapitre-textes">
                    <span className="ligne-chapitre-titre">{c.titre}</span>
                    <span className="petit discret">
                      {m?.nom} · {raisons.join(', ')}
                    </span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className="discret" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
