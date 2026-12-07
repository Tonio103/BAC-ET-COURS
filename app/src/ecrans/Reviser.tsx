// Écran Réviser (cahier des charges, section 10) : cartes du jour par matière, révision libre,
// quiz mélangé et chapitres à retravailler. Tout suit le niveau choisi (Première, Terminale, Tout).
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronDown, ChevronRight, Inbox } from 'lucide-react';
import { chapitresDe, contenuVide, index, tousLesChapitres, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { EtatVide, Segments } from '../composants/Elements';
import { IconeMatiere } from '../composants/IconeMatiere';
import { dureeEstimee, useCartesDuJour } from '../etat/calculs';
import { modifierReglages, useProgression, type FiltreNiveau } from '../etat/progression';
import { chapitresARetravailler, SEUIL_QUIZ } from '../etat/retravailler';
import { styleMatiere } from '../outils/matiere';
import { pluriel } from '../partage/texte';
import type { ChapitreIndex } from '../partage/types';

const NIVEAUX: { valeur: FiltreNiveau; libelle: string }[] = [
  { valeur: 'premiere', libelle: 'Première' },
  { valeur: 'terminale', libelle: 'Terminale' },
  { valeur: 'tout', libelle: 'Tout' },
];

type Quoi = 'cartes' | 'quiz';

const NOMBRES_CARTES = [
  { valeur: '10', libelle: '10' },
  { valeur: '20', libelle: '20' },
  { valeur: '40', libelle: '40' },
  { valeur: 'toutes', libelle: 'Toutes' },
];
const NOMBRES_QUESTIONS = [
  { valeur: '5', libelle: '5' },
  { valeur: '10', libelle: '10' },
  { valeur: '20', libelle: '20' },
  { valeur: 'toutes', libelle: 'Toutes' },
];

function CartesDuJour() {
  const { total, parMatiere, cartesDisponibles } = useCartesDuJour();
  return (
    <section className="bloc reviser-jour" aria-labelledby="titre-du-jour">
      <h2 id="titre-du-jour" className="bloc-titre">
        Cartes du jour
      </h2>
      {cartesDisponibles === 0 ? (
        <p className="discret">Aucune flashcard pour ce niveau : elles apparaîtront avec les cours.</p>
      ) : total === 0 ? (
        <p>Rien à revoir aujourd’hui. La révision libre reprend les chapitres de ton choix.</p>
      ) : (
        <>
          <p className="aujourdhui-nombre">
            <strong>{pluriel(total, 'carte')}</strong> <span className="petit discret">· {dureeEstimee(total)}</span>
          </p>
          <p className="petit discret">Une matière seulement : touche sa pastille.</p>
          <ul className="pastilles-matieres">
            {index.matieres.map((m) => {
              const n = parMatiere.get(m.id) ?? 0;
              if (n === 0) return null;
              return (
                <li key={m.id}>
                  <Link to={`/session?mode=jour&matiere=${m.id}`} className="pastille-matiere avec-matiere" style={styleMatiere(m)}>
                    <IconeMatiere nom={m.icone} taille={18} />
                    <span>{m.nom}</span>
                    <span className="pastille-matiere-nombre">
                      {n}
                      <span className="visuellement-cache"> {n > 1 ? 'cartes' : 'carte'}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link to="/session?mode=jour" className="bouton bouton-principal bouton-large">
            Réviser les cartes du jour
          </Link>
        </>
      )}
    </section>
  );
}

function RevisionLibre({ niveau }: { niveau: FiltreNiveau }) {
  const navigate = useNavigate();
  const [quoi, setQuoi] = useState<Quoi>('cartes');
  const [nombreCartes, setNombreCartes] = useState('20');
  const [nombreQuestions, setNombreQuestions] = useState('10');
  const [coches, setCoches] = useState<Set<string>>(() => new Set());
  const [ouvertes, setOuvertes] = useState<Set<string>>(() => new Set());
  const nombreDe = (c: ChapitreIndex) => (quoi === 'cartes' ? c.cartes.length : c.questions.length);
  const decompte = (n: number) => (quoi === 'cartes' ? pluriel(n, 'carte') : pluriel(n, 'question'));
  const matieres = index.matieres
    .map((m) => ({ m, chapitres: chapitresDe(m.id, niveau).filter((c) => nombreDe(c) > 0) }))
    .filter((x) => x.chapitres.length > 0);
  // Seuls les chapitres affichés (niveau et type choisis) comptent dans la sélection.
  const selection = matieres.flatMap((x) => x.chapitres).filter((c) => coches.has(c.cle));
  const disponibles = selection.reduce((n, c) => n + nombreDe(c), 0);
  const nombre = quoi === 'cartes' ? nombreCartes : nombreQuestions;

  const cocher = (cles: string[], oui: boolean) =>
    setCoches((avant) => {
      const apres = new Set(avant);
      for (const k of cles) {
        if (oui) apres.add(k);
        else apres.delete(k);
      }
      return apres;
    });
  const deplier = (id: string) =>
    setOuvertes((avant) => {
      const apres = new Set(avant);
      if (apres.has(id)) apres.delete(id);
      else apres.add(id);
      return apres;
    });
  const lancer = () => {
    const p = new URLSearchParams();
    if (quoi === 'cartes') p.set('mode', 'libre');
    p.set('chapitres', selection.map((c) => c.cle).join(','));
    if (nombre !== 'toutes') p.set('nombre', nombre);
    navigate(`/${quoi === 'cartes' ? 'session' : 'quiz'}?${p.toString()}`);
  };

  return (
    <section className="bloc reviser-libre" aria-labelledby="titre-libre">
      <h2 id="titre-libre" className="bloc-titre">
        Révision libre
      </h2>
      <div className="libre-reglage">
        <span className="libre-etiquette" aria-hidden="true">
          Réviser
        </span>
        <Segments
          libelle="Réviser des cartes ou faire un quiz"
          options={[
            { valeur: 'cartes', libelle: 'Des cartes' },
            { valeur: 'quiz', libelle: 'Un quiz' },
          ]}
          valeur={quoi}
          onChange={setQuoi}
        />
      </div>
      {matieres.length === 0 ? (
        <p className="discret">{quoi === 'cartes' ? 'Aucune carte' : 'Aucune question'} pour ce niveau pour l’instant.</p>
      ) : (
        <ul className="choix-matieres" aria-label="Matières et chapitres à réviser">
          {matieres.map(({ m, chapitres }) => {
            const cles = chapitres.map((c) => c.cle);
            const nbCoches = cles.filter((k) => coches.has(k)).length;
            const ouverte = ouvertes.has(m.id);
            const idListe = `chapitres-${m.id}`;
            return (
              <li key={m.id} className="avec-matiere" style={styleMatiere(m)}>
                <div className="choix-ligne">
                  <label className="choix-case">
                    <input
                      type="checkbox"
                      checked={nbCoches === cles.length}
                      ref={(el) => {
                        if (el) el.indeterminate = nbCoches > 0 && nbCoches < cles.length;
                      }}
                      onChange={(e) => cocher(cles, e.target.checked)}
                    />
                    <IconeMatiere nom={m.icone} taille={20} />
                    <span className="choix-textes">
                      <span className="choix-nom">{m.nom}</span>
                      <span className="petit discret">
                        {nbCoches > 0 && nbCoches < cles.length
                          ? `${nbCoches} chapitres sur ${cles.length}`
                          : pluriel(cles.length, 'chapitre')}
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="bouton-icone"
                    aria-expanded={ouverte}
                    aria-controls={idListe}
                    aria-label={`Choisir des chapitres de ${m.nom}`}
                    onClick={() => deplier(m.id)}
                  >
                    <ChevronDown size={20} aria-hidden="true" className={`chevron${ouverte ? ' chevron-ouvert' : ''}`} />
                  </button>
                </div>
                <ul id={idListe} className="choix-chapitres" hidden={!ouverte}>
                  {chapitres.map((c) => (
                    <li key={c.cle}>
                      <label className="choix-case">
                        <input type="checkbox" checked={coches.has(c.cle)} onChange={(e) => cocher([c.cle], e.target.checked)} />
                        <span className="choix-textes">
                          <span>{c.titre}</span>
                          <span className="petit discret">
                            {niveau === 'tout' && `${c.niveau === 'premiere' ? 'Première' : 'Terminale'} · `}
                            {decompte(nombreDe(c))}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      <div className="libre-reglage">
        <span className="libre-etiquette" aria-hidden="true">
          Combien
        </span>
        {quoi === 'cartes' ? (
          <Segments libelle="Nombre de cartes" options={NOMBRES_CARTES} valeur={nombreCartes} onChange={setNombreCartes} />
        ) : (
          <Segments libelle="Nombre de questions" options={NOMBRES_QUESTIONS} valeur={nombreQuestions} onChange={setNombreQuestions} />
        )}
      </div>
      <p className="petit discret" aria-live="polite">
        {selection.length === 0
          ? 'Coche au moins une matière ou un chapitre.'
          : `${pluriel(selection.length, 'chapitre')} coché${selection.length > 1 ? 's' : ''} : ${decompte(disponibles)} en tout.`}
      </p>
      <button type="button" className="bouton bouton-principal bouton-large" disabled={selection.length === 0} onClick={lancer}>
        {quoi === 'cartes' ? 'Lancer les cartes' : 'Lancer le quiz'}
      </button>
    </section>
  );
}

function QuizMelange({ niveau }: { niveau: FiltreNiveau }) {
  const questions = tousLesChapitres(niveau).reduce((n, c) => n + c.questions.length, 0);
  return (
    <section className="bloc reviser-melange" aria-labelledby="titre-melange">
      <h2 id="titre-melange" className="bloc-titre">
        Quiz mélangé
      </h2>
      {questions === 0 ? (
        <p className="discret">Aucune question de quiz pour ce niveau pour l’instant.</p>
      ) : (
        <>
          <p>
            {questions > 10
              ? `Dix questions tirées au hasard parmi les ${questions} du niveau choisi.`
              : `${pluriel(questions, 'question')} du niveau choisi, dans le désordre.`}
          </p>
          <Link to="/quiz?mode=melange" className="bouton bouton-secondaire bouton-large">
            Lancer le quiz mélangé
          </Link>
        </>
      )}
    </section>
  );
}

function ARetravailler({ niveau }: { niveau: FiltreNiveau }) {
  const p = useProgression();
  const faibles = useMemo(() => chapitresARetravailler(tousLesChapitres(niveau), p), [niveau, p]);
  return (
    <section className="bloc reviser-retravailler" aria-labelledby="titre-retravailler">
      <h2 id="titre-retravailler" className="bloc-titre">
        À retravailler
      </h2>
      {faibles.length === 0 ? (
        <p className="discret">
          Rien pour l’instant. Un chapitre apparaît ici quand la moyenne de ses quiz passe sous {SEUIL_QUIZ} % ou quand
          beaucoup de ses cartes sont ratées.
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

export function Reviser() {
  const { reglages } = useProgression();
  const niveau = reglages.niveau;
  return (
    <div className="page page-large reviser">
      <header className="accueil-en-tete">
        <h1>Réviser</h1>
      </header>
      {contenuVide ? (
        <EtatVide Icone={Inbox} titre="Rien à réviser pour l’instant">
          <p>Les cartes et les quiz apparaîtront ici avec tes premiers cours.</p>
        </EtatVide>
      ) : (
        <>
          <Segments libelle="Niveau" options={NIVEAUX} valeur={niveau} onChange={(v) => modifierReglages({ niveau: v })} />
          <div className="reviser-grille">
            <CartesDuJour />
            <RevisionLibre niveau={niveau} />
            <QuizMelange niveau={niveau} />
            <ARetravailler niveau={niveau} />
          </div>
        </>
      )}
    </div>
  );
}
