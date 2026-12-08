// Rechercher (cahier des charges, section 10) : champ actif dès l'ouverture, résultats pendant la frappe,
// regroupés en Chapitres, Passages du cours et Cartes, avec la matière et un extrait surligné.
// Champ vide : les cinq dernières recherches. Tout marche hors connexion.
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BookBookmark, BookOpenText, CloudOff, History, Inbox, Layers, Search, X, type LucideIcon } from 'lucide-react';
import { contenuVide, trouverChapitre, trouverMatiere } from '../contenu';
import { Chargement, EtatVide } from '../composants/Elements';
import { modifierProgression, useProgression } from '../etat/progression';
import type { Moteur, Resultat } from '../outils/moteur-recherche';
import { decouper, extrait, lienResultat, noterRecherche, termesDe, type Morceau } from '../outils/recherche';
import { styleMatiere } from '../outils/matiere';
import { NOMS_NIVEAUX } from '../partage/types';
import { pluriel } from '../partage/texte';

let moteurPromis: Promise<Moteur> | null = null;

/** Charge les textes et le moteur une seule fois (un nouvel essai est possible après un échec). */
function chargerMoteur(): Promise<Moteur> {
  if (!moteurPromis) {
    const promesse = Promise.all([import('virtual:contenu/recherche'), import('../outils/moteur-recherche')]).then(
      ([textes, module]) => module.creerMoteur(textes.documents),
    );
    promesse.catch(() => {
      moteurPromis = null;
    });
    moteurPromis = promesse;
  }
  return moteurPromis;
}

function useMoteur() {
  const [moteur, setMoteur] = useState<Moteur | null>(null);
  const [erreur, setErreur] = useState(false);
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    let actif = true;
    setErreur(false);
    chargerMoteur().then(
      (m) => actif && setMoteur(() => m),
      () => actif && setErreur(true),
    );
    return () => {
      actif = false;
    };
  }, [essai]);
  return { moteur, erreur, reessayer: () => setEssai((n) => n + 1) };
}

function Surligne({ morceaux }: { morceaux: Morceau[] }) {
  return (
    <>
      {morceaux.map((m, i) =>
        m.surligne ? (
          <mark key={i} className="surlignage">
            {m.texte}
          </mark>
        ) : (
          <Fragment key={i}>{m.texte}</Fragment>
        ),
      )}
    </>
  );
}

const LIEUX = { chapitre: null, cours: 'Cours', fiche: 'Fiche', carte: 'Carte' } as const;

function LigneResultat({ r, onOuvrir }: { r: Resultat; onOuvrir: () => void }) {
  const c = trouverChapitre(r.doc.cle);
  const m = trouverMatiere(c?.matiere);
  if (!c || !m) return null;
  const { doc } = r;
  const termes = new Set(r.termes);
  const titre = doc.titre || (doc.type === 'fiche' ? 'Début de la fiche' : 'Début du cours');
  const ex = doc.texte ? extrait(doc.texte, termes, 150) : null;
  const lieu = LIEUX[doc.type];
  return (
    <li>
      <Link to={lienResultat(doc, c, r.termes)} className="resultat avec-matiere" style={styleMatiere(m)} onClick={onOuvrir}>
        <span className="resultat-titre">
          <Surligne morceaux={decouper(titre, termes)} />
        </span>
        {ex && ex.morceaux.length > 0 && (
          <span className="resultat-extrait">
            {ex.coupeAvant && '… '}
            <Surligne morceaux={ex.morceaux} />
            {ex.coupeApres && ' …'}
          </span>
        )}
        <span className="resultat-contexte petit">
          <span className="pastille-couleur" aria-hidden="true" />
          <span>
            {m.nom} · {doc.type === 'chapitre' ? NOMS_NIVEAUX[c.niveau] : c.titre}
            {lieu && ` · ${lieu}`}
          </span>
        </span>
      </Link>
    </li>
  );
}

function Groupe({
  id,
  titre,
  Icone,
  resultats,
  limite,
  onOuvrir,
}: {
  id: string;
  titre: string;
  Icone: LucideIcon;
  resultats: Resultat[];
  limite: number;
  onOuvrir: () => void;
}) {
  const [tout, setTout] = useState(false);
  if (resultats.length === 0) return null;
  const visibles = tout ? resultats : resultats.slice(0, limite);
  return (
    <section className="groupe-resultats" aria-labelledby={id}>
      <h2 id={id} className="intertitre groupe-resultats-titre">
        <Icone size={18} aria-hidden="true" />
        {titre}
        <span className="groupe-resultats-nombre">{resultats.length}</span>
      </h2>
      <ul className="liste-resultats bloc">
        {visibles.map((r) => (
          <LigneResultat key={r.doc.id} r={r} onOuvrir={onOuvrir} />
        ))}
      </ul>
      {resultats.length > visibles.length && (
        <button type="button" className="bouton bouton-secondaire bouton-petit groupe-resultats-plus" onClick={() => setTout(true)}>
          Afficher {resultats.length - visibles.length === 1 ? 'l’autre résultat' : `les ${resultats.length - visibles.length} autres`}
        </button>
      )}
    </section>
  );
}

function Recentes({ onChoisir }: { onChoisir: (r: string) => void }) {
  const { recherches } = useProgression();
  if (recherches.length === 0) {
    return (
      <EtatVide Icone={Search} titre="Cherche dans tous tes cours">
        <p>
          Les titres des chapitres, les cours, les fiches et les flashcards. Les accents et les majuscules ne comptent
          pas : « revolution » trouve « Révolution ».
        </p>
      </EtatVide>
    );
  }
  return (
    <section aria-labelledby="titre-recentes">
      <div className="recentes-tete">
        <h2 id="titre-recentes" className="intertitre">
          Recherches récentes
        </h2>
        <button
          type="button"
          className="bouton-lien petit"
          onClick={() => modifierProgression((p) => ({ ...p, recherches: [] }))}
        >
          Effacer
        </button>
      </div>
      <ul className="liste-recentes bloc">
        {recherches.map((r) => (
          <li key={r}>
            <button type="button" className="ligne-recente" onClick={() => onChoisir(r)}>
              <History size={18} aria-hidden="true" className="discret" />
              <span>{r}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Rechercher() {
  const [params, setParams] = useSearchParams();
  const [requete, setRequete] = useState(() => params.get('q') ?? '');
  const differee = useDeferredValue(requete);
  const { moteur, erreur, reessayer } = useMoteur();
  const champ = useRef<HTMLInputElement>(null);

  // L'adresse garde la recherche : revenir d'un résultat retrouve la même liste.
  useEffect(() => {
    const attente = window.setTimeout(() => {
      const q = requete.trim();
      if ((params.get('q') ?? '') === q) return;
      setParams(q ? { q } : {}, { replace: true, preventScrollReset: true });
    }, 300);
    return () => window.clearTimeout(attente);
  }, [requete, params, setParams]);

  const resultats = useMemo(() => (moteur ? moteur.rechercher(differee) : null), [moteur, differee]);
  const noter = () => modifierProgression((p) => ({ ...p, recherches: noterRecherche(p.recherches, requete) }));
  const choisir = (r: string) => {
    setRequete(r);
    champ.current?.focus();
  };

  const vide = requete.trim() === '';
  const annonce =
    vide || !resultats
      ? ''
      : resultats.total === 0
        ? 'Aucun résultat'
        : pluriel(resultats.total, 'résultat');

  let corps;
  if (contenuVide) {
    corps = (
      <EtatVide Icone={Inbox} titre="Rien à chercher pour l’instant">
        <p>La recherche portera sur tes cours, tes fiches et tes flashcards dès qu’ils seront ajoutés.</p>
      </EtatVide>
    );
  } else if (erreur) {
    corps = (
      <EtatVide
        Icone={CloudOff}
        titre="La recherche n’a pas pu se charger"
        action={
          <button type="button" className="bouton bouton-principal" onClick={reessayer}>
            Réessayer
          </button>
        }
      >
        <p>Vérifie ta connexion internet, puis réessaie.</p>
      </EtatVide>
    );
  } else if (vide) {
    corps = <Recentes onChoisir={choisir} />;
  } else if (!moteur) {
    corps = <Chargement texte="Préparation de la recherche…" />;
  } else if (!resultats) {
    corps = <p className="discret recherche-indice">Tape au moins deux lettres.</p>;
  } else if (resultats.total === 0) {
    corps = (
      <EtatVide Icone={Search} titre={`Aucun résultat pour « ${differee.trim()} »`}>
        {termesDe(differee).length === 0 ? (
          <p>Ces mots sont trop courants pour la recherche : ajoute un mot plus précis.</p>
        ) : (
          <p>
            Vérifie l’orthographe, ou essaie un mot plus court ou plus général. Tous les mots tapés doivent se trouver
            au même endroit.
          </p>
        )}
      </EtatVide>
    );
  } else {
    corps = (
      <div className="resultats" key={differee}>
        <Groupe id="groupe-chapitres" titre="Chapitres" Icone={BookBookmark} resultats={resultats.chapitres} limite={5} onOuvrir={noter} />
        <Groupe
          id="groupe-passages"
          titre="Passages du cours"
          Icone={BookOpenText}
          resultats={resultats.passages}
          limite={8}
          onOuvrir={noter}
        />
        <Groupe id="groupe-cartes" titre="Cartes" Icone={Layers} resultats={resultats.cartes} limite={8} onOuvrir={noter} />
      </div>
    );
  }

  return (
    <div className="page recherche">
      <header className="recherche-en-tete">
        <h1>Rechercher</h1>
        <form
          role="search"
          className="champ-recherche"
          onSubmit={(e) => {
            e.preventDefault();
            noter();
            // Sur téléphone, le clavier se ferme pour laisser voir les résultats.
            champ.current?.blur();
          }}
        >
          <Search size={20} aria-hidden="true" className="champ-recherche-icone" />
          <input
            ref={champ}
            type="search"
            value={requete}
            onChange={(e) => setRequete(e.target.value)}
            // Demandé : le champ est actif dès l'ouverture de l'écran.
            autoFocus
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Un mot, une date, un nom…"
            aria-label="Rechercher dans les cours, les fiches et les cartes"
            disabled={contenuVide}
          />
          {requete && (
            <button
              type="button"
              className="bouton-icone champ-recherche-effacer"
              aria-label="Effacer la recherche"
              onClick={() => {
                setRequete('');
                champ.current?.focus();
              }}
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </form>
      </header>
      <p className="visuellement-cache" role="status">
        {annonce}
      </p>
      {corps}
    </div>
  );
}
