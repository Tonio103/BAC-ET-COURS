// Bac de maths : chapitres à revoir (par défaut ceux de première), formulaire tiré des cartes
// « formule », méthodes des cours, cartes et quiz de ces chapitres.
import { Suspense, use, useId, useState } from 'react';
import { Link } from 'react-router';
import { Sigma } from 'lucide-react';
import { chargerBac, index, trouverChapitre, trouverMatiere } from '../contenu';
import { LimiteChargement, SectionMethodes, urlPartie, useFeuilleFormules } from '../composants/BacCommun';
import { Chargement, EtatVide, Interrupteur } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { maitrise } from '../etat/calculs';
import { useProgression } from '../etat/progression';
import { QUESTIONS_PAR_QUIZ } from '../etat/quiz';
import { styleMatiere } from '../outils/matiere';
import type { BacMaths as DonneesMaths, ChapitreIndex, FormuleBac } from '../partage/types';
import { pluriel } from '../partage/texte';
import { LigneChapitre } from './Matiere';
import { moyenneQuiz } from './quiz-scores';

const CARTES_PAR_SESSION = 20;

function Formule({ k, cachee, onReveler }: { k: FormuleBac; cachee: boolean; onReveler: () => void }) {
  const id = useId();
  return (
    <div className="bac-formule">
      <dt id={id} dangerouslySetInnerHTML={{ __html: k.recto }} />
      <dd>
        {cachee ? (
          <button type="button" className="bac-formule-cachee" onClick={onReveler} aria-describedby={id}>
            Afficher la formule
          </button>
        ) : (
          <span dangerouslySetInnerHTML={{ __html: k.verso }} />
        )}
      </dd>
    </div>
  );
}

function Formulaire({ groupes }: { groupes: DonneesMaths['formules'] }) {
  const [cacher, setCacher] = useState(false);
  const [revelees, setRevelees] = useState<Set<string>>(() => new Set());
  const changerMode = (actif: boolean) => {
    setCacher(actif);
    setRevelees(new Set());
  };
  const toutes = groupes.flatMap((g) => g.cartes.map((k) => k.id));
  return (
    <section aria-labelledby="titre-formulaire">
      <h2 id="titre-formulaire" className="intertitre">
        Formulaire
      </h2>
      {groupes.length === 0 ? (
        <p className="discret">Les cartes « formule » de tes chapitres de maths apparaîtront ici.</p>
      ) : (
        <>
          <p className="petit discret bac-aide">Les formules de tes flashcards, chapitre par chapitre.</p>
          <div className="fiche-outils">
            <Interrupteur libelle="Cacher les formules" actif={cacher} onChange={changerMode} />
            {cacher && revelees.size < toutes.length && (
              <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={() => setRevelees(new Set(toutes))}>
                Tout afficher
              </button>
            )}
          </div>
          {groupes.map((g) => {
            const c = trouverChapitre(g.cle);
            return (
              <div key={g.cle} className="bac-groupe">
                <h3 className="bac-groupe-titre">{c?.titre ?? g.cle}</h3>
                <dl className="bloc bac-formules">
                  {g.cartes.map((k) => (
                    <Formule
                      key={k.id}
                      k={k}
                      cachee={cacher && !revelees.has(k.id)}
                      onReveler={() => setRevelees((r) => new Set(r).add(k.id))}
                    />
                  ))}
                </dl>
                {c && (
                  <Link to={urlPartie(g.cle, 'cours', null) ?? '/'} className="lien-discret petit">
                    Ouvrir le cours
                  </Link>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

function ContenuMaths() {
  const bac = use(chargerBac());
  useFeuilleFormules(bac);
  const ma = bac.maths as DonneesMaths;
  const p = useProgression();
  const chapitres = ma.chapitres.map((cle) => trouverChapitre(cle)).filter((c): c is ChapitreIndex => Boolean(c));
  const ids = chapitres.flatMap((c) => c.cartes.map((k) => k.id));
  const nbQuestions = chapitres.reduce((n, c) => n + c.onglets.quiz, 0);
  const valeur = maitrise(ids, p.cartes);
  const moyenne = moyenneQuiz(p.quiz, chapitres.map((c) => c.cle));
  const liste = encodeURIComponent(chapitres.map((c) => c.cle).join(','));

  if (chapitres.length === 0) {
    return (
      <EtatVide Icone={Sigma} titre="Pas encore de chapitre de maths">
        <p>
          Les chapitres de première de ta matière de maths apparaîtront ici dès que leurs cours auront été ajoutés
          (dépose les photos dans <code>inbox/</code>, puis lance <code>/ajouter-cours</code>).
        </p>
      </EtatVide>
    );
  }
  return (
    <>
      <dl className="chiffres">
        <div>
          <dt>Chapitres</dt>
          <dd>{chapitres.length}</dd>
        </div>
        <div>
          <dt>Cartes</dt>
          <dd>{ids.length}</dd>
        </div>
        <div>
          <dt>Maîtrise</dt>
          <dd>{valeur === null ? '—' : `${valeur} %`}</dd>
        </div>
        <div>
          <dt>Quiz</dt>
          <dd>{moyenne === null ? '—' : `${moyenne} %`}</dd>
        </div>
      </dl>
      <div className="actions-matiere">
        {ids.length > 0 ? (
          <Link
            to={`/session?mode=libre&chapitres=${liste}&nombre=${CARTES_PAR_SESSION}&retour=/bac/maths`}
            className="bouton bouton-principal bouton-matiere"
          >
            Réviser {pluriel(Math.min(CARTES_PAR_SESSION, ids.length), 'carte')}
          </Link>
        ) : (
          <span className="bouton bouton-principal bouton-matiere bouton-inactif" aria-disabled="true">
            Pas encore de cartes
          </span>
        )}
        {nbQuestions > 0 ? (
          <Link to={`/quiz?chapitres=${liste}&nombre=${QUESTIONS_PAR_QUIZ}&retour=/bac/maths`} className="bouton bouton-secondaire">
            Quiz mélangé
          </Link>
        ) : (
          <span className="bouton bouton-secondaire bouton-inactif" aria-disabled="true">
            Quiz mélangé
          </span>
        )}
      </div>

      <Formulaire groupes={ma.formules} />

      <SectionMethodes methodes={ma.methodes} vide="Les encadrés « Méthode » de tes cours de maths apparaîtront ici." />

      <section aria-labelledby="titre-chapitres-bac">
        <h2 id="titre-chapitres-bac" className="intertitre">
          Chapitres
        </h2>
        <ul className="liste-chapitres bloc">
          {chapitres.map((c) => (
            <LigneChapitre key={c.cle} c={c} />
          ))}
        </ul>
      </section>
    </>
  );
}

function MathsAbsent() {
  return (
    <EtatVide Icone={Sigma} titre="Tes cours de maths ne sont pas encore là">
      <p>
        Dépose les photos de tes cours de maths dans <code>inbox/</code>, puis lance <code>/ajouter-cours</code> dans
        Claude Code. Tu trouveras ici :
      </p>
      <ul>
        <li>un formulaire, fait des formules de tes flashcards ;</li>
        <li>les méthodes de tes cours ;</li>
        <li>tes chapitres de première, avec leur maîtrise, et de quoi réviser leurs cartes et leurs quiz.</li>
      </ul>
    </EtatVide>
  );
}

export function BacMaths() {
  const ma = index.bac.maths;
  const m = trouverMatiere(ma?.matiere);
  return (
    <div className="avec-matiere" style={styleMatiere(m)}>
      <EnTete
        titre="Bac de maths"
        sousTitre={ma && ma.chapitres.length ? pluriel(ma.chapitres.length, 'chapitre') : undefined}
        parent="/bac"
      />
      <div className="page bac">
        {ma ? (
          <LimiteChargement>
            <Suspense fallback={<Chargement />}>
              <ContenuMaths />
            </Suspense>
          </LimiteChargement>
        ) : (
          <MathsAbsent />
        )}
      </div>
    </div>
  );
}
