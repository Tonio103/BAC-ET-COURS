// Liste des passages [illisible] et [incertain : …] de tous les cours, avec un lien vers chacun.
import { Link } from 'react-router';
import { CircleCheck } from 'lucide-react';
import { index, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { EtatVide } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { styleMatiere } from '../outils/matiere';
import type { PassageAVerifier } from '../partage/types';

function Extrait({ p }: { p: PassageAVerifier }) {
  const position = p.extrait.indexOf(p.marqueur);
  if (position < 0) return <span>{p.extrait}</span>;
  return (
    <span>
      {p.extrait.slice(0, position)}
      <mark className="a-verifier">{p.marqueur}</mark>
      {p.extrait.slice(position + p.marqueur.length)}
    </span>
  );
}

export function AVerifier() {
  const groupes = new Map<string, PassageAVerifier[]>();
  for (const p of index.aVerifier) groupes.set(p.cle, [...(groupes.get(p.cle) ?? []), p]);
  return (
    <div>
      <EnTete titre="Passages à vérifier" parent="/" />
      <div className="page">
        {groupes.size === 0 ? (
          <EtatVide Icone={CircleCheck} titre="Aucun passage à vérifier">
            <p>Tous les mots de tes cours ont pu être lus sur les photos.</p>
          </EtatVide>
        ) : (
          <>
            <p className="discret intro-page">
              Ces mots ou passages étaient mal lisibles sur les photos. Compare avec ton cahier, puis demande la
              correction à Claude Code.
            </p>
            {[...groupes].map(([cle, passages]) => {
              const c = trouverChapitre(cle);
              const m = trouverMatiere(c?.matiere);
              if (!c) return null;
              return (
                <section key={cle} className="avec-matiere" style={styleMatiere(m)} aria-labelledby={`titre-${cle}`}>
                  <h2 id={`titre-${cle}`} className="intertitre intertitre-matiere">
                    {c.titre}
                    <span className="petit discret"> · {m?.nom}</span>
                  </h2>
                  <ul className="liste-passages bloc">
                    {passages.map((p) => (
                      <li key={p.numero}>
                        <Link to={`${urlChapitre(c, 'cours')}?marqueur=${p.numero}`} className="ligne-passage">
                          <Extrait p={p} />
                          {p.titreSection && <span className="petit discret">{p.titreSection}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
