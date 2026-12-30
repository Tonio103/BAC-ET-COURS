// Quiz (cahier des charges, section 10) : une question par écran, retour immédiat avec
// l'explication tirée du cours, écran de fin avec les erreurs. Pas de chronomètre.
//
// Adresse : /quiz?chapitre=<clé>, ?chapitres=<clé>,<clé>…, ?matiere=<id> ou ?mode=melange (tous
// les chapitres du niveau choisi), avec nombre=<n>. Sans nombre : toutes les questions d'un
// chapitre ou d'une sélection, dix pour une matière et pour le quiz mélangé.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { BookOpen, Check, CloudOff, X } from 'lucide-react';
import { chapitresDe, tousLesChapitres, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { BarreSession } from '../composants/BarreSession';
import { Chargement, EtatVide } from '../composants/Elements';
import { PanneauCours } from '../composants/PanneauCours';
import { jourDe } from '../etat/jour';
import { lireProgression, modifierProgression, useProgression, type FiltreNiveau } from '../etat/progression';
import {
  choisirQuestions,
  compterQuestion,
  enregistrerScore,
  meilleurScore,
  ordreDesChoix,
  pourcentage,
  QUESTIONS_PAR_QUIZ,
  type QuestionRef,
} from '../etat/quiz';
import { useDetails } from '../outils/details';
import { styleMatiere } from '../outils/matiere';
import { entierDeParametre, retourDemande, useParametresFenetre, useRetour } from '../outils/navigation';
import type { ChapitreIndex, QuestionDetail } from '../partage/types';

const LETTRES = ['A', 'B', 'C', 'D'];

interface DemandeQuiz {
  chapitres: ChapitreIndex[];
  nombre?: number;
  /** Clé du score : chapitre, « matiere:<id> », « melange » ou « libre » (plusieurs chapitres). */
  cleScore: string;
  /** Page où revenir quand on est arrivé directement sur le quiz (lien, rechargement). */
  parent: string;
  libelleRetour: string;
}

function lireDemande(params: URLSearchParams, niveau: FiltreNiveau): DemandeQuiz {
  const nombre = entierDeParametre(params.get('nombre')) ?? undefined;
  const cle = params.get('chapitre');
  if (cle) {
    const c = trouverChapitre(cle);
    return {
      chapitres: c ? [c] : [],
      nombre,
      cleScore: cle,
      parent: c ? urlChapitre(c, 'quiz') : '/reviser',
      libelleRetour: 'Retour au chapitre',
    };
  }
  const liste = params.get('chapitres');
  if (liste) {
    const chapitres = liste.split(',').flatMap((k) => trouverChapitre(k) ?? []);
    return {
      chapitres,
      nombre,
      cleScore: chapitres.length === 1 ? chapitres[0].cle : 'libre',
      parent: retourDemande(params) ?? '/reviser',
      libelleRetour: 'Retour',
    };
  }
  const matiere = params.get('matiere');
  if (matiere) {
    return {
      chapitres: chapitresDe(matiere, niveau),
      nombre: nombre ?? QUESTIONS_PAR_QUIZ,
      cleScore: `matiere:${matiere}`,
      parent: `/m/${matiere}`,
      libelleRetour: 'Retour à la matière',
    };
  }
  return {
    chapitres: tousLesChapitres(niveau),
    nombre: nombre ?? QUESTIONS_PAR_QUIZ,
    cleScore: 'melange',
    parent: '/reviser',
    libelleRetour: 'Retour',
  };
}

interface Tentative {
  numero: number;
  questions: QuestionRef[];
  /** Ordre d'affichage des réponses de chaque question, tiré à chaque tentative. */
  ordres: Record<string, number[]>;
  /** « Refaire les erreurs » : ni score ni activité, les réponses ont déjà été comptées. */
  boucle: boolean;
}

function tentative(numero: number, questions: QuestionRef[], boucle: boolean): Tentative {
  return { numero, questions, boucle, ordres: Object.fromEntries(questions.map((q) => [q.id, ordreDesChoix(4)])) };
}

interface Reponse {
  position: number;
  ref: QuestionRef;
  /** Indice d'origine de la réponse choisie. */
  choisie: number;
  juste: boolean;
}

/** Route /quiz : un nouveau quiz quand les paramètres changent, mais pas à l'ouverture du panneau du cours. */
export function EcranQuiz() {
  const [params] = useSearchParams();
  const cle = new URLSearchParams(params);
  cle.delete('cours');
  return <Quiz key={cle.toString()} />;
}

function Quiz() {
  const { params, ouvrir, fermer } = useParametresFenetre();
  const [demande] = useState(() => lireDemande(params, lireProgression().reglages.niveau));
  const retour = useRetour(demande.parent);
  const pool = useMemo(
    () => demande.chapitres.flatMap((c) => c.questions.map((id) => ({ id, cle: c.cle, matiere: c.matiere }))),
    [demande],
  );
  const [essai, setEssai] = useState(() => tentative(1, choisirQuestions(pool, demande.nombre), false));
  const [position, setPosition] = useState(0);
  const [reponses, setReponses] = useState<Reponse[]>([]);
  const enregistree = useRef(0);
  const titreQuestion = useRef<HTMLHeadingElement>(null);
  const blocRetour = useRef<HTMLElement>(null);
  const titreFin = useRef<HTMLHeadingElement>(null);
  const p = useProgression();

  const cles = useMemo(() => [...new Set(essai.questions.map((q) => q.cle))], [essai.questions]);
  const { details, erreur, reessayer } = useDetails(cles);
  const total = essai.questions.length;
  const termine = position >= total;
  const ref = essai.questions[position] as QuestionRef | undefined;
  const detail = ref ? details[ref.cle] : undefined;
  const question: QuestionDetail | undefined = ref ? detail?.quiz.find((q) => q.id === ref.id) : undefined;
  const courante = reponses.at(-1)?.position === position ? reponses.at(-1) : undefined;
  const ordre = ref ? essai.ordres[ref.id] : undefined;
  const idCours = params.get('cours');

  const trouverQuestion = (r: QuestionRef) => details[r.cle]?.quiz.find((q) => q.id === r.id);

  // Question disparue du contenu depuis le build précédent (rare) : on passe à la suivante.
  useEffect(() => {
    if (ref && detail && !question) setPosition((i) => i + 1);
  }, [ref, detail, question]);

  // Fin d'une tentative : le score est enregistré une seule fois (pas pour « Refaire les erreurs »).
  useEffect(() => {
    if (!termine || essai.boucle || reponses.length === 0 || enregistree.current === essai.numero) return;
    enregistree.current = essai.numero;
    const justes = reponses.filter((r) => r.juste).length;
    modifierProgression((x) => enregistrerScore(x, demande.cleScore, justes, reponses.length, jourDe()));
  }, [termine, essai, reponses, demande.cleScore]);

  useEffect(() => {
    if (termine) titreFin.current?.focus({ preventScroll: true });
  }, [termine, essai.numero]);

  const choisir = useCallback(
    (affichee: number) => {
      if (!ref || !question || !ordre || courante) return;
      const choisie = ordre[affichee];
      setReponses((x) => [...x, { position, ref, choisie, juste: choisie === question.bonneReponse }]);
      if (!essai.boucle) modifierProgression((x) => compterQuestion(x, jourDe()));
      requestAnimationFrame(() => blocRetour.current?.focus({ preventScroll: false }));
    },
    [ref, question, ordre, courante, position, essai.boucle],
  );

  const suivante = useCallback(() => {
    if (!courante) return;
    setPosition((i) => i + 1);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => titreQuestion.current?.focus({ preventScroll: true }));
  }, [courante]);

  const recommencer = () => {
    setEssai(tentative(essai.numero + 1, choisirQuestions(pool, demande.nombre), false));
    setReponses([]);
    setPosition(0);
  };
  const refaireErreurs = () => {
    setEssai(tentative(essai.numero + 1, reponses.filter((r) => !r.juste).map((r) => r.ref), true));
    setReponses([]);
    setPosition(0);
  };

  // Raccourcis : 1 à 4 ou A à D pour répondre, Entrée pour la suite (cahier des charges, section 10).
  const actions = useRef({ choisir, suivante, coursOuvert: idCours !== null });
  actions.current = { choisir, suivante, coursOuvert: idCours !== null };
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const a = actions.current;
      if (a.coursOuvert || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const cible = e.target as HTMLElement | null;
      if (cible?.closest('input, textarea, select')) return;
      const touche = e.key.toLowerCase();
      const i = ['1', '2', '3', '4'].indexOf(touche) >= 0 ? Number(touche) - 1 : ['a', 'b', 'c', 'd'].indexOf(touche);
      if (i >= 0) {
        e.preventDefault();
        a.choisir(i);
      } else if (e.key === 'Enter' && !cible?.closest('button:not(:disabled), a')) {
        // Sur un bouton actif, Entrée l'active déjà ; sur la réponse choisie (désactivée), on passe à la suite.
        e.preventDefault();
        a.suivante();
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, []);

  const m = trouverMatiere(ref?.matiere ?? essai.questions[0]?.matiere);
  const c = trouverChapitre(ref?.cle);
  // Panneau du cours : la question courante ou une question ratée de l'écran de fin.
  const refCours = idCours ? essai.questions.find((q) => q.id === idCours) : undefined;
  const panneau = refCours && (
    <PanneauCours
      detail={details[refCours.cle]}
      chapitre={trouverChapitre(refCours.cle)}
      ancre={trouverQuestion(refCours)?.section ?? ''}
      quitte="le quiz"
      onFermer={() => fermer('cours')}
    />
  );

  if (pool.length === 0) {
    return (
      <div className="session">
        <div className="session-scene">
          <EtatVide
            principal
            titre="Aucune question ici"
            action={
              <button type="button" className="bouton bouton-principal" onClick={retour}>
                Retour
              </button>
            }
          >
            <p>Cette sélection n’a pas encore de quiz : les questions arrivent avec les cours.</p>
          </EtatVide>
        </div>
      </div>
    );
  }

  const barre = (
    <BarreSession
      faits={termine ? total : position + (courante ? 1 : 0)}
      numero={position + 1}
      total={total}
      libelleQuitter="Quitter le quiz"
      libelleProgression="Questions faites"
      onQuitter={retour}
    />
  );

  if (termine) {
    const justes = reponses.filter((r) => r.juste).length;
    const erreurs = reponses.filter((r) => !r.juste);
    const scores = p.quiz[demande.cleScore];
    const meilleur = meilleurScore(scores);
    return (
      <div className="session quiz avec-matiere" style={styleMatiere(m)}>
        {barre}
        <div className="session-fin quiz-fin">
          <h1 ref={titreFin} className="session-fin-titre" tabIndex={-1}>
            {essai.boucle ? 'Erreurs refaites' : 'Quiz terminé'}
          </h1>
          <p className="quiz-score">
            <span className="quiz-score-valeur">
              {justes} <span className="quiz-score-total">/ {reponses.length}</span>
            </span>
            <span className="quiz-score-pourcentage">{pourcentage({ score: justes, total: reponses.length })} %</span>
          </p>
          {essai.boucle ? (
            <p className="petit discret">Ce score n’est pas enregistré : ces questions ont déjà été comptées.</p>
          ) : (
            meilleur &&
            (scores?.length ?? 0) > 1 && (
              <p className="petit discret">
                Meilleur score : {meilleur.score} / {meilleur.total} ({pourcentage(meilleur)} %)
              </p>
            )
          )}
          <div className="session-fin-actions">
            {erreurs.length > 0 && (
              <button type="button" className="bouton bouton-principal bouton-large" onClick={refaireErreurs}>
                Refaire les erreurs
              </button>
            )}
            <button
              type="button"
              className={`bouton ${erreurs.length > 0 ? 'bouton-secondaire' : 'bouton-principal'} bouton-large`}
              onClick={recommencer}
            >
              Recommencer
            </button>
            <button type="button" className="bouton bouton-secondaire bouton-large" onClick={retour}>
              {demande.libelleRetour}
            </button>
          </div>
          {erreurs.length > 0 && (
            <section className="quiz-erreurs" aria-labelledby="titre-erreurs">
              <h2 id="titre-erreurs" className="intertitre">
                {erreurs.length === 1 ? 'La question ratée' : `Les ${erreurs.length} questions ratées`}
              </h2>
              <ol className="liste-erreurs">
                {erreurs.map((r) => {
                  const q = trouverQuestion(r.ref);
                  if (!q) return null;
                  return (
                    <li key={r.ref.id} className="erreur-quiz">
                      <div className="erreur-question contenu-html" dangerouslySetInnerHTML={{ __html: q.question }} />
                      <p className="erreur-ligne">
                        <span className="etiquette etiquette-faux">
                          <X size={14} aria-hidden="true" />
                          Ta réponse
                        </span>
                        <span className="contenu-html" dangerouslySetInnerHTML={{ __html: q.choix[r.choisie] }} />
                      </p>
                      <p className="erreur-ligne">
                        <span className="etiquette etiquette-juste">
                          <Check size={14} aria-hidden="true" />
                          Bonne réponse
                        </span>
                        <span className="contenu-html" dangerouslySetInnerHTML={{ __html: q.choix[q.bonneReponse] }} />
                      </p>
                      <div className="erreur-explication contenu-html" dangerouslySetInnerHTML={{ __html: q.explication }} />
                      {details[r.ref.cle]?.cours && (
                        <button type="button" className="bouton-lien" onClick={() => ouvrir('cours', r.ref.id)}>
                          <BookOpen size={18} aria-hidden="true" />
                          Voir dans le cours
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
        {panneau}
      </div>
    );
  }

  if (!question || !ordre) {
    return (
      <div className="session quiz avec-matiere" style={styleMatiere(m)}>
        {barre}
        <div className="session-scene">
          {erreur ? (
            <EtatVide
              principal
              Icone={CloudOff}
              titre="Questions introuvables"
              action={
                <button type="button" className="bouton bouton-principal" onClick={reessayer}>
                  Réessayer
                </button>
              }
            >
              <p>Les questions n’ont pas pu être chargées. Vérifie ta connexion internet, puis réessaie.</p>
            </EtatVide>
          ) : (
            <Chargement texte="Chargement des questions…" />
          )}
        </div>
      </div>
    );
  }

  const bonneAffichee = ordre.indexOf(question.bonneReponse);
  return (
    <div className="session quiz avec-matiere" style={styleMatiere(m)}>
      {barre}
      <div className="quiz-scene">
        <div className="quiz-carte">
          <div className="carte-bandeau">
            <span className="carte-type">Question</span>
            <span className="carte-chapitre">{c ? `${m?.nom ?? ''} · ${c.titre}` : m?.nom}</span>
          </div>
          <h1 ref={titreQuestion} className="quiz-question" tabIndex={-1}>
            <span className="visuellement-cache">
              Question {position + 1} sur {total} :{' '}
            </span>
            <span className="contenu-html" dangerouslySetInnerHTML={{ __html: question.question }} />
          </h1>
        </div>
        <ul className="choix-liste" aria-label="Réponses proposées">
          {ordre.map((origine, i) => {
            const etat = !courante
              ? ''
              : origine === question.bonneReponse
                ? ' choix-juste'
                : origine === courante.choisie
                  ? ' choix-faux'
                  : ' choix-autre';
            return (
              <li key={origine}>
                <button type="button" className={`choix-quiz${etat}`} disabled={!!courante} onClick={() => choisir(i)}>
                  <span className="choix-lettre" aria-hidden="true">
                    {LETTRES[i]}
                  </span>
                  <span className="visuellement-cache">Réponse {LETTRES[i]} : </span>
                  <span className="choix-texte contenu-html" dangerouslySetInnerHTML={{ __html: question.choix[origine] }} />
                  {courante && origine === question.bonneReponse && (
                    <>
                      <Check size={22} aria-hidden="true" className="choix-icone" />
                      <span className="visuellement-cache"> (bonne réponse)</span>
                    </>
                  )}
                  {courante && origine === courante.choisie && !courante.juste && (
                    <>
                      <X size={22} aria-hidden="true" className="choix-icone" />
                      <span className="visuellement-cache"> (ta réponse)</span>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {courante && (
          <section
            ref={blocRetour}
            className={`quiz-retour ${courante.juste ? 'quiz-retour-juste' : 'quiz-retour-faux'}`}
            tabIndex={-1}
            aria-labelledby="titre-retour"
          >
            <h2 id="titre-retour" className="quiz-retour-titre">
              {courante.juste ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
              {courante.juste ? 'Bonne réponse' : `Mauvaise réponse : c’était la ${LETTRES[bonneAffichee]}`}
            </h2>
            <div className="contenu-html" dangerouslySetInnerHTML={{ __html: question.explication }} />
            {detail?.cours && (
              <button type="button" className="bouton-lien quiz-lien-cours" onClick={() => ouvrir('cours', question.id)}>
                <BookOpen size={18} aria-hidden="true" />
                Voir dans le cours
              </button>
            )}
          </section>
        )}
      </div>
      <div className="session-pied quiz-pied">
        {courante ? (
          <button type="button" className="bouton bouton-principal bouton-large" onClick={suivante}>
            {position + 1 >= total ? 'Voir le résultat' : 'Suivante'}
          </button>
        ) : (
          <p className="quiz-consigne petit discret">
            <span>
              Choisis une réponse<span className="quiz-touches"> (touches 1 à 4, ou A à D)</span>.
            </span>
          </p>
        )}
      </div>
      {panneau}
    </div>
  );
}
