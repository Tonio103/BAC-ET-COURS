// Session de flashcards en plein écran (cahier des charges, section 10 ; Leitner : section 11).
// Chaque réponse est enregistrée tout de suite : quitter ne demande donc pas de confirmation.
//
// Adresse : /session?mode=jour|tout|ratees|libre, avec chapitre=<clé>, chapitres=<clé>,<clé>…
// ou matiere=<id> (sinon : tous les chapitres du niveau choisi), et nombre=<n> en révision libre.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BookOpen, Check, CloudOff, Hourglass, PartyPopper, Undo2, X, type LucideIcon } from 'lucide-react';
import { chapitresDe, tousLesChapitres, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { BarreSession } from '../composants/BarreSession';
import { Chargement, EtatVide } from '../composants/Elements';
import { PanneauCours } from '../composants/PanneauCours';
import { cartesDe } from '../etat/calculs';
import { formaterEcart, jourDe } from '../etat/jour';
import { repondre as etatApres } from '../etat/leitner';
import type { CarteRef, Reponse } from '../etat/leitner';
import { lireProgression, modifierProgression, type FiltreNiveau } from '../etat/progression';
import {
  annulerReponse,
  appliquerReponse,
  bilan,
  choisirCartes,
  formaterDuree,
  MODES,
  nouvellesRestantes,
  type Annulation,
  type ModeSession,
} from '../etat/session';
import { useDetails } from '../outils/details';
import { styleMatiere } from '../outils/matiere';
import { entierDeParametre, retourDemande, useParametresFenetre, useRetour } from '../outils/navigation';
import { pluriel } from '../partage/texte';
import { NOMS_TYPES_CARTE, type CarteDetail, type ChapitreIndex, type ChapitreDetail } from '../partage/types';

interface Demande {
  mode: ModeSession;
  /** Chapitres où les cartes sont choisies. */
  chapitres: ChapitreIndex[];
  /** Matière dont on garde les cartes parmi les cartes du jour du niveau (mode « jour » d'une matière). */
  matiere?: string;
  nombre?: number;
  /** Page où revenir quand on est arrivé directement sur la session (lien, rechargement). */
  parent: string;
}

/** Cartes de la demande, dans l'ordre du contenu. */
function perimetre(d: Demande): CarteRef[] {
  const cartes = cartesDe(d.chapitres);
  return d.matiere ? cartes.filter((c) => c.matiere === d.matiere) : cartes;
}

function lireDemande(params: URLSearchParams, niveau: FiltreNiveau): Demande {
  const brut = params.get('mode');
  const mode = MODES.includes(brut as ModeSession) ? (brut as ModeSession) : 'jour';
  const nombre = entierDeParametre(params.get('nombre')) ?? undefined;
  const cle = params.get('chapitre');
  if (cle) {
    const c = trouverChapitre(cle);
    return { mode, nombre, chapitres: c ? [c] : [], parent: c ? urlChapitre(c, 'cartes') : '/reviser' };
  }
  const liste = params.get('chapitres');
  if (liste) {
    const chapitres = liste.split(',').flatMap((k) => trouverChapitre(k) ?? []);
    return { mode, nombre, chapitres, parent: retourDemande(params) ?? '/reviser' };
  }
  const matiere = params.get('matiere');
  if (matiere) {
    // Cartes du jour d'une matière : sa part des cartes du jour du niveau (la limite de nouvelles
    // cartes est partagée entre les matières), pour retrouver le nombre affiché sur sa pastille.
    if (mode === 'jour') return { mode, nombre, chapitres: tousLesChapitres(niveau), matiere, parent: `/m/${matiere}` };
    return { mode, nombre, chapitres: chapitresDe(matiere, niveau), parent: `/m/${matiere}` };
  }
  return { mode, nombre, chapitres: tousLesChapitres(niveau), parent: mode === 'jour' ? '/' : '/reviser' };
}

interface Passage {
  ref: CarteRef;
  reponse: Reponse;
  /** null dans la boucle « Revoir les ratées », qui ne change pas les boîtes. */
  annulation: Annulation | null;
}

const LIBELLES: Record<Reponse, string> = { rate: 'Raté', difficile: 'Difficile', su: 'Su' };
const ICONES: Record<Reponse, LucideIcon> = { rate: X, difficile: Hourglass, su: Check };
/** Distance (px) à partir de laquelle un glissement compte comme une réponse. */
const SEUIL_GLISSEMENT = 90;

/** Carte qui vient d'être répondue : une copie s'envole pendant que la suivante arrive. */
interface Sortie {
  n: number;
  ref: CarteRef;
  carte: CarteDetail;
  reponse: Reponse;
  /** Position horizontale au moment de la réponse (fin d'un glissement), en px. */
  depart: number;
}

/** Bandeau du haut de chaque face : type de carte et chapitre. */
function EnteteCarte({ carte, refCarte }: { carte: CarteDetail; refCarte: CarteRef }) {
  const m = trouverMatiere(refCarte.matiere);
  const c = trouverChapitre(refCarte.cle);
  return (
    <div className="carte-bandeau">
      <span className="carte-type">{NOMS_TYPES_CARTE[carte.type]}</span>
      <span className="carte-chapitre">{c ? `${m?.nom ?? ''} · ${c.titre}` : m?.nom}</span>
    </div>
  );
}

/** Les deux faces d'une carte, l'une sur l'autre (la carte en cours et sa copie qui s'envole). */
function FacesCarte({
  carte,
  refCarte,
  retournee,
  detail,
  refVerso,
  surCours,
}: {
  carte: CarteDetail;
  refCarte: CarteRef;
  retournee: boolean;
  detail?: ChapitreDetail;
  refVerso?: Ref<HTMLElement>;
  surCours?: () => void;
}) {
  const entete: ReactNode = <EnteteCarte carte={carte} refCarte={refCarte} />;
  return (
    <div className="carte-session-interieur">
      <section className="carte-face carte-recto" inert={retournee} aria-label="Question">
        {entete}
        {/* Un seul bloc dans .carte-texte : le texte en ligne (code, formules) n'y est pas découpé. */}
        <div className="carte-texte">
          <div className="contenu-html" dangerouslySetInnerHTML={{ __html: carte.recto }} />
        </div>
        <p className="carte-indication petit discret">Touche la carte pour voir la réponse.</p>
      </section>
      <section ref={refVerso} className="carte-face carte-verso" inert={!retournee} tabIndex={-1} aria-label="Réponse">
        {entete}
        <div className="carte-rappel petit discret contenu-html" dangerouslySetInnerHTML={{ __html: carte.recto }} />
        <div className="carte-texte">
          <div className="contenu-html" dangerouslySetInnerHTML={{ __html: carte.verso }} />
        </div>
        {detail?.cours && (
          <button
            type="button"
            className="carte-lien-cours"
            onClick={(e) => {
              e.stopPropagation();
              surCours?.();
            }}
          >
            <BookOpen size={18} aria-hidden="true" />
            Voir dans le cours
          </button>
        )}
      </section>
    </div>
  );
}

/**
 * Route /session : une nouvelle session quand les paramètres changent (par exemple
 * « Réviser tout le chapitre » depuis l'écran vide), mais pas à l'ouverture du panneau du cours.
 */
export function EcranSession() {
  const [params] = useSearchParams();
  const cle = new URLSearchParams(params);
  cle.delete('cours');
  return <Session key={cle.toString()} />;
}

function Session() {
  const { params, ouvrir, fermer } = useParametresFenetre();
  const [demande] = useState(() => lireDemande(params, lireProgression().reglages.niveau));
  const retour = useRetour(demande.parent);
  // La liste est fixée au départ : une carte répondue ne disparaît pas de la session en cours.
  const [file, setFile] = useState<CarteRef[]>(() =>
    choisirCartes(demande.mode, cartesDe(demande.chapitres), lireProgression(), jourDe(), demande.nombre).filter(
      (c) => !demande.matiere || c.matiere === demande.matiere,
    ),
  );
  const [position, setPosition] = useState(0);
  const [retournee, setRetournee] = useState(false);
  const [passages, setPassages] = useState<Passage[]>([]);
  const [boucle, setBoucle] = useState(false);
  const [debut, setDebut] = useState(() => Date.now());
  const [fin, setFin] = useState<number | null>(null);
  const [decalage, setDecalage] = useState(0);
  // Animations : la carte répondue s'envole (copie), la suivante sort du paquet ; après
  // « Annuler », la carte revient du côté où elle était partie.
  const [sortie, setSortie] = useState<Sortie | null>(null);
  const [arrivee, setArrivee] = useState<'paquet' | Reponse>('paquet');
  const numeroSortie = useRef(0);
  const glissement = useRef<{ x: number; y: number; actif: boolean } | null>(null);
  const aGlisse = useRef(false);
  const boutonAfficher = useRef<HTMLButtonElement>(null);
  const faceVerso = useRef<HTMLElement>(null);
  const titreFin = useRef<HTMLHeadingElement>(null);

  const cles = useMemo(() => [...new Set(file.map((c) => c.cle))], [file]);
  const { details, erreur, reessayer } = useDetails(cles);
  const ref = file[position] as CarteRef | undefined;
  const detail = ref ? details[ref.cle] : undefined;
  const carte: CarteDetail | undefined = ref ? detail?.cartes.find((k) => k.id === ref.id) : undefined;
  const termine = position >= file.length;
  const coursOuvert = params.get('cours') === '1';

  // Fin de session : le titre prend le focus, pour être lu au lecteur d'écran.
  useEffect(() => {
    if (termine) titreFin.current?.focus({ preventScroll: true });
  }, [termine]);

  // Carte disparue du contenu depuis le build précédent (rare) : on passe à la suivante.
  useEffect(() => {
    if (ref && detail && !carte) setPosition((i) => i + 1);
  }, [ref, detail, carte]);

  const retourner = useCallback(() => {
    if (!carte || retournee) return;
    setRetournee(true);
    // Le lecteur d'écran lit la réponse ; au clavier, la suite se joue avec 1, 2, 3.
    requestAnimationFrame(() => faceVerso.current?.focus({ preventScroll: true }));
  }, [carte, retournee]);

  // La copie qui s'envole est retirée à la fin de son animation (ou au plus tard après 600 ms).
  useEffect(() => {
    if (!sortie) return;
    const minuterie = window.setTimeout(() => setSortie(null), 600);
    return () => window.clearTimeout(minuterie);
  }, [sortie]);

  const repondre = useCallback(
    (reponse: Reponse, depart = 0) => {
      if (!ref || !carte || !retournee) return;
      numeroSortie.current += 1;
      setSortie({ n: numeroSortie.current, ref, carte, reponse, depart });
      setArrivee('paquet');
      let annulation: Annulation | null = null;
      if (!boucle) {
        const r = appliquerReponse(lireProgression(), ref.id, reponse, jourDe());
        modifierProgression(() => r.progression);
        annulation = r.annulation;
      }
      setPassages((x) => [...x, { ref, reponse, annulation }]);
      setRetournee(false);
      setPosition((i) => i + 1);
      if (position + 1 >= file.length) setFin(Date.now());
      requestAnimationFrame(() => boutonAfficher.current?.focus({ preventScroll: true }));
    },
    [ref, carte, retournee, boucle, position, file.length],
  );

  const annuler = useCallback(() => {
    const dernier = passages.at(-1);
    if (!dernier) return;
    if (dernier.annulation) {
      const a = dernier.annulation;
      modifierProgression((p) => annulerReponse(p, a));
    }
    setPassages((x) => x.slice(0, -1));
    setPosition((i) => Math.max(0, i - 1));
    setRetournee(true);
    setFin(null);
    setSortie(null);
    setArrivee(dernier.reponse);
  }, [passages]);

  const revoirRatees = () => {
    setFile(passages.filter((x) => x.reponse === 'rate').map((x) => x.ref));
    setPassages([]);
    setPosition(0);
    setRetournee(false);
    setBoucle(true);
    setDebut(Date.now());
    setFin(null);
    setArrivee('paquet');
  };

  // Raccourcis : Espace retourne, 1, 2, 3 répondent, Z annule (cahier des charges, section 10).
  const actions = useRef({ retourner, repondre, annuler, coursOuvert });
  actions.current = { retourner, repondre, annuler, coursOuvert };
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const a = actions.current;
      if (a.coursOuvert || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const cible = e.target as HTMLElement | null;
      if (cible?.closest('input, textarea, select')) return;
      if (e.key === ' ') {
        // Sur un bouton, Espace l'active déjà.
        if (cible?.closest('button, a')) return;
        e.preventDefault();
        a.retourner();
      } else if (e.key === '1') a.repondre('rate');
      else if (e.key === '2') a.repondre('difficile');
      else if (e.key === '3') a.repondre('su');
      else if (e.key === 'z' || e.key === 'Z') a.annuler();
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, []);

  // Glisser la carte retournée : à droite « Su », à gauche « Raté ».
  const surAppui = (e: PointerEvent<HTMLDivElement>) => {
    aGlisse.current = false;
    if (!retournee || e.button !== 0) return;
    glissement.current = { x: e.clientX, y: e.clientY, actif: false };
  };
  const surDeplacement = (e: PointerEvent<HTMLDivElement>) => {
    const g = glissement.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.actif) {
      if (Math.abs(dx) < 10) return;
      // Geste surtout vertical : c'est un défilement, pas un glissement.
      if (Math.abs(dy) > Math.abs(dx)) {
        glissement.current = null;
        return;
      }
      g.actif = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    aGlisse.current = true;
    setDecalage(dx);
  };
  const surRelache = () => {
    const dx = decalage;
    glissement.current = null;
    setDecalage(0);
    if (dx >= SEUIL_GLISSEMENT) repondre('su', dx);
    else if (dx <= -SEUIL_GLISSEMENT) repondre('rate', dx);
  };
  const surAnnulationGeste = () => {
    glissement.current = null;
    setDecalage(0);
  };

  const m = trouverMatiere(ref?.matiere ?? file[0]?.matiere);
  const c = trouverChapitre(ref?.cle);
  const total = file.length;
  // Quand chaque réponse ferait revenir la carte (pas dans la boucle des ratées, qui ne change rien).
  const delais = useMemo(() => {
    if (!ref || !retournee || boucle) return null;
    const jour = jourDe();
    const etat = lireProgression().cartes[ref.id];
    const texte = (r: Reponse) => formaterEcart(etatApres(etat, r, jour).prochaine - jour);
    return { rate: texte('rate'), difficile: texte('difficile'), su: texte('su') };
  }, [ref, retournee, boucle]);

  if (total === 0 && !boucle) return <SessionVide demande={demande} onRetour={retour} />;

  const barre = (
    <BarreSession
      faits={position}
      numero={position + 1}
      total={total}
      libelleQuitter="Quitter la session"
      libelleProgression="Cartes faites"
      onQuitter={retour}
    />
  );

  if (termine) {
    const b = bilan(passages.map((x) => x.reponse));
    return (
      <div className="session avec-matiere" style={styleMatiere(m)}>
        {barre}
        <div className="session-fin">
          <span className="session-fin-icone" aria-hidden="true">
            <PartyPopper size={34} />
          </span>
          <h1 ref={titreFin} className="session-fin-titre" tabIndex={-1}>
            {boucle ? 'Ratées revues' : 'Session terminée'}
          </h1>
          <dl className="chiffres chiffres-session">
            <div className="chiffre-su">
              <dt>Sues</dt>
              <dd>{b.su}</dd>
            </div>
            <div className="chiffre-difficile">
              <dt>Difficiles</dt>
              <dd>{b.difficile}</dd>
            </div>
            <div className="chiffre-rate">
              <dt>Ratées</dt>
              <dd>{b.rate}</dd>
            </div>
          </dl>
          <p className="discret">Temps passé : {formaterDuree((fin ?? Date.now()) - debut)}</p>
          {boucle && <p className="petit discret">Ces réponses ne changent pas les boîtes : elles ont déjà été comptées.</p>}
          <div className="session-fin-actions">
            {b.rate > 0 && (
              <button type="button" className="bouton bouton-principal bouton-large" onClick={revoirRatees}>
                Revoir les ratées maintenant
              </button>
            )}
            <button type="button" className={`bouton ${b.rate > 0 ? 'bouton-secondaire' : 'bouton-principal'} bouton-large`} onClick={retour}>
              Retour
            </button>
            {passages.length > 0 && (
              <button type="button" className="bouton-lien" onClick={annuler}>
                <Undo2 size={18} aria-hidden="true" />
                Annuler la dernière réponse
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!carte) {
    return (
      <div className="session avec-matiere" style={styleMatiere(m)}>
        {barre}
        <div className="session-scene">
          {erreur ? (
            <EtatVide
              principal
              Icone={CloudOff}
              titre="Cartes introuvables"
              action={
                <button type="button" className="bouton bouton-principal" onClick={reessayer}>
                  Réessayer
                </button>
              }
            >
              <p>Les cartes n’ont pas pu être chargées. Vérifie ta connexion internet, puis réessaie.</p>
            </EtatVide>
          ) : (
            <Chargement texte="Chargement des cartes…" />
          )}
        </div>
      </div>
    );
  }

  const sens = decalage > 0 ? 'su' : 'rate';
  const styleGlisse: CSSProperties | undefined = decalage
    ? ({
        transform: `translateX(${decalage}px) rotate(${decalage / 30}deg)`,
        '--force-glisse': Math.min(1, Math.abs(decalage) / SEUIL_GLISSEMENT),
      } as CSSProperties)
    : undefined;
  const reste = Math.min(2, total - position - 1);
  const mSortie = sortie ? trouverMatiere(sortie.ref.matiere) : undefined;

  return (
    <div className="session avec-matiere" style={styleMatiere(m)}>
      {barre}
      <div className="session-scene">
        <h1 className="visuellement-cache">
          Carte {position + 1} sur {total}
        </h1>
        <div className="carte-zone">
          {/* Le paquet : une ou deux cartes dessinées derrière, tant qu'il en reste. */}
          <div className="pile-cartes" data-reste={reste} aria-hidden="true">
            <span />
            <span />
          </div>
          {/* Une clé par passage : la carte suivante n'hérite ni du retournement ni du glissement
              (sinon on verrait sa réponse pendant qu'elle se remet à l'endroit). */}
          <div
            key={`${position}-${carte.id}`}
            className={`carte-session arrivee-${arrivee}${retournee ? ' retournee' : ''}${decalage ? ` en-glissement glisse-vers-${sens}` : ''}`}
            style={styleGlisse}
            onClick={() => {
              if (!aGlisse.current) retourner();
            }}
            onPointerDown={surAppui}
            onPointerMove={surDeplacement}
            onPointerUp={surRelache}
            onPointerCancel={surAnnulationGeste}
          >
            <FacesCarte
              carte={carte}
              refCarte={ref!}
              retournee={retournee}
              detail={detail}
              refVerso={faceVerso}
              surCours={() => ouvrir('cours', '1')}
            />
            {decalage !== 0 && (
              <span
                className={`glisse-indice glisse-${sens}`}
                style={{ opacity: Math.min(1, Math.abs(decalage) / SEUIL_GLISSEMENT) }}
                aria-hidden="true"
              >
                {LIBELLES[sens]}
              </span>
            )}
          </div>
          {sortie && (
            <div
              key={`sortie-${sortie.n}`}
              className={`carte-session retournee carte-sortante sortie-${sortie.reponse} avec-matiere`}
              style={
                {
                  ...styleMatiere(mSortie),
                  '--depart-x': `${sortie.depart}px`,
                  '--depart-r': `${sortie.depart / 30}deg`,
                } as CSSProperties
              }
              aria-hidden="true"
              inert
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget) setSortie(null);
              }}
            >
              <FacesCarte carte={sortie.carte} refCarte={sortie.ref} retournee />
            </div>
          )}
        </div>
      </div>
      <div className="session-pied">
        {retournee ? (
          <div className="reponses" role="group" aria-label="Ta réponse">
            {(['rate', 'difficile', 'su'] as const).map((r, i) => {
              const Icone = ICONES[r];
              return (
                <button
                  key={r}
                  type="button"
                  className={`bouton-reponse reponse-${r}`}
                  onClick={() => repondre(r)}
                  aria-label={delais ? `${LIBELLES[r]} : la carte revient ${delais[r]}` : undefined}
                >
                  <span className="reponse-libelle">
                    <Icone size={18} strokeWidth={2.4} aria-hidden="true" />
                    {LIBELLES[r]}
                    <kbd aria-hidden="true">{i + 1}</kbd>
                  </span>
                  {delais && (
                    <span className="reponse-delai" aria-hidden="true">
                      {delais[r]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <button ref={boutonAfficher} type="button" className="bouton bouton-principal bouton-large" onClick={retourner}>
            Afficher la réponse
          </button>
        )}
        <button type="button" className="bouton-lien session-annuler" onClick={annuler} disabled={passages.length === 0}>
          <Undo2 size={18} aria-hidden="true" />
          Annuler
        </button>
      </div>
      {coursOuvert && (
        <PanneauCours detail={detail} chapitre={c} ancre={carte.section} quitte="la session" onFermer={() => fermer('cours')} />
      )}
    </div>
  );
}

function SessionVide({ demande, onRetour }: { demande: Demande; onRetour: () => void }) {
  const p = lireProgression();
  const jour = jourDe();
  const cartes = perimetre(demande);
  let titre = 'Aucune carte ici';
  let texte = 'Cette sélection ne contient pas encore de flashcards.';
  if (cartes.length > 0 && demande.mode === 'ratees') {
    titre = 'Aucune carte ratée';
    texte = 'Aucune carte n’a « Raté » comme dernière réponse.';
  } else if (cartes.length > 0 && demande.mode === 'jour') {
    // Rien à revoir : les cartes déjà vues reviennent plus tard, et les nouvelles attendent leur tour.
    const prochaines = cartes.flatMap((c) => p.cartes[c.id]?.prochaine ?? []);
    const prochaine = prochaines.length ? Math.min(...prochaines) : null;
    const neuves = cartes.some((c) => p.cartes[c.id] === undefined);
    titre = 'Rien à revoir pour l’instant';
    texte = [
      prochaine !== null && prochaine > jour ? `Prochaines cartes à revoir : ${formaterEcart(prochaine - jour)}.` : null,
      !neuves
        ? null
        : nouvellesRestantes(p, jour) === 0
          ? 'La limite de nouvelles cartes du jour est atteinte : elle se règle dans les réglages.'
          : 'Les nouvelles cartes du jour viennent d’autres matières.',
    ]
      .filter(Boolean)
      .join(' ');
  }
  // Pour continuer quand même : tout le chapitre, ou une révision libre de la matière.
  const autre =
    cartes.length === 0 || demande.mode === 'tout' || demande.mode === 'libre'
      ? null
      : demande.matiere
        ? { to: `/session?mode=libre&matiere=${demande.matiere}&nombre=20`, texte: 'Révision libre de la matière' }
        : demande.chapitres.length === 1
          ? { to: `/session?mode=tout&chapitre=${encodeURIComponent(demande.chapitres[0].cle)}`, texte: 'Réviser tout le chapitre' }
          : null;
  return (
    <div className="session">
      <div className="session-scene">
        <EtatVide
          principal
          titre={titre}
          action={
            <div className="session-fin-actions">
              {autre && (
                <Link to={autre.to} className="bouton bouton-principal" replace>
                  {autre.texte}
                </Link>
              )}
              <button type="button" className="bouton bouton-secondaire" onClick={onRetour}>
                Retour
              </button>
            </div>
          }
        >
          <p>
            {texte} {cartes.length > 0 && <span className="discret">({pluriel(cartes.length, 'carte')} dans la sélection.)</span>}
          </p>
        </EtatVide>
      </div>
    </div>
  );
}
