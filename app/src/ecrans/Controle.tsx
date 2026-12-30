// Mini-contrôle (docs/decisions.md, 2026-12-30) : noté sur 20, sans correction pendant l'épreuve.
// Départ (composition, durée indicative, dernière note), passage (QCM et questions rédigées, dans
// l'ordre qu'on veut, copie gardée même si on quitte l'écran), autocorrection (QCM corrigés,
// attendus à cocher), puis la note et les parties du cours à revoir.
//
// Adresse : /controle?chapitre=<clé>, ?chapitres=<clé>,<clé>… ou ?matiere=<id> (les chapitres du
// niveau choisi, à cocher sur l'écran de départ). Fenêtres ouvertes par un paramètre (le geste
// retour les ferme) : cours=<id de question> (panneau du cours) et fenetre=copie|rendre|noter|abandon.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  CloudOff,
  Info,
  ListOrdered,
  Timer,
  X,
} from 'lucide-react';
import { chapitresDe, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { useAnnonce } from '../composants/Annonce';
import { Chargement, EtatVide, Interrupteur } from '../composants/Elements';
import { Feuille } from '../composants/Feuille';
import { PanneauCours } from '../composants/PanneauCours';
import { libelleSelection, texteNote } from '../composants/MiniControle';
import {
  cleDeSelection,
  compterQuestions,
  composerControle,
  corriger,
  derniereNoteSelection,
  dureeIndicative,
  ecrireCopie,
  effacerCopie,
  enregistrerNote,
  estRepondue,
  formaterNote,
  lireCopie,
  noteSur20,
  partiesARevoir,
  totalPoints,
  type Bareme,
  type CopieControle,
  type ElementControle,
} from '../etat/controle';
import { formaterChrono, direChrono } from '../etat/bac';
import { formaterDate, jourDe, jourVersIso } from '../etat/jour';
import { lireProgression, modifierProgression, useProgression, type FiltreNiveau } from '../etat/progression';
import { ordreDesChoix } from '../etat/quiz';
import { formaterDuree } from '../etat/session';
import { useDetails } from '../outils/details';
import { styleMatiere } from '../outils/matiere';
import { retourDemande, useParametresFenetre, useRetour } from '../outils/navigation';
import { pluriel } from '../partage/texte';
import {
  NOMS_TYPES_CONTROLE,
  type ChapitreDetail,
  type ChapitreIndex,
  type MatiereIndex,
  type QuestionControleDetail,
  type QuestionDetail,
} from '../partage/types';

const LETTRES = ['A', 'B', 'C', 'D'];

interface DemandeControle {
  /** Chapitres proposés (ceux qui ont un quiz ou des questions rédigées). */
  chapitres: ChapitreIndex[];
  /** Matière entière : sa note est rangée sous « matiere:<id> » quand tous ses chapitres sont cochés. */
  matiere?: MatiereIndex;
  /** L'écran de départ laisse cocher les chapitres. */
  choix: boolean;
  parent: string;
  libelleRetour: string;
}

const aDuControle = (c: ChapitreIndex) => c.questions.length + c.controle.length > 0;

function lireDemande(params: URLSearchParams, niveau: FiltreNiveau): DemandeControle {
  const cle = params.get('chapitre');
  if (cle) {
    const c = trouverChapitre(cle);
    return {
      chapitres: c && aDuControle(c) ? [c] : [],
      choix: false,
      parent: c ? urlChapitre(c, 'quiz') : '/reviser',
      libelleRetour: 'Retour au chapitre',
    };
  }
  const liste = params.get('chapitres');
  if (liste) {
    const chapitres = liste.split(',').flatMap((k) => trouverChapitre(k) ?? []).filter(aDuControle);
    return { chapitres, choix: chapitres.length > 1, parent: retourDemande(params) ?? '/reviser', libelleRetour: 'Retour' };
  }
  const id = params.get('matiere');
  const m = trouverMatiere(id ?? undefined);
  if (m) {
    return {
      chapitres: chapitresDe(m.id, niveau).filter(aDuControle),
      matiere: m,
      choix: true,
      parent: retourDemande(params) ?? `/m/${m.id}`,
      libelleRetour: 'Retour à la matière',
    };
  }
  return { chapitres: [], choix: false, parent: '/reviser', libelleRetour: 'Retour' };
}

/** Temps passé sur le sujet : compté seulement quand `actif` et que l'appli est visible. */
function useTempsVisible(actif: boolean) {
  const depuis = useRef<number | null>(null);
  const enMarche = useRef(actif);
  enMarche.current = actif;
  useEffect(() => {
    depuis.current = actif && document.visibilityState !== 'hidden' ? Date.now() : null;
    return () => {
      depuis.current = null;
    };
  }, [actif]);
  // Fonctions stables : les écouteurs posés une fois pour toutes les gardent.
  return useMemo(
    () => ({
      /** Temps écoulé depuis le dernier appel (puis remise à zéro). */
      prendre() {
        if (depuis.current === null) return 0;
        const t = Date.now();
        const d = Math.max(0, t - depuis.current);
        depuis.current = t;
        return d;
      },
      enCours: () => (depuis.current === null ? 0 : Math.max(0, Date.now() - depuis.current)),
      /** L'appli redevient visible : le temps recommence à compter. */
      reprendre() {
        if (enMarche.current && depuis.current === null) depuis.current = Date.now();
      },
      /** L'appli est cachée : le temps s'arrête (ce qui a été compté est rendu par `prendre`). */
      arreter() {
        depuis.current = null;
      },
    }),
    [],
  );
}

/** Route /controle : un nouveau contrôle quand la sélection change, pas à l'ouverture d'une fenêtre. */
export function EcranControle() {
  const [params] = useSearchParams();
  const adresse = new URLSearchParams(params);
  adresse.delete('cours');
  adresse.delete('fenetre');
  return <Controle key={adresse.toString()} adresse={adresse.toString()} />;
}

function Controle({ adresse }: { adresse: string }) {
  const { params, ouvrir, fermer } = useParametresFenetre();
  const location = useLocation();
  const annoncer = useAnnonce();
  const p = useProgression();
  const [demande] = useState(() => lireDemande(params, lireProgression().reglages.niveau));
  const retour = useRetour(demande.parent);

  // Copie déjà commencée : reprise sans détour sur la même entrée de l'historique (rechargement,
  // retour), sinon proposée sur l'écran de départ. Une note déjà vue n'est pas reprise.
  const [enAttente, setEnAttente] = useState<CopieControle | null>(() => {
    const c = lireCopie();
    if (c?.phase === 'resultat' && c.entree !== location.key) {
      effacerCopie();
      return null;
    }
    return c;
  });
  const [copie, setCopie] = useState<CopieControle | null>(() =>
    enAttente && enAttente.adresse === adresse && enAttente.entree === location.key ? enAttente : null,
  );
  const temps = useTempsVisible(copie?.phase === 'passage');

  useEffect(() => {
    if (copie) ecrireCopie(copie);
  }, [copie]);

  // Le temps passé est gardé quand l'appli passe en arrière-plan ou que l'écran se ferme.
  const derniere = useRef(copie);
  derniere.current = copie;
  useEffect(() => {
    const sauver = () => {
      const c = derniere.current;
      if (!c || c.phase !== 'passage') return;
      const d = temps.prendre();
      if (d > 0) ecrireCopie({ ...c, ecoule: c.ecoule + d });
      return d;
    };
    const surVisibilite = () => {
      if (document.visibilityState === 'hidden') {
        const d = sauver();
        temps.arreter();
        if (d) setCopie((c) => (c ? { ...c, ecoule: c.ecoule + d } : c));
      } else {
        temps.reprendre();
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    window.addEventListener('pagehide', sauver);
    return () => {
      document.removeEventListener('visibilitychange', surVisibilite);
      window.removeEventListener('pagehide', sauver);
      sauver();
    };
  }, [temps]);

  /** Change la copie ; pendant le contrôle, ajoute le temps passé depuis le dernier changement. */
  const maj = useCallback(
    (f: (c: CopieControle) => CopieControle) => {
      const d = temps.prendre();
      setCopie((c) => (c ? f({ ...c, ecoule: c.ecoule + d }) : c));
    },
    [temps],
  );

  // --- Chapitres et questions ---
  const cles = useMemo(() => [...new Set(copie?.elements.map((e) => e.cle) ?? [])], [copie?.elements]);
  const { details, erreur, reessayer } = useDetails(cles);
  const charges = cles.length > 0 && cles.every((k) => details[k]);

  const question = useCallback(
    (e: ElementControle): QuestionDetail | QuestionControleDetail | undefined => {
      const d = details[e.cle];
      return e.nature === 'qcm' ? d?.quiz.find((q) => q.id === e.id) : d?.controle.find((q) => q.id === e.id);
    },
    [details],
  );
  const bareme = useCallback(
    (e: ElementControle): Bareme | undefined => {
      const d = details[e.cle];
      if (!d) return undefined;
      if (e.nature === 'qcm') {
        const q = d.quiz.find((x) => x.id === e.id);
        return q && { nature: 'qcm', bonneReponse: q.bonneReponse, section: q.section };
      }
      const q = d.controle.find((x) => x.id === e.id);
      return q && { nature: 'redigee', attendus: q.attendus.length, section: q.section };
    },
    [details],
  );

  // Question disparue du contenu depuis le début de la copie (nouvelle version) : on la retire.
  useEffect(() => {
    if (!copie || !charges) return;
    const gardes = copie.elements.filter((e) => bareme(e));
    if (gardes.length === copie.elements.length) return;
    if (gardes.length === 0) {
      effacerCopie();
      setCopie(null);
      return;
    }
    setCopie((c) => (c ? { ...c, elements: gardes, position: Math.min(c.position, gardes.length - 1) } : c));
  }, [copie, charges, bareme]);

  // --- Écran de départ : sélection et composition ---
  const [selection, setSelection] = useState<Set<string>>(() => new Set(demande.chapitres.map((c) => c.cle)));
  const [tirage, setTirage] = useState(0);
  const [chrono, setChrono] = useState(false);
  const choisis = useMemo(() => demande.chapitres.filter((c) => selection.has(c.cle)), [demande, selection]);
  // `tirage` change avec « Refaire un mini-contrôle » : de nouvelles questions sont tirées.
  const composition = useMemo(() => (tirage >= 0 ? composerControle(choisis) : []), [choisis, tirage]);
  const cleNote = cleDeSelection(
    choisis.map((c) => c.cle),
    demande.matiere && { id: demande.matiere.id, chapitres: demande.chapitres.map((c) => c.cle) },
  );
  const titre = libelleSelection(cleNote, choisis.map((c) => c.cle));

  const titreEcran = useRef<HTMLHeadingElement>(null);
  const phase = copie?.phase ?? 'depart';
  const position = copie?.position ?? 0;
  useEffect(() => {
    window.scrollTo({ top: 0 });
    titreEcran.current?.focus({ preventScroll: true });
  }, [phase, position, tirage]);

  const commencer = () => {
    const ordres = Object.fromEntries(composition.filter((e) => e.nature === 'qcm').map((e) => [e.id, ordreDesChoix(4)]));
    setEnAttente(null);
    setCopie({
      version: 1,
      commenceeLe: Date.now(),
      cle: cleNote,
      adresse,
      titre,
      chapitres: choisis.map((c) => c.cle),
      elements: composition,
      ordres,
      reponses: {},
      coches: {},
      vues: [],
      phase: 'passage',
      position: 0,
      chrono,
      ecoule: 0,
      entree: location.key,
      precedente: null,
    });
  };

  const quitter = () => {
    if (copie && copie.phase !== 'resultat') {
      const d = temps.prendre();
      ecrireCopie({ ...copie, ecoule: copie.ecoule + d });
      annoncer(
        copie.phase === 'passage'
          ? 'Ta copie est gardée : tu la retrouveras en revenant sur ce mini-contrôle.'
          : 'Ta correction est gardée : tu la retrouveras en revenant sur ce mini-contrôle.',
      );
    } else if (copie) {
      effacerCopie();
    }
    retour();
  };

  const aller = (i: number) => maj((c) => ({ ...c, position: Math.max(0, Math.min(i, c.elements.length - 1)) }));

  const rendre = () => {
    if (!copie) return;
    const repondues = copie.elements.filter((e) => estRepondue(e, copie.reponses)).length;
    modifierProgression((x) => compterQuestions(x, jourDe(), repondues));
    maj((c) => ({ ...c, phase: 'correction', position: 0 }));
  };

  const noter = () => {
    if (!copie || !charges) return;
    const correction = corriger(copie.elements, copie, bareme);
    const avant = derniereNoteSelection(lireProgression().controles, copie.cle, copie.chapitres);
    modifierProgression((x) =>
      enregistrerNote(x, {
        jour: jourDe(),
        cle: copie.cle,
        chapitres: copie.chapitres,
        points: correction.points,
        total: correction.total,
        duree: Math.round(copie.ecoule / 1000),
      }),
    );
    setCopie((c) =>
      c ? { ...c, phase: 'resultat', precedente: avant ? noteSur20(avant.points, avant.total) : null } : c,
    );
  };

  const refaire = () => {
    effacerCopie();
    setCopie(null);
    setTirage((t) => t + 1);
  };

  const fenetre = params.get('fenetre');
  const idCours = params.get('cours');
  const m = trouverMatiere(copie ? copie.elements[0]?.cle.split('/')[0] : choisis[0]?.matiere ?? demande.chapitres[0]?.matiere);

  // --- Rendu ---
  if (!copie) {
    if (demande.chapitres.length === 0) {
      return (
        <div className="session controle">
          <TeteControle onQuitter={retour} libelleQuitter="Quitter le mini-contrôle" />
          <div className="session-scene">
            <EtatVide
              principal
              titre="Pas de mini-contrôle ici"
              action={
                <button type="button" className="bouton bouton-principal" onClick={retour}>
                  {demande.libelleRetour}
                </button>
              }
            >
              <p>Cette sélection n’a encore ni quiz ni questions rédigées : elles arrivent avec les cours.</p>
            </EtatVide>
          </div>
        </div>
      );
    }
    const memeSelection = enAttente?.adresse === adresse ? enAttente : null;
    return (
      <>
        <Depart
          refTitre={titreEcran}
          demande={demande}
          m={m}
          selection={selection}
          setSelection={setSelection}
          composition={composition}
          derniere={derniereNoteSelection(p.controles, cleNote, choisis.map((c) => c.cle))}
          titre={titre}
          chrono={chrono}
          setChrono={setChrono}
          enCours={memeSelection}
          autre={enAttente && !memeSelection ? enAttente : null}
          onCommencer={memeSelection ? () => ouvrir('fenetre', 'abandon') : commencer}
          onReprendre={() => memeSelection && setCopie({ ...memeSelection, entree: location.key })}
          onQuitter={retour}
        />
        {fenetre === 'abandon' && memeSelection && (
          <Feuille titre="Effacer ta copie en cours ?" onFermer={() => fermer('fenetre')}>
            <p>
              Tes réponses à ce mini-contrôle seront effacées, et un nouveau sujet sera tiré.
            </p>
            <div className="controle-feuille-actions">
              <button
                type="button"
                className="bouton bouton-principal bouton-large"
                onClick={() => {
                  fermer('fenetre');
                  commencer();
                }}
              >
                Effacer et commencer
              </button>
              <button type="button" className="bouton bouton-secondaire bouton-large" onClick={() => fermer('fenetre')}>
                Garder ma copie
              </button>
            </div>
          </Feuille>
        )}
      </>
    );
  }

  const total = copie.elements.length;
  const e = copie.elements[copie.position];

  if (!charges) {
    return (
      <div className="session controle avec-matiere" style={styleMatiere(m)}>
        <TeteControle onQuitter={quitter} libelleQuitter="Quitter le mini-contrôle" />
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
            <Chargement texte="Chargement du sujet…" />
          )}
        </div>
      </div>
    );
  }

  const correction = corriger(copie.elements, copie, bareme);
  const parId = new Map(correction.lignes.map((l) => [l.element.id, l]));
  const sansReponse = copie.elements.map((x, i) => (estRepondue(x, copie.reponses) ? -1 : i)).filter((i) => i >= 0);
  const nonCorrigees = copie.elements
    .map((x, i) => (x.nature === 'redigee' && estRepondue(x, copie.reponses) && !copie.vues.includes(x.id) ? i : -1))
    .filter((i) => i >= 0);

  // Panneau du cours : seulement pendant la correction et sur la note, jamais pendant le contrôle.
  const refCours = idCours && copie.phase !== 'passage' ? copie.elements.find((x) => x.id === idCours) : undefined;
  const panneau = refCours && (
    <PanneauCours
      detail={details[refCours.cle]}
      chapitre={trouverChapitre(refCours.cle)}
      ancre={bareme(refCours)?.section ?? ''}
      quitte="le mini-contrôle"
      onFermer={() => fermer('cours')}
    />
  );

  const plan = (fermerApres: boolean) => (
    <PlanCopie
      copie={copie}
      correction={copie.phase === 'correction' ? parId : null}
      libelle={(x) => enteteQuestion(x, question(x))}
      onAller={(i) => {
        aller(i);
        if (fermerApres) fermer('fenetre');
      }}
    />
  );

  const feuilleCopie = fenetre === 'copie' && copie.phase !== 'resultat' && (
    <Feuille titre={copie.phase === 'passage' ? 'Ta copie' : 'Ta correction'} onFermer={() => fermer('fenetre')}>
      {plan(true)}
      <div className="controle-feuille-actions">
        {copie.phase === 'passage' ? (
          <button
            type="button"
            className="bouton bouton-principal bouton-large"
            onClick={() => (sansReponse.length > 0 ? ouvrir('fenetre', 'rendre') : (fermer('fenetre'), rendre()))}
          >
            Rendre ma copie
          </button>
        ) : (
          <button
            type="button"
            className="bouton bouton-principal bouton-large"
            onClick={() => (nonCorrigees.length > 0 ? ouvrir('fenetre', 'noter') : (fermer('fenetre'), noter()))}
          >
            Voir ma note
          </button>
        )}
      </div>
    </Feuille>
  );

  /** « la question 3 », « les questions 2, 5 et 7 » ; avec « à » : « à la question 3 », « aux questions… ». */
  const numeros = (liste: number[], a = false) => {
    const n = liste.map((i) => String(i + 1));
    if (n.length === 1) return `${a ? 'à ' : ''}la question ${n[0]}`;
    return `${a ? 'aux' : 'les'} questions ${n.slice(0, -1).join(', ')} et ${n.at(-1)}`;
  };

  const feuilleRendre = fenetre === 'rendre' && copie.phase === 'passage' && (
    <Feuille titre="Rendre ta copie ?" onFermer={() => fermer('fenetre')}>
      <p>
        Tu n’as pas répondu {numeros(sansReponse, true)}. Une question sans réponse ne rapporte aucun point, et une fois la
        copie rendue, tu ne pourras plus changer tes réponses.
      </p>
      <div className="controle-feuille-actions">
        <button
          type="button"
          className="bouton bouton-principal bouton-large"
          onClick={() => {
            fermer('fenetre');
            rendre();
          }}
        >
          Rendre ma copie
        </button>
        <button
          type="button"
          className="bouton bouton-secondaire bouton-large"
          onClick={() => {
            fermer('fenetre');
            aller(sansReponse[0]);
          }}
        >
          Répondre {sansReponse.length > 1 ? 'aux questions restantes' : 'à cette question'}
        </button>
      </div>
    </Feuille>
  );

  const feuilleNoter = fenetre === 'noter' && copie.phase === 'correction' && (
    <Feuille titre="Voir ta note ?" onFermer={() => fermer('fenetre')}>
      <p>
        Tu n’as pas encore corrigé {numeros(nonCorrigees)}. Sans case cochée, {nonCorrigees.length > 1 ? 'elles ne rapportent' : 'elle ne rapporte'}{' '}
        aucun point.
      </p>
      <div className="controle-feuille-actions">
        <button
          type="button"
          className="bouton bouton-principal bouton-large"
          onClick={() => {
            fermer('fenetre');
            aller(nonCorrigees[0]);
          }}
        >
          Corriger {nonCorrigees.length > 1 ? 'ces questions' : 'cette question'}
        </button>
        <button
          type="button"
          className="bouton bouton-secondaire bouton-large"
          onClick={() => {
            fermer('fenetre');
            noter();
          }}
        >
          Voir ma note quand même
        </button>
      </div>
    </Feuille>
  );

  if (copie.phase === 'resultat') {
    return (
      <>
        <Resultat
          refTitre={titreEcran}
          m={m}
          copie={copie}
          correction={correction}
          details={details}
          libelle={(x) => enteteQuestion(x, question(x))}
          libelleRetour={demande.libelleRetour}
          onCours={(id) => ouvrir('cours', id)}
          onRefaire={refaire}
          onRetour={() => {
            effacerCopie();
            retour();
          }}
        />
        {panneau}
      </>
    );
  }

  const enPassage = copie.phase === 'passage';
  const repondues = total - sansReponse.length;
  const fenetreOuverte = fenetre !== null || refCours !== undefined;
  return (
    <div className="session controle avec-matiere" style={styleMatiere(m)}>
      <TeteControle
        onQuitter={quitter}
        libelleQuitter={enPassage ? 'Quitter le mini-contrôle (ta copie est gardée)' : 'Quitter la correction (elle est gardée)'}
        progression={{
          faits: enPassage ? repondues : copie.position + 1,
          numero: copie.position + 1,
          total,
          libelle: enPassage ? 'Questions répondues' : 'Questions corrigées',
        }}
        chrono={enPassage && copie.chrono ? <Chronometre ecoule={copie.ecoule} enCours={temps.enCours} /> : null}
        onPlan={() => ouvrir('fenetre', 'copie')}
      />
      <div className="controle-corps">
        <div className="controle-scene">
          {e &&
            (enPassage ? (
              <QuestionPassage
                key={e.id}
                refTitre={titreEcran}
                element={e}
                numero={copie.position + 1}
                total={total}
                detail={question(e)}
                chapitre={copie.chapitres.length > 1 ? trouverChapitre(e.cle) : undefined}
                ordre={copie.ordres[e.id]}
                reponse={copie.reponses[e.id]}
                actif={!fenetreOuverte}
                onRepondre={(r) =>
                  maj((c) => {
                    const reponses = { ...c.reponses };
                    if (r === null) delete reponses[e.id];
                    else reponses[e.id] = r;
                    return { ...c, reponses };
                  })
                }
              />
            ) : (
              <QuestionCorrection
                key={e.id}
                refTitre={titreEcran}
                element={e}
                numero={copie.position + 1}
                total={total}
                detail={question(e)}
                chapitre={copie.chapitres.length > 1 ? trouverChapitre(e.cle) : undefined}
                ordre={copie.ordres[e.id]}
                reponse={copie.reponses[e.id]}
                coches={copie.coches[e.id] ?? []}
                ligne={parId.get(e.id)}
                actif={!fenetreOuverte}
                aCours={details[e.cle]?.cours !== null}
                onVue={() => maj((c) => (c.vues.includes(e.id) ? c : { ...c, vues: [...c.vues, e.id] }))}
                onCocher={(coches) => maj((c) => ({ ...c, coches: { ...c.coches, [e.id]: coches } }))}
                onCours={() => ouvrir('cours', e.id)}
              />
            ))}
        </div>
        <aside className="controle-cote" aria-label={enPassage ? 'Ta copie' : 'Ta correction'}>
          <h2 className="controle-cote-titre">{enPassage ? 'Ta copie' : 'Ta correction'}</h2>
          <div className="controle-cote-liste">{plan(false)}</div>
          <button
            type="button"
            className="bouton bouton-secondaire bouton-petit controle-cote-fin"
            onClick={
              enPassage
                ? () => (sansReponse.length > 0 ? ouvrir('fenetre', 'rendre') : rendre())
                : () => (nonCorrigees.length > 0 ? ouvrir('fenetre', 'noter') : noter())
            }
          >
            {enPassage ? 'Rendre ma copie' : 'Voir ma note'}
          </button>
        </aside>
      </div>
      <PiedControle
        actif={!fenetreOuverte}
        premier={copie.position === 0}
        dernier={copie.position >= total - 1}
        libelleFin={enPassage ? 'Rendre ma copie' : 'Voir ma note'}
        indication={
          enPassage
            ? e?.nature === 'qcm'
              ? 'Choisis une réponse (touches 1 à 4, ou A à D) ; tu pourras la changer jusqu’à rendre ta copie.'
              : 'Écris ta réponse ; elle est gardée sur cet appareil jusqu’à ce que tu rendes ta copie.'
            : e?.nature === 'redigee' && !parId.get(e.id)?.blanc
              ? 'Compare avec le corrigé et coche ce que ta réponse contient (touches 1 à 5).'
              : null
        }
        onPrecedente={() => aller(copie.position - 1)}
        onSuivante={() => aller(copie.position + 1)}
        onFin={
          enPassage
            ? () => (sansReponse.length > 0 ? ouvrir('fenetre', 'rendre') : rendre())
            : () => (nonCorrigees.length > 0 ? ouvrir('fenetre', 'noter') : noter())
        }
      />
      {feuilleCopie}
      {feuilleRendre}
      {feuilleNoter}
      {panneau}
    </div>
  );
}

// --- Éléments de l'écran ---

function TeteControle({
  onQuitter,
  libelleQuitter,
  progression,
  chrono,
  onPlan,
  titre,
}: {
  onQuitter: () => void;
  libelleQuitter: string;
  progression?: { faits: number; numero: number; total: number; libelle: string };
  chrono?: ReactNode;
  onPlan?: () => void;
  titre?: string;
}) {
  return (
    <div className="session-tete controle-tete">
      <button type="button" className="bouton-icone" onClick={onQuitter} aria-label={libelleQuitter}>
        <X size={24} aria-hidden="true" />
      </button>
      {progression ? (
        <>
          <div
            className="session-barre"
            role="progressbar"
            aria-label={progression.libelle}
            aria-valuemin={0}
            aria-valuemax={progression.total}
            aria-valuenow={Math.min(progression.faits, progression.total)}
          >
            <span
              className="session-barre-valeur"
              style={{ width: `${progression.total ? (Math.min(progression.faits, progression.total) / progression.total) * 100 : 0}%` }}
            />
          </div>
          <span className="session-compteur controle-compteur" aria-hidden="true">
            {Math.min(progression.numero, progression.total)} / {progression.total}
          </span>
        </>
      ) : (
        titre && <span className="controle-tete-titre">{titre}</span>
      )}
      {chrono}
      {onPlan && (
        <button type="button" className="bouton-icone controle-bouton-plan" onClick={onPlan} aria-label="Voir toute la copie">
          <ListOrdered size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Chronomètre facultatif : il compte le temps passé, sans limite ni compte à rebours. */
function Chronometre({ ecoule, enCours }: { ecoule: number; enCours: () => number }) {
  const [, setTic] = useState(0);
  useEffect(() => {
    const minuterie = window.setInterval(() => setTic((t) => t + 1), 1000);
    return () => window.clearInterval(minuterie);
  }, []);
  const ms = ecoule + enCours();
  return (
    <span className="controle-chrono" role="timer" aria-label={`Temps passé : ${direChrono(ms)}`}>
      <Timer size={16} aria-hidden="true" />
      {formaterChrono(ms)}
    </span>
  );
}

function Depart({
  refTitre,
  demande,
  m,
  selection,
  setSelection,
  composition,
  derniere,
  titre,
  chrono,
  setChrono,
  enCours,
  autre,
  onCommencer,
  onReprendre,
  onQuitter,
}: {
  refTitre: React.RefObject<HTMLHeadingElement | null>;
  demande: DemandeControle;
  m: MatiereIndex | undefined;
  selection: Set<string>;
  setSelection: (s: Set<string>) => void;
  composition: ElementControle[];
  derniere: ReturnType<typeof derniereNoteSelection>;
  titre: string;
  chrono: boolean;
  setChrono: (v: boolean) => void;
  enCours: CopieControle | null;
  autre: CopieControle | null;
  onCommencer: () => void;
  onReprendre: () => void;
  onQuitter: () => void;
}) {
  const points = totalPoints(composition);
  const qcm = composition.filter((e) => e.nature === 'qcm');
  const redigees = composition.filter((e) => e.nature === 'redigee');
  const pointsRediges = totalPoints(redigees);
  const idAideChrono = 'aide-chrono';
  const cocher = (cle: string, oui: boolean) => {
    const s = new Set(selection);
    if (oui) s.add(cle);
    else s.delete(cle);
    setSelection(s);
  };
  const composer = [
    qcm.length > 0 ? `${pluriel(qcm.length, 'QCM', 'QCM')} (${pluriel(qcm.length, 'point')})` : null,
    redigees.length > 0
      ? `${pluriel(redigees.length, 'question rédigée', 'questions rédigées')} (${pluriel(pointsRediges, 'point')})`
      : null,
  ].filter(Boolean);
  const sansRedigees = composition.length > 0 && redigees.length === 0;
  const repondues = enCours ? enCours.elements.filter((e) => estRepondue(e, enCours.reponses)).length : 0;

  return (
    <div className="session controle avec-matiere" style={styleMatiere(m)}>
      <TeteControle onQuitter={onQuitter} libelleQuitter="Quitter le mini-contrôle" />
      <div className="controle-depart">
        <hgroup className="controle-depart-tete">
          <h1 ref={refTitre} tabIndex={-1}>
            Mini-contrôle
          </h1>
          <p className="controle-sujet">{titre}</p>
        </hgroup>

        {enCours && (
          <section className="bloc controle-reprise" aria-labelledby="titre-reprise">
            <h2 id="titre-reprise" className="controle-bloc-titre">
              {enCours.phase === 'passage' ? 'Ta copie est en cours' : 'Ta correction est en cours'}
            </h2>
            <p>
              Commencée le {formaterDate(jourVersIso(jourDe(new Date(enCours.commenceeLe))), true)} :{' '}
              {enCours.phase === 'passage'
                ? `${pluriel(repondues, 'réponse')} sur ${enCours.elements.length}.`
                : 'il reste à finir de te corriger.'}
            </p>
            <button type="button" className="bouton bouton-principal bouton-large" onClick={onReprendre}>
              {enCours.phase === 'passage' ? 'Reprendre ma copie' : 'Reprendre ma correction'}
            </button>
          </section>
        )}

        <dl className="chiffres controle-chiffres">
          <div>
            <dt>Questions</dt>
            <dd>{composition.length}</dd>
          </div>
          <div>
            <dt>Noté sur</dt>
            <dd>20</dd>
          </div>
          <div>
            <dt>Durée indicative</dt>
            <dd>{composition.length ? `${dureeIndicative(composition)} min` : '—'}</dd>
          </div>
        </dl>
        {composition.length > 0 ? (
          <p className="controle-composition">
            {composer.join(' et ')}
            {points !== 20 ? `, ${pluriel(points, 'point')} en tout : ta note sera ramenée sur 20.` : '.'}
            {sansRedigees && (
              <>
                {' '}
                <span className="discret">
                  {demande.chapitres.length === 1 ? 'Ce chapitre n’a' : 'Ces chapitres n’ont'} pas encore de questions
                  rédigées : le contrôle ne compte que des QCM.
                </span>
              </>
            )}
          </p>
        ) : (
          <p className="controle-composition discret">Coche au moins un chapitre.</p>
        )}

        {demande.choix && (
          <fieldset className="controle-chapitres">
            <legend className="controle-bloc-titre">Chapitres du contrôle</legend>
            {demande.chapitres.map((c) => (
              <label key={c.cle} className="controle-chapitre">
                <input type="checkbox" checked={selection.has(c.cle)} onChange={(ev) => cocher(c.cle, ev.target.checked)} />
                <span className="controle-chapitre-textes">
                  <span>{c.titre}</span>
                  <span className="petit discret">
                    {[
                      c.questions.length ? pluriel(c.questions.length, 'QCM', 'QCM') : null,
                      c.controle.length ? pluriel(c.controle.length, 'question rédigée', 'questions rédigées') : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        <ul className="controle-regles">
          <li>
            <Info size={18} aria-hidden="true" />
            <span>Comme en classe : aucune correction pendant le contrôle. Tu te corriges à la fin, avec le corrigé.</span>
          </li>
          <li>
            <Info size={18} aria-hidden="true" />
            <span>Va et viens entre les questions comme tu veux. Tes réponses restent sur cet appareil jusqu’à ce que tu rendes ta copie.</span>
          </li>
          <li>
            <Info size={18} aria-hidden="true" />
            <span>Aucun temps imposé : la durée n’est qu’une indication.</span>
          </li>
        </ul>

        <div className="controle-option">
          <Interrupteur libelle="Afficher un chronomètre" actif={chrono} onChange={setChrono} aide={idAideChrono} />
          <p id={idAideChrono} className="petit discret">
            Il compte le temps passé, sans jamais arrêter le contrôle.
          </p>
        </div>

        <p className="controle-derniere petit discret">
          {derniere
            ? `Dernière note sur cette sélection : ${texteNote(derniere)}, le ${formaterDate(jourVersIso(derniere.jour), true)}.`
            : 'Pas encore de note sur cette sélection : la première s’affichera ici.'}
        </p>

        {autre && (
          <p className="controle-autre petit">
            Un autre mini-contrôle est en cours ({autre.titre}). En commencer un nouveau l’effacera.{' '}
            <Link to={`/controle?${autre.adresse}`}>Reprendre l’autre</Link>
          </p>
        )}
      </div>
      <div className="session-pied controle-pied">
        <button
          type="button"
          className={`bouton ${enCours ? 'bouton-secondaire' : 'bouton-principal'} bouton-large`}
          disabled={composition.length === 0}
          onClick={onCommencer}
        >
          {enCours ? 'Commencer un nouveau mini-contrôle' : 'Commencer'}
        </button>
      </div>
    </div>
  );
}

function enteteQuestion(element: ElementControle, detail: QuestionDetail | QuestionControleDetail | undefined): string {
  return element.nature === 'qcm' ? 'QCM' : detail && 'type' in detail ? NOMS_TYPES_CONTROLE[detail.type] : 'Question';
}

function Bandeau({
  element,
  detail,
  numero,
  droite,
}: {
  element: ElementControle;
  detail: QuestionDetail | QuestionControleDetail | undefined;
  numero: number;
  droite: ReactNode;
}) {
  return (
    <div className="controle-bandeau">
      <span className="controle-bandeau-type">
        {numero}. {enteteQuestion(element, detail)}
      </span>
      <span className="controle-bandeau-points">{droite}</span>
    </div>
  );
}

function Enonce({
  refTitre,
  html,
  numero,
  total,
  chapitre,
}: {
  refTitre: React.RefObject<HTMLHeadingElement | null>;
  html: string;
  numero: number;
  total: number;
  chapitre?: ChapitreIndex;
}) {
  return (
    <div className="controle-enonce">
      {chapitre && <p className="petit discret controle-enonce-chapitre">{chapitre.titre}</p>}
      <h1 ref={refTitre} className="controle-question" tabIndex={-1}>
        <span className="visuellement-cache">
          Question {numero} sur {total} :{' '}
        </span>
        <span className="contenu-html" dangerouslySetInnerHTML={{ __html: html }} />
      </h1>
    </div>
  );
}

/** Raccourcis clavier des questions (ordinateur), coupés quand une fenêtre est ouverte. */
function useTouches(actif: boolean, surTouche: (e: KeyboardEvent, cible: HTMLElement | null) => boolean) {
  const ref = useRef(surTouche);
  ref.current = surTouche;
  useEffect(() => {
    if (!actif) return;
    const ecouter = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const cible = e.target as HTMLElement | null;
      // Dans une zone de texte, les touches écrivent.
      if (cible?.closest('textarea, select, input:not([type="radio"]):not([type="checkbox"])')) return;
      if (ref.current(e, cible)) e.preventDefault();
    };
    window.addEventListener('keydown', ecouter);
    return () => window.removeEventListener('keydown', ecouter);
  }, [actif]);
}

function QuestionPassage({
  refTitre,
  element,
  numero,
  total,
  detail,
  chapitre,
  ordre,
  reponse,
  actif,
  onRepondre,
}: {
  refTitre: React.RefObject<HTMLHeadingElement | null>;
  element: ElementControle;
  numero: number;
  total: number;
  detail: QuestionDetail | QuestionControleDetail | undefined;
  chapitre?: ChapitreIndex;
  ordre: number[] | undefined;
  reponse: number | string | undefined;
  actif: boolean;
  onRepondre: (r: number | string | null) => void;
}) {
  const qcm = element.nature === 'qcm' && detail && 'choix' in detail ? detail : null;
  const redigee = element.nature === 'redigee' && detail && 'consigne' in detail ? detail : null;
  const affichage = ordre ?? [0, 1, 2, 3];
  useTouches(actif && qcm !== null, (e) => {
    const touche = e.key.toLowerCase();
    const i = ['1', '2', '3', '4'].includes(touche) ? Number(touche) - 1 : ['a', 'b', 'c', 'd'].indexOf(touche);
    if (i < 0 || i >= affichage.length) return false;
    onRepondre(affichage[i]);
    return true;
  });
  if (!detail) return <p className="discret">Cette question n’existe plus dans le cours.</p>;
  const idReponse = `reponse-${element.id}`;
  return (
    <>
      <article className="controle-carte">
        <Bandeau element={element} detail={detail} numero={numero} droite={pluriel(element.points, 'point')} />
        <Enonce refTitre={refTitre} html={qcm ? qcm.question : (redigee?.consigne ?? '')} numero={numero} total={total} chapitre={chapitre} />
      </article>
      {qcm && (
        <fieldset className="controle-choix-liste">
          <legend className="visuellement-cache">Réponses proposées</legend>
          {affichage.map((origine, i) => {
            const choisie = reponse === origine;
            return (
              <label key={origine} className={`controle-choix${choisie ? ' controle-choix-coche' : ''}`}>
                <input
                  type="radio"
                  name={`choix-${element.id}`}
                  className="controle-choix-input"
                  checked={choisie}
                  onChange={() => onRepondre(origine)}
                />
                <span className="controle-choix-lettre" aria-hidden="true">
                  {LETTRES[i]}
                </span>
                <span className="visuellement-cache">Réponse {LETTRES[i]} : </span>
                <span className="controle-choix-texte contenu-html" dangerouslySetInnerHTML={{ __html: qcm.choix[origine] }} />
                {choisie && <Check size={22} aria-hidden="true" className="controle-choix-icone" />}
              </label>
            );
          })}
        </fieldset>
      )}
      {qcm && typeof reponse === 'number' && (
        <button type="button" className="bouton-lien controle-effacer" onClick={() => onRepondre(null)}>
          Effacer ma réponse
        </button>
      )}
      {redigee && (
        <div className="controle-redaction">
          <label htmlFor={idReponse} className="controle-redaction-libelle">
            Ta réponse
          </label>
          <textarea
            id={idReponse}
            className="controle-zone"
            value={typeof reponse === 'string' ? reponse : ''}
            rows={7}
            onChange={(ev) => onRepondre(ev.target.value === '' ? null : ev.target.value)}
          />
        </div>
      )}
    </>
  );
}

function QuestionCorrection({
  refTitre,
  element,
  numero,
  total,
  detail,
  chapitre,
  ordre,
  reponse,
  coches,
  ligne,
  actif,
  aCours,
  onVue,
  onCocher,
  onCours,
}: {
  refTitre: React.RefObject<HTMLHeadingElement | null>;
  element: ElementControle;
  numero: number;
  total: number;
  detail: QuestionDetail | QuestionControleDetail | undefined;
  chapitre?: ChapitreIndex;
  ordre: number[] | undefined;
  reponse: number | string | undefined;
  coches: number[];
  ligne: ReturnType<typeof corriger>['lignes'][number] | undefined;
  actif: boolean;
  aCours: boolean;
  onVue: () => void;
  onCocher: (coches: number[]) => void;
  onCours: () => void;
}) {
  const qcm = element.nature === 'qcm' && detail && 'choix' in detail ? detail : null;
  const redigee = element.nature === 'redigee' && detail && 'consigne' in detail ? detail : null;
  const blanc = ligne?.blanc ?? true;
  const vue = useRef(onVue);
  vue.current = onVue;
  useEffect(() => {
    vue.current();
  }, []);
  const basculer = (i: number) => {
    const s = new Set(coches);
    if (s.has(i)) s.delete(i);
    else s.add(i);
    onCocher([...s].sort((a, b) => a - b));
  };
  useTouches(actif && redigee !== null && !blanc, (e) => {
    const i = ['1', '2', '3', '4', '5'].indexOf(e.key);
    if (i < 0 || !redigee || i >= redigee.attendus.length) return false;
    basculer(i);
    return true;
  });
  if (!detail || !ligne) return <p className="discret">Cette question n’existe plus dans le cours.</p>;
  const lienCours = aCours && (
    <button type="button" className="bouton-lien controle-lien-cours" onClick={onCours}>
      <BookOpen size={18} aria-hidden="true" />
      Voir dans le cours
    </button>
  );
  const score = (
    <>
      {ligne.obtenus} / {pluriel(ligne.possibles, 'point')}
    </>
  );
  return (
    <>
      <article className="controle-carte">
        <Bandeau element={element} detail={detail} numero={numero} droite={score} />
        <Enonce refTitre={refTitre} html={qcm ? qcm.question : (redigee?.consigne ?? '')} numero={numero} total={total} chapitre={chapitre} />
      </article>
      {qcm && (
        <>
          <ul className="controle-choix-liste" aria-label="Réponses proposées">
            {(ordre ?? [0, 1, 2, 3]).map((origine, i) => {
              const juste = origine === qcm.bonneReponse;
              const choisie = reponse === origine;
              const etat = juste ? ' controle-choix-juste' : choisie ? ' controle-choix-faux' : ' controle-choix-autre';
              return (
                <li key={origine} className={`controle-choix controle-choix-lu${etat}`}>
                  <span className="controle-choix-lettre" aria-hidden="true">
                    {LETTRES[i]}
                  </span>
                  <span className="visuellement-cache">Réponse {LETTRES[i]} : </span>
                  <span className="controle-choix-texte contenu-html" dangerouslySetInnerHTML={{ __html: qcm.choix[origine] }} />
                  {(juste || choisie) && (
                    <span className={`controle-etiquette ${juste ? 'controle-etiquette-juste' : 'controle-etiquette-faux'}`}>
                      {juste ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                      {juste && choisie ? 'Ta réponse, juste' : juste ? 'Bonne réponse' : 'Ta réponse'}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <section className={`controle-retour ${ligne.obtenus ? 'controle-retour-juste' : 'controle-retour-faux'}`}>
            <h2 className="controle-retour-titre">
              {ligne.obtenus ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
              {ligne.obtenus ? 'Bonne réponse' : blanc ? 'Pas de réponse' : 'Mauvaise réponse'}
            </h2>
            <div className="contenu-html" dangerouslySetInnerHTML={{ __html: qcm.explication }} />
            {lienCours}
          </section>
        </>
      )}
      {redigee && (
        <>
          <section className="controle-bloc" aria-labelledby={`ta-reponse-${element.id}`}>
            <h2 id={`ta-reponse-${element.id}`} className="controle-bloc-titre">
              Ta réponse
            </h2>
            {blanc ? (
              <p className="discret">Pas de réponse : cette question ne rapporte aucun point.</p>
            ) : (
              <p className="controle-ta-reponse">{reponse}</p>
            )}
          </section>
          <section className="controle-bloc controle-corrige" aria-labelledby={`corrige-${element.id}`}>
            <h2 id={`corrige-${element.id}`} className="controle-bloc-titre">
              Corrigé
            </h2>
            <div className="contenu-html" dangerouslySetInnerHTML={{ __html: redigee.corrige }} />
            {lienCours}
          </section>
          <fieldset className="controle-attendus" disabled={blanc}>
            <legend className="controle-bloc-titre">Ce que ta réponse contient</legend>
            <p className="petit discret">
              {blanc
                ? 'Sans réponse écrite, il n’y a rien à cocher.'
                : 'Coche chaque élément présent dans ta réponse, même dit avec d’autres mots : un point chacun.'}
            </p>
            {redigee.attendus.map((a, i) => (
              <label key={i} className="controle-attendu">
                <input type="checkbox" checked={coches.includes(i)} onChange={() => basculer(i)} />
                <span className="controle-attendu-texte contenu-html" dangerouslySetInnerHTML={{ __html: a }} />
                <span className="controle-attendu-point petit discret" aria-hidden="true">
                  1 pt
                </span>
              </label>
            ))}
            <p className="controle-attendus-total" aria-live="polite">
              {ligne.obtenus} / {pluriel(ligne.possibles, 'point')}
            </p>
          </fieldset>
        </>
      )}
    </>
  );
}

function PlanCopie({
  copie,
  correction,
  libelle,
  onAller,
}: {
  copie: CopieControle;
  correction: Map<string, ReturnType<typeof corriger>['lignes'][number]> | null;
  /** « QCM », « Question de cours », « Application »… */
  libelle: (e: ElementControle) => string;
  onAller: (i: number) => void;
}) {
  return (
    <ol className="controle-plan">
      {copie.elements.map((e, i) => {
        const repondue = estRepondue(e, copie.reponses);
        const l = correction?.get(e.id);
        return (
          <li key={e.id}>
            <button
              type="button"
              className={`controle-plan-question${i === copie.position ? ' controle-plan-courante' : ''}`}
              aria-current={i === copie.position ? 'step' : undefined}
              onClick={() => onAller(i)}
            >
              <span className="controle-plan-numero">{i + 1}</span>
              <span className="controle-plan-nature">
                {libelle(e)}
                <span className="petit discret">
                  <span className="visuellement-cache">, </span>
                  {l ? pluriel(l.possibles, 'point') : `${pluriel(e.points, 'point')} · ${repondue ? 'répondu' : 'sans réponse'}`}
                </span>
              </span>
              {l ? (
                <span className="controle-plan-etat">
                  <span className="visuellement-cache">obtenus : </span>
                  {l.obtenus} / {l.possibles}
                </span>
              ) : repondue ? (
                <CircleCheck size={20} aria-hidden="true" className="controle-plan-repondue" />
              ) : (
                <Circle size={20} aria-hidden="true" className="controle-plan-vide" />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function PiedControle({
  actif,
  premier,
  dernier,
  libelleFin,
  indication,
  onPrecedente,
  onSuivante,
  onFin,
}: {
  actif: boolean;
  premier: boolean;
  dernier: boolean;
  libelleFin: string;
  indication: string | null;
  onPrecedente: () => void;
  onSuivante: () => void;
  onFin: () => void;
}) {
  // Flèches gauche et droite pour changer de question, Entrée pour la suivante (ordinateur).
  useTouches(actif, (e, cible) => {
    if (e.key === 'ArrowLeft' && !cible?.closest('input')) {
      if (!premier) onPrecedente();
      return true;
    }
    if (e.key === 'ArrowRight' && !cible?.closest('input')) {
      if (!dernier) onSuivante();
      return true;
    }
    if (e.key === 'Enter' && !cible?.closest('button:not(:disabled), a')) {
      if (dernier) onFin();
      else onSuivante();
      return true;
    }
    return false;
  });
  return (
    <div className="session-pied controle-pied">
      {indication && <p className="controle-indication petit discret">{indication}</p>}
      <div className="controle-navigation">
        <button type="button" className="bouton bouton-secondaire" disabled={premier} onClick={onPrecedente}>
          <ChevronLeft size={20} aria-hidden="true" />
          Précédente
        </button>
        {dernier ? (
          <button type="button" className="bouton bouton-principal" onClick={onFin}>
            {libelleFin}
          </button>
        ) : (
          <button type="button" className="bouton bouton-principal" onClick={onSuivante}>
            Suivante
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="controle-touches petit discret">Flèches gauche et droite pour changer de question, Entrée pour la suivante.</p>
    </div>
  );
}

/** Titres des parties d'un cours (ancre → titre), pour la liste des parties à revoir. */
function titresDuCours(detail: ChapitreDetail | undefined): Map<string, string> {
  const titres = new Map<string, string>();
  if (!detail?.cours) return titres;
  const doc = new DOMParser().parseFromString(`<div>${detail.cours.html}</div>`, 'text/html');
  for (const h of doc.querySelectorAll('h2[id], h3[id]')) titres.set(h.id, h.textContent?.trim() ?? h.id);
  return titres;
}

function Resultat({
  refTitre,
  m,
  copie,
  correction,
  details,
  libelle,
  libelleRetour,
  onCours,
  onRefaire,
  onRetour,
}: {
  refTitre: React.RefObject<HTMLHeadingElement | null>;
  m: MatiereIndex | undefined;
  copie: CopieControle;
  correction: ReturnType<typeof corriger>;
  details: Record<string, ChapitreDetail>;
  libelle: (e: ElementControle) => string;
  libelleRetour: string;
  onCours: (id: string) => void;
  onRefaire: () => void;
  onRetour: () => void;
}) {
  const titres = useMemo(
    () => new Map(Object.entries(details).map(([cle, d]) => [cle, titresDuCours(d)])),
    [details],
  );
  // Les plus gros écarts d'abord ; à égalité, dans l'ordre du cours.
  const rangPartie = (cle: string, section: string) =>
    copie.chapitres.indexOf(cle) * 1000 + [...(titres.get(cle)?.keys() ?? [])].indexOf(section);
  const parties = partiesARevoir(correction.lignes).sort(
    (a, b) => b.perdus - a.perdus || rangPartie(a.cle, a.section) - rangPartie(b.cle, b.section),
  );
  const plusieurs = copie.chapitres.length > 1;
  const ecart = copie.precedente !== null ? correction.note - copie.precedente : null;
  return (
    <div className="session controle avec-matiere" style={styleMatiere(m)}>
      <TeteControle onQuitter={onRetour} libelleQuitter={libelleRetour} titre="Mini-contrôle corrigé" />
      <div className="controle-resultat">
        <h1 ref={refTitre} className="controle-resultat-titre" tabIndex={-1}>
          Ta note
        </h1>
        <p className="controle-sujet">{copie.titre}</p>
        <p className="controle-note">
          <span className="controle-note-valeur">{formaterNote(correction.note)}</span>
          <span className="controle-note-sur"> / 20</span>
        </p>
        <p className="controle-note-detail">
          {pluriel(correction.points, 'point')} sur {correction.total}
          {correction.total !== 20 ? ', ramenés sur 20.' : '.'}
          {copie.ecoule >= 60_000 && ` Temps passé : ${formaterDuree(Math.round(copie.ecoule / 60_000) * 60_000)}.`}
        </p>
        {copie.precedente !== null && ecart !== null && (
          <p className="petit discret">
            Note précédente sur cette sélection : {formaterNote(copie.precedente)} / 20
            {ecart > 0 ? ` (${formaterNote(ecart)} point${ecart >= 2 ? 's' : ''} de plus).` : ecart < 0 ? ` (${formaterNote(-ecart)} point${-ecart >= 2 ? 's' : ''} de moins).` : ' (la même).'}
          </p>
        )}
        <div className="controle-resultat-actions">
          <button type="button" className="bouton bouton-principal bouton-large" onClick={onRefaire}>
            Refaire un mini-contrôle
          </button>
          <button type="button" className="bouton bouton-secondaire bouton-large" onClick={onRetour}>
            {libelleRetour}
          </button>
        </div>

        <section className="controle-resultat-bloc" aria-labelledby="titre-parties">
          <h2 id="titre-parties" className="intertitre">
            {parties.length === 0 ? 'Aucun point perdu' : 'Les parties du cours à revoir'}
          </h2>
          {parties.length === 0 ? (
            <p className="discret">Tu as eu tous les points : rien à revoir pour ce contrôle.</p>
          ) : (
            <ul className="controle-parties">
              {parties.map((pa) => {
                const c = trouverChapitre(pa.cle);
                const titrePartie = titres.get(pa.cle)?.get(pa.section) ?? 'Partie du cours';
                return (
                  <li key={`${pa.cle}#${pa.section}`} className="controle-partie">
                    <span className="controle-partie-textes">
                      <span className="controle-partie-titre">{titrePartie}</span>
                      {plusieurs && c && <span className="petit discret">{c.titre}</span>}
                    </span>
                    <span className="controle-partie-perdus">− {pluriel(pa.perdus, 'point')}</span>
                    {details[pa.cle]?.cours && (
                      <button type="button" className="bouton-lien" onClick={() => onCours(pa.question)}>
                        <BookOpen size={18} aria-hidden="true" />
                        Voir dans le cours
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="controle-resultat-bloc" aria-labelledby="titre-detail">
          <h2 id="titre-detail" className="intertitre">
            Le détail de ta copie
          </h2>
          <table className="controle-detail">
            <caption className="visuellement-cache">Points obtenus à chaque question</caption>
            <thead>
              <tr>
                <th scope="col">Question</th>
                <th scope="col">Points</th>
              </tr>
            </thead>
            <tbody>
              {correction.lignes.map((l, i) => (
                <tr key={l.element.id}>
                  <th scope="row">
                    {i + 1}. {libelle(l.element)}
                    {l.blanc && <span className="petit discret"> (sans réponse)</span>}
                  </th>
                  <td className={l.obtenus === l.possibles ? 'controle-detail-plein' : l.obtenus === 0 ? 'controle-detail-zero' : ''}>
                    {l.obtenus} / {l.possibles}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>
                  {correction.points} / {correction.total}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>
      </div>
    </div>
  );
}
