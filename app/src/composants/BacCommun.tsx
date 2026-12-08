// Morceaux communs aux pages de l'espace Bac : chargement du contenu, encadrés « Méthode ».
import { Component, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, CloudOff } from 'lucide-react';
import { trouverChapitre, urlChapitre } from '../contenu';
import type { DetailBac, MethodeBac } from '../partage/types';
import { EtatVide } from './Elements';

/** Le contenu de l'espace Bac n'a pas pu être chargé (hors connexion avant la première visite). */
export class LimiteChargement extends Component<{ children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false };
  static getDerivedStateFromError() {
    return { erreur: true };
  }
  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <EtatVide
        Icone={CloudOff}
        titre="Impossible d’ouvrir cette page"
        action={
          <button type="button" className="bouton bouton-principal" onClick={() => this.setState({ erreur: false })}>
            Réessayer
          </button>
        }
      >
        <p>Elle n’a pas pu être chargée. Vérifie ta connexion internet, puis réessaie.</p>
      </EtatVide>
    );
  }
}

/** Feuille de style des formules, seulement si l'espace Bac en contient. */
export function useFeuilleFormules(bac: DetailBac) {
  useEffect(() => {
    if (bac.formules) void import('katex/dist/katex.min.css');
  }, [bac.formules]);
}

/** Adresse d'une partie du cours (ou de la fiche) d'un chapitre. */
export function urlPartie(cle: string, onglet: 'cours' | 'fiche', ancre: string | null): string | null {
  const c = trouverChapitre(cle);
  if (!c) return null;
  return `${urlChapitre(c, onglet)}${ancre ? `#${encodeURIComponent(ancre)}` : ''}`;
}

/** Encadrés « Méthode » des cours, repliés, rangés par chapitre. */
export function SectionMethodes({ methodes, vide }: { methodes: MethodeBac[]; vide: string }) {
  const groupes: { cle: string; methodes: MethodeBac[] }[] = [];
  for (const m of methodes) {
    const dernier = groupes[groupes.length - 1];
    if (dernier?.cle === m.cle) dernier.methodes.push(m);
    else groupes.push({ cle: m.cle, methodes: [m] });
  }
  return (
    <section aria-labelledby="titre-methodes">
      <h2 id="titre-methodes" className="intertitre">
        Méthodes
      </h2>
      {groupes.length === 0 ? (
        <p className="discret">{vide}</p>
      ) : (
        <>
          <p className="petit discret bac-aide">Les encadrés « Méthode » de tes cours, rangés par chapitre.</p>
          {groupes.map((g) => {
            const c = trouverChapitre(g.cle);
            return (
              <div key={g.cle} className="bac-groupe">
                <h3 className="bac-groupe-titre">{c?.titre ?? g.cle}</h3>
                <ul className="bac-methodes">
                  {g.methodes.map((m, i) => {
                    const lien = urlPartie(m.cle, 'cours', m.ancre);
                    return (
                      <li key={`${m.ancre ?? 'debut'}-${i}`}>
                        <details className="bloc bac-methode">
                          <summary className="bac-methode-resume">
                            <span>{m.titre}</span>
                            <ChevronRight size={20} aria-hidden="true" className="bac-methode-chevron" />
                          </summary>
                          <div className="contenu-html bac-methode-texte" dangerouslySetInnerHTML={{ __html: m.html }} />
                          {lien && (
                            <Link to={lien} className="lien-discret petit">
                              Voir dans le cours
                            </Link>
                          )}
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
