// Page d'un chapitre (cahier des charges, section 10) : en-tête, menu « … », rangée d'onglets.
import { Component, lazy, Suspense, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router';
import { CloudOff, Ellipsis, Flag, Images, Printer } from 'lucide-react';
import { chargerChapitre, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { useAnnonce } from '../composants/Annonce';
import { Chargement, EtatVide } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { modifierProgression } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { entierDeParametre, useParametresFenetre } from '../outils/navigation';
import { NOMS_NIVEAUX, type ChapitreDetail, type ChapitreIndex, type MatiereIndex } from '../partage/types';
import { Introuvable } from './Introuvable';
import { OngletCartes } from './onglets/Cartes';
import { OngletCours } from './onglets/Cours';
import { OngletFiche } from './onglets/Fiche';
import { OngletQuiz, OngletSchemas } from './onglets/AVenir';

export const NOMS_ONGLETS = {
  fiche: 'Fiche',
  cours: 'Cours',
  schemas: 'Schémas',
  cartes: 'Cartes',
  quiz: 'Quiz',
} as const;
export type Onglet = keyof typeof NOMS_ONGLETS;

const FICHIERS: Record<Onglet, string> = {
  fiche: 'fiche.md',
  cours: 'cours.md',
  schemas: 'schemas.md',
  cartes: 'flashcards.json',
  quiz: 'quiz.json',
};

const estOnglet = (o: string | undefined): o is Onglet => o !== undefined && o in NOMS_ONGLETS;

export function ongletDisponible(c: ChapitreIndex, o: Onglet): boolean {
  switch (o) {
    case 'fiche':
      return c.onglets.fiche;
    case 'cours':
      return c.onglets.cours;
    case 'schemas':
      return c.onglets.schemas > 0;
    case 'cartes':
      return c.onglets.cartes > 0;
    case 'quiz':
      return c.onglets.quiz > 0;
  }
}

const Visionneuse = lazy(() => import('../composants/Visionneuse'));

/** Partie du cours ou de la fiche visible en haut de l'écran, pour « Signaler une erreur ». */
function sectionVisible(): string | null {
  const titres = [...document.querySelectorAll<HTMLElement>('.contenu-onglet :is(h2, h3)[id], .contenu-onglet section[id] > h2')];
  let courant: HTMLElement | null = null;
  for (const t of titres) {
    if (t.getBoundingClientRect().top <= 160) courant = t;
  }
  courant ??= titres[0] ?? null;
  if (!courant) return null;
  const id = courant.id || courant.parentElement?.id || '';
  return `${courant.textContent?.trim() ?? ''}${id ? ` (ancre « ${id} »)` : ''}`;
}

async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    // Repli pour les navigateurs qui refusent l'accès au presse-papiers.
    const zone = document.createElement('textarea');
    zone.value = texte;
    zone.setAttribute('readonly', '');
    zone.style.position = 'fixed';
    zone.style.opacity = '0';
    document.body.append(zone);
    zone.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    zone.remove();
    return ok;
  }
}

function MenuChapitre({ c, m, onglet }: { c: ChapitreIndex; m: MatiereIndex; onglet: Onglet }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const annoncer = useAnnonce();
  const { ouvrir } = useParametresFenetre();

  useEffect(() => {
    if (!ouvert) return;
    zone.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not([disabled])')?.focus();
    const dehors = (e: PointerEvent) => {
      if (!zone.current?.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener('pointerdown', dehors);
    return () => document.removeEventListener('pointerdown', dehors);
  }, [ouvert]);

  const signaler = async () => {
    const section = sectionVisible();
    const texte = [
      'Correction à faire dans l’appli Révisions.',
      `Chapitre : ${c.titre} (${m.nom}, ${NOMS_NIVEAUX[c.niveau]})`,
      `Fichier : contenu/${c.cle}/${FICHIERS[onglet]}`,
      `Onglet : ${NOMS_ONGLETS[onglet]}`,
      section ? `Section : ${section}` : null,
      'Ce qui ne va pas, et la correction : ',
    ]
      .filter(Boolean)
      .join('\n');
    const ok = await copier(texte);
    annoncer(
      ok
        ? 'Message copié : colle-le dans Claude Code et décris la correction.'
        : 'La copie a échoué : ton navigateur refuse l’accès au presse-papiers.',
    );
  };

  const actions = [
    {
      libelle: 'Voir les photos d’origine',
      Icone: Images,
      actif: c.photos.length > 0,
      faire: () => ouvrir('photo', '0'),
    },
    {
      libelle: 'Imprimer la fiche',
      Icone: Printer,
      actif: c.onglets.fiche,
      faire: () => navigate(`${urlChapitre(c, 'fiche')}?imprimer=1`, { replace: onglet === 'fiche' }),
    },
    { libelle: 'Signaler une erreur', Icone: Flag, actif: true, faire: () => void signaler() },
  ];

  const surClavier = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOuvert(false);
      zone.current?.querySelector<HTMLButtonElement>('.bouton-menu')?.focus();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = [...(zone.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? [])];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const suivant = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[suivant]?.focus();
    }
  };

  return (
    <div className="menu" ref={zone} onKeyDown={surClavier}>
      <button
        type="button"
        className="bouton-icone bouton-menu"
        aria-label="Plus d’actions"
        aria-haspopup="menu"
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
      >
        <Ellipsis size={24} aria-hidden="true" />
      </button>
      {ouvert && (
        <div className="menu-liste" role="menu" aria-label="Actions du chapitre">
          {actions.map(({ libelle, Icone, actif, faire }) => (
            <button
              key={libelle}
              type="button"
              role="menuitem"
              className="menu-element"
              disabled={!actif}
              onClick={() => {
                setOuvert(false);
                faire();
              }}
            >
              <Icone size={20} aria-hidden="true" />
              {libelle}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RangeeOnglets({ c }: { c: ChapitreIndex }) {
  return (
    <nav className="onglets" aria-label="Parties du chapitre">
      {(Object.keys(NOMS_ONGLETS) as Onglet[]).map((o) => {
        const dispo = ongletDisponible(c, o);
        return (
          <NavLink
            key={o}
            to={urlChapitre(c, o)}
            replace
            className={`onglet${dispo ? '' : ' onglet-vide'}`}
          >
            {NOMS_ONGLETS[o]}
            {!dispo && <span className="visuellement-cache"> (pas encore généré)</span>}
          </NavLink>
        );
      })}
    </nav>
  );
}

class LimiteErreur extends Component<{ cle: string; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false };
  static getDerivedStateFromError() {
    return { erreur: true };
  }
  componentDidUpdate(precedent: { cle: string }) {
    if (precedent.cle !== this.props.cle && this.state.erreur) this.setState({ erreur: false });
  }
  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <EtatVide
        Icone={CloudOff}
        titre="Impossible d’ouvrir ce chapitre"
        action={
          <button type="button" className="bouton bouton-principal" onClick={() => this.setState({ erreur: false })}>
            Réessayer
          </button>
        }
      >
        <p>Il n’a pas pu être chargé. Vérifie ta connexion internet, puis réessaie.</p>
      </EtatVide>
    );
  }
}

function PasEncoreGenere({ onglet }: { onglet: Onglet }) {
  const quoi = {
    fiche: 'La fiche',
    cours: 'La transcription du cours',
    schemas: 'Les schémas',
    cartes: 'Les flashcards',
    quiz: 'Le quiz',
  }[onglet];
  return (
    <EtatVide titre="Pas encore généré">
      <p>
        {quoi} de ce chapitre n’existe pas encore. Pour l’ajouter, demande-le à Claude Code (par exemple avec{' '}
        <code>/ajouter-cours</code>), qui le tirera du cours.
      </p>
    </EtatVide>
  );
}

function ContenuOnglet({ c, onglet }: { c: ChapitreIndex; onglet: Onglet }) {
  const detail: ChapitreDetail = use(chargerChapitre(c.cle));
  useEffect(() => {
    // Feuille de style des formules, seulement pour les chapitres qui en ont.
    if (detail.formules) void import('katex/dist/katex.min.css');
  }, [detail.formules]);
  if (!ongletDisponible(c, onglet)) return <PasEncoreGenere onglet={onglet} />;
  switch (onglet) {
    case 'fiche':
      return <OngletFiche detail={detail} titre={c.titre} />;
    case 'cours':
      return <OngletCours detail={detail} chapitre={c} />;
    case 'schemas':
      return <OngletSchemas detail={detail} />;
    case 'cartes':
      return <OngletCartes detail={detail} chapitre={c} />;
    case 'quiz':
      return <OngletQuiz detail={detail} />;
  }
}

export function Chapitre() {
  const { matiere: idMatiere, chapitre: dossier, onglet } = useParams();
  const c = trouverChapitre(`${idMatiere}/${dossier}`);
  const m = trouverMatiere(idMatiere);
  const { params, remplacer, fermer } = useParametresFenetre();

  // Mémorise le dernier chapitre ouvert pour le bloc « Reprendre » de l'accueil.
  useEffect(() => {
    if (!c || !estOnglet(onglet)) return;
    modifierProgression((p) =>
      p.reprise?.cle === c.cle && p.reprise.onglet === onglet ? p : { ...p, reprise: { cle: c.cle, onglet } },
    );
  }, [c, onglet]);

  if (!c || !m) return <Introuvable quoi="Ce chapitre" />;
  if (!estOnglet(onglet)) return <Navigate to={urlChapitre(c, 'fiche')} replace />;

  const photo = entierDeParametre(params.get('photo'));
  return (
    <div className="page-chapitre avec-matiere" style={styleMatiere(m)}>
      <EnTete
        className="en-tete-chapitre"
        parent={`/m/${m.id}`}
        titre={c.titre}
        sousTitre={`${m.nom} · ${NOMS_NIVEAUX[c.niveau]}`}
        actions={<MenuChapitre c={c} m={m} onglet={onglet} />}
        dessous={<RangeeOnglets c={c} />}
      />
      <div className="page contenu-onglet" key={onglet}>
        {c.demo && (
          <p className="mention-demo petit">
            Chapitre de démonstration : il décrit l’appli et sera supprimé quand tes vrais cours arriveront.
          </p>
        )}
        <LimiteErreur cle={c.cle}>
          <Suspense fallback={<Chargement />}>
            <ContenuOnglet c={c} onglet={onglet} />
          </Suspense>
        </LimiteErreur>
      </div>
      {photo !== null && c.photos.length > 0 && (
        <Suspense fallback={null}>
          <Visionneuse
            photos={c.photos}
            index={Math.min(photo, c.photos.length - 1)}
            onChanger={(i) => remplacer('photo', String(i))}
            onFermer={() => fermer('photo')}
          />
        </Suspense>
      )}
    </div>
  );
}
