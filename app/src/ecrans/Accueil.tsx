// Accueil (cahier des charges, section 10) : Aujourd'hui, Reprendre, compte à rebours,
// choix du niveau, grille des matières, passages à vérifier.
import { Link } from 'react-router';
import { CalendarDays, ChevronRight, Flame, Inbox, Settings, TriangleExclamationPoint } from 'lucide-react';
import { chapitresDe, contenuVide, index, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { BarreMaitrise, EtatVide, Segments } from '../composants/Elements';
import { IconeMatiere } from '../composants/IconeMatiere';
import { LienBac } from '../composants/LienBac';
import { dureeEstimee, maitrise, serie, useCartesDuJour, useJour } from '../etat/calculs';
import { positionDe } from '../etat/lecture';
import { formaterDate, formaterEcart, isoVersJour, jourCalendaire } from '../etat/jour';
import { modifierReglages, useProgression, type FiltreNiveau } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { pluriel } from '../partage/texte';
import { NOMS_ONGLETS } from './Chapitre';

const NIVEAUX: { valeur: FiltreNiveau; libelle: string }[] = [
  { valeur: 'premiere', libelle: 'Première' },
  { valeur: 'terminale', libelle: 'Terminale' },
  { valeur: 'tout', libelle: 'Tout' },
];

function BlocAujourdhui() {
  const p = useProgression();
  const jour = useJour();
  const { total, aRevoir, nouvelles, cartesDisponibles } = useCartesDuJour();
  const jours = serie(p.activite, jour);
  return (
    <section className="bloc bloc-aujourdhui" aria-labelledby="titre-aujourdhui">
      <h2 id="titre-aujourdhui" className="bloc-titre">
        Aujourd’hui
      </h2>
      {cartesDisponibles === 0 ? (
        <p className="discret">Aucune flashcard pour l’instant : elles apparaîtront avec tes premiers cours.</p>
      ) : total > 0 ? (
        <>
          {/* « À revoir » = date de révision atteinte (section 11) ; les nouvelles cartes sont comptées à part. */}
          <p className="aujourdhui-nombre">
            {aRevoir.length > 0 && (
              <>
                <strong>{pluriel(aRevoir.length, 'carte')}</strong> à revoir
              </>
            )}
            {aRevoir.length > 0 && nouvelles.length > 0 && ' et '}
            {nouvelles.length > 0 &&
              (aRevoir.length > 0 ? (
                <strong>{pluriel(nouvelles.length, 'nouvelle')}</strong>
              ) : (
                <>
                  <strong>{pluriel(nouvelles.length, 'nouvelle carte', 'nouvelles cartes')}</strong> à découvrir
                </>
              ))}
          </p>
          <p className="discret">{dureeEstimee(total)}</p>
          <Link to="/session?mode=jour" className="bouton bouton-principal bouton-large">
            Réviser maintenant
          </Link>
        </>
      ) : (
        <>
          <p className="aujourdhui-nombre">Rien à revoir aujourd’hui</p>
          <Link to="/reviser" className="bouton bouton-secondaire bouton-large">
            Révision libre
          </Link>
        </>
      )}
      <p className="aujourdhui-serie petit discret">
        <Flame size={16} aria-hidden="true" />
        {jours > 0
          ? `${pluriel(jours, 'jour')} d’affilée`
          : 'Pas encore de série : chaque jour de révision compte.'}
      </p>
    </section>
  );
}

function BlocReprendre() {
  const { reprise } = useProgression();
  const c = trouverChapitre(reprise?.cle);
  if (!reprise || !c) return null;
  const m = trouverMatiere(c.matiere);
  const onglet = reprise.onglet in NOMS_ONGLETS ? reprise.onglet : 'fiche';
  // Cours ou fiche commencés : le lien mène à la partie où l'élève s'était arrêté.
  const lecture = onglet === 'cours' || onglet === 'fiche' ? positionDe(c.cle, onglet) : null;
  const adresse = lecture ? `${urlChapitre(c, onglet)}#${encodeURIComponent(lecture.ancre)}` : urlChapitre(c, onglet);
  return (
    <section aria-labelledby="titre-reprendre">
      <h2 id="titre-reprendre" className="intertitre">
        Reprendre
      </h2>
      <Link to={adresse} className="bloc bloc-lien avec-matiere" style={styleMatiere(m)}>
        <IconeMatiere nom={m?.icone ?? ''} taille={24} />
        <span className="bloc-lien-textes">
          <span className="bloc-lien-titre">{c.titre}</span>
          <span className="petit discret">
            {m?.nom} · {NOMS_ONGLETS[onglet as keyof typeof NOMS_ONGLETS]}
            {lecture && ` · ${lecture.titre}`}
          </span>
        </span>
        <ChevronRight size={20} aria-hidden="true" className="discret" />
      </Link>
    </section>
  );
}

function BlocCompteARebours() {
  const { reglages } = useProgression();
  const aujourdhui = jourCalendaire();
  const prochaines = [...index.dates, ...reglages.dates]
    .map((d) => ({ ...d, ecart: isoVersJour(d.date) - aujourdhui }))
    .filter((d) => d.ecart >= 0)
    .sort((a, b) => a.ecart - b.ecart)
    .slice(0, 2);
  if (prochaines.length === 0) return null;
  return (
    <section className="bloc" aria-labelledby="titre-dates">
      <h2 id="titre-dates" className="visuellement-cache">
        Prochaines dates
      </h2>
      <ul className="liste-dates">
        {prochaines.map((d) => (
          <li key={`${d.nom}-${d.date}`}>
            <CalendarDays size={20} aria-hidden="true" className="discret" />
            <span>
              <strong>{d.nom}</strong> {formaterEcart(d.ecart)}
              <span className="petit discret"> · {formaterDate(d.date, true)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GrilleMatieres() {
  const p = useProgression();
  const { parMatiere } = useCartesDuJour();
  const niveau = p.reglages.niveau;
  return (
    <ul className="grille-matieres">
      {index.matieres.map((m) => {
        const chapitres = chapitresDe(m.id, niveau);
        const ids = chapitres.flatMap((c) => c.cartes.map((k) => k.id));
        const valeur = maitrise(ids, p.cartes);
        const aRevoir = parMatiere.get(m.id) ?? 0;
        // Lu par les lecteurs d'écran après le nom et le nombre de chapitres (texte visible).
        const complement = [
          valeur === null ? 'pas encore de cartes' : `maîtrise ${valeur} %`,
          aRevoir > 0 ? `${pluriel(aRevoir, 'carte')} à revoir` : null,
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <li key={m.id}>
            <Link to={`/m/${m.id}`} className="tuile avec-matiere" style={styleMatiere(m)}>
              <span className="tuile-haut" aria-hidden="true">
                <IconeMatiere nom={m.icone} taille={28} />
                {aRevoir > 0 && <span className="tuile-pastille">{aRevoir > 99 ? '99+' : aRevoir}</span>}
              </span>
              <span className="tuile-nom">{m.nom}</span>
              <span className="tuile-info">{pluriel(chapitres.length, 'chapitre')}</span>
              <span className="visuellement-cache">, {complement}</span>
              <BarreMaitrise valeur={valeur} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Accueil() {
  const { reglages } = useProgression();
  const passages = index.aVerifier.length;
  return (
    <div className="page page-large accueil">
      <header className="accueil-en-tete">
        <h1>Révisions</h1>
        <Link to="/reglages" className="bouton-icone" aria-label="Réglages">
          <Settings size={24} aria-hidden="true" />
        </Link>
      </header>

      {contenuVide ? (
        <EtatVide Icone={Inbox} titre="Aucun cours pour l’instant">
          <p>Pour ajouter un cours :</p>
          <ol>
            <li>
              dépose les photos de ton cahier ou de tes polycopiés dans le dossier <code>inbox/</code> du dépôt ;
            </li>
            <li>
              lance <code>/ajouter-cours</code> dans Claude Code.
            </li>
          </ol>
          <p>Le cours apparaîtra ici avec sa fiche, ses flashcards, ses schémas et son quiz.</p>
        </EtatVide>
      ) : (
        <>
          <BlocAujourdhui />
          <BlocReprendre />
          <BlocCompteARebours />
          <LienBac />
          <section aria-labelledby="titre-matieres" className="section-matieres">
            <div className="section-matieres-tete">
              <h2 id="titre-matieres" className="intertitre">
                Matières
              </h2>
              <Segments
                libelle="Niveau affiché"
                options={NIVEAUX}
                valeur={reglages.niveau}
                onChange={(niveau) => modifierReglages({ niveau })}
              />
            </div>
            <GrilleMatieres />
          </section>
          {passages > 0 && (
            <Link to="/a-verifier" className="lien-discret">
              <TriangleExclamationPoint size={16} aria-hidden="true" />
              {passages === 1 ? '1 passage à vérifier dans tes cours' : `${passages} passages à vérifier dans tes cours`}
            </Link>
          )}
        </>
      )}
    </div>
  );
}
