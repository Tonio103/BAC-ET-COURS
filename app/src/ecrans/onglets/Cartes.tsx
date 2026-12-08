// Onglet Cartes : résumé, boutons de révision et liste des cartes (le verso apparaît au toucher).
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useJour } from '../../etat/calculs';
import { estARevoir, repartition } from '../../etat/leitner';
import { useProgression } from '../../etat/progression';
import { termesASurligner } from '../../outils/recherche';
import { surligner } from '../../outils/surligner';
import { NOMS_TYPES_CARTE, type ChapitreDetail, type ChapitreIndex, type TypeCarte } from '../../partage/types';
import { pluriel } from '../../partage/texte';
import { montrer } from './Cours';

export function OngletCartes({ detail, chapitre }: { detail: ChapitreDetail; chapitre: ChapitreIndex }) {
  const p = useProgression();
  const jour = useJour();
  const [filtre, setFiltre] = useState<TypeCarte | 'toutes'>('toutes');
  const ids = detail.cartes.map((c) => c.id);
  const r = repartition(ids, p.cartes);
  const aRevoir = ids.filter((id) => estARevoir(p.cartes[id], jour)).length;
  const types = useMemo(() => [...new Set(detail.cartes.map((c) => c.type))], [detail.cartes]);
  const visibles = filtre === 'toutes' ? detail.cartes : detail.cartes.filter((c) => c.type === filtre);
  const base = `/session?chapitre=${encodeURIComponent(chapitre.cle)}`;
  const [params] = useSearchParams();
  const carteDemandee = params.get('carte');
  const motsCherches = params.get('surligner');

  // Arrivée sur une carte (depuis la recherche) : elle s'ouvre, défile jusqu'à l'écran et ses mots sont surlignés.
  useEffect(() => {
    if (!carteDemandee) return;
    const element = document.getElementById(`carte-${carteDemandee}`);
    if (!element) return;
    const details = element.querySelector('details');
    if (details) details.open = true;
    const { retirer } = surligner([element], termesASurligner(motsCherches));
    const attente = window.setTimeout(() => montrer(element), 60);
    return () => {
      window.clearTimeout(attente);
      retirer();
    };
  }, [carteDemandee, motsCherches]);

  return (
    <div className="onglet-cartes">
      <section className="bloc" aria-label="Résumé des cartes">
        <dl className="chiffres chiffres-compacts">
          <div>
            <dt>Cartes</dt>
            <dd>{r.total}</dd>
          </div>
          <div>
            <dt>À revoir</dt>
            <dd>{aRevoir}</dd>
          </div>
          <div>
            <dt>Nouvelles</dt>
            <dd>{r.nouvelles}</dd>
          </div>
          <div>
            <dt>Maîtrisées</dt>
            <dd>{r.maitrisees}</dd>
          </div>
        </dl>
        <div className="repartition" role="img" aria-label={`Répartition dans les boîtes : ${r.boites.map((n, i) => `boîte ${i + 1} : ${n}`).join(', ')}, jamais vues : ${r.nouvelles}`}>
          {[...r.boites.map((n, i) => ({ n, classe: `boite-${i + 1}` })), { n: r.nouvelles, classe: 'boite-neuve' }]
            .filter((b) => b.n > 0)
            .map((b) => (
              <span key={b.classe} className={`repartition-part ${b.classe}`} style={{ flexGrow: b.n }} />
            ))}
        </div>
      </section>
      <div className="actions-cartes">
        <Link to={`${base}&mode=jour`} className="bouton bouton-principal bouton-large">
          Réviser les cartes à revoir
        </Link>
        <Link to={`${base}&mode=tout`} className="bouton bouton-secondaire">
          Réviser tout le chapitre
        </Link>
        <Link to={`${base}&mode=ratees`} className="bouton bouton-secondaire">
          Seulement les cartes ratées
        </Link>
      </div>
      {types.length > 1 && (
        <div className="filtres" role="group" aria-label="Filtrer par type de carte">
          {(['toutes', ...types] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`filtre${filtre === t ? ' filtre-actif' : ''}`}
              aria-pressed={filtre === t}
              onClick={() => setFiltre(t)}
            >
              {t === 'toutes' ? 'Toutes' : NOMS_TYPES_CARTE[t]}
            </button>
          ))}
        </div>
      )}
      <p className="petit discret">{pluriel(visibles.length, 'carte')} : touche une carte pour voir la réponse.</p>
      <ul className="liste-cartes">
        {visibles.map((c) => (
          <li key={c.id} id={`carte-${c.id}`}>
            <details className="carte-liste">
              <summary>
                <span className="carte-liste-type">{NOMS_TYPES_CARTE[c.type]}</span>
                <span className="carte-liste-recto" dangerouslySetInnerHTML={{ __html: c.recto }} />
              </summary>
              <div className="carte-liste-verso" dangerouslySetInnerHTML={{ __html: c.verso }} />
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
