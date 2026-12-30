// Réglages (cahier des charges, section 10) : apparence, révisions, dates du compte à rebours,
// sauvegarde (export, import, réinitialisation) et informations sur l'appli.
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import {
  CalendarDays,
  CalendarPlus,
  Download,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  TriangleExclamationPoint,
  Upload,
} from 'lucide-react';
import { index } from '../contenu';
import { useAnnonce } from '../composants/Annonce';
import { Interrupteur, Segments } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { Feuille } from '../composants/Feuille';
import {
  dateValide,
  enregistrerDate,
  LONGUEUR_MAX_NOM,
  nouvelIdDate,
  rangerDates,
  supprimerDate,
  verifierDate,
  type DateRangee,
  type ErreursDate,
} from '../etat/dates';
import { formaterDate, formaterEcart, isoVersJour, jourCalendaire } from '../etat/jour';
import { effacerPositions } from '../etat/lecture';
import {
  lireProgression,
  modifierReglages,
  remplacerProgression,
  useProgression,
  type ChoixTheme,
  type DatePerso,
  type Reglages as ReglagesType,
  type TailleTexte,
} from '../etat/progression';
import {
  lireSauvegarde,
  nomFichierExport,
  progressionReinitialisee,
  resumer,
  TAILLE_MAX_IMPORT,
  texteExport,
  type LectureSauvegarde,
  type Resume,
} from '../etat/sauvegarde';
import { telechargerTexte } from '../outils/fichier';
import { pluriel } from '../partage/texte';

const THEMES: { valeur: ChoixTheme; libelle: string }[] = [
  { valeur: 'systeme', libelle: 'Système' },
  { valeur: 'clair', libelle: 'Clair' },
  { valeur: 'sombre', libelle: 'Sombre' },
];
const TAILLES: { valeur: TailleTexte; libelle: string }[] = [
  { valeur: 'petit', libelle: 'Petite' },
  { valeur: 'moyen', libelle: 'Moyenne' },
  { valeur: 'grand', libelle: 'Grande' },
];
const NOUVELLES_MIN = 0;
const NOUVELLES_MAX = 100;
const NOUVELLES_PAS = 5;

/** « 12 cartes révisées, 3 quiz et 5 jours de révision », ou « rien pour l’instant ». */
function decrire(r: Resume): string {
  const parties = [
    r.cartes > 0 ? `${pluriel(r.cartes, 'carte révisée', 'cartes révisées')}` : null,
    r.quiz > 0 ? pluriel(r.quiz, 'quiz', 'quiz') : null,
    r.jours > 0 ? `${pluriel(r.jours, 'jour')} de révision` : null,
    r.textes > 0 ? `${pluriel(r.textes, 'texte du bac suivi', 'textes du bac suivis')}` : null,
    r.controles > 0 ? pluriel(r.controles, 'mini-contrôle noté', 'mini-contrôles notés') : null,
  ].filter((p): p is string => p !== null);
  if (parties.length === 0) return 'rien pour l’instant';
  return parties.length === 1 ? parties[0] : `${parties.slice(0, -1).join(', ')} et ${parties[parties.length - 1]}`;
}

/** « 8 décembre 2026 à 18 h 05 » */
function dateEtHeure(d: Date): string {
  const jour = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  // Espaces insécables : « 17 h 05 » ne se coupe pas en fin de ligne.
  return `${jour} à ${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, '0')}`;
}

// --- Apparence ---

function Apparence({ reglages }: { reglages: ReglagesType }) {
  const id = useId();
  return (
    <section className="bloc reglages-bloc" aria-labelledby="titre-apparence">
      <h2 id="titre-apparence" className="bloc-titre">
        Apparence
      </h2>
      <div className="reglage">
        <h3 className="reglage-nom">Thème</h3>
        <Segments libelle="Thème" options={THEMES} valeur={reglages.theme} onChange={(theme) => modifierReglages({ theme })} />
        {reglages.theme === 'systeme' && <p className="petit discret">Suit le réglage du téléphone ou de l’ordinateur.</p>}
      </div>
      <div className="reglage">
        <h3 className="reglage-nom">Taille du texte</h3>
        <Segments
          libelle="Taille du texte"
          options={TAILLES}
          valeur={reglages.taille}
          onChange={(taille) => modifierReglages({ taille })}
        />
        <div className="apercu-texte">
          <p className="apercu-texte-etiquette">Aperçu</p>
          <p>Les cours, les fiches et les cartes s’affichent à cette taille.</p>
        </div>
      </div>
      <div className="reglage">
        <Interrupteur
          className="interrupteur-ligne"
          libelle="Surligner les mots importants"
          actif={reglages.stabilo}
          onChange={(stabilo) => modifierReglages({ stabilo })}
          aide={`${id}-aide-stabilo`}
        />
        <p className="petit discret" id={`${id}-aide-stabilo`}>
          Dans les cours et les fiches, les mots à retenir sont surlignés <mark className="stabilo stabilo-exemple">en vert</mark>, comme au stabilo.
          Ils ont été choisis par Claude, pas par ton professeur.
        </p>
      </div>
    </section>
  );
}

// --- Révisions ---

function Compteur({
  valeur,
  onChange,
  idNom,
  idAide,
}: {
  valeur: number;
  onChange: (v: number) => void;
  idNom: string;
  idAide: string;
}) {
  const [texte, setTexte] = useState(String(valeur));
  const [precedente, setPrecedente] = useState(valeur);
  if (valeur !== precedente) {
    setPrecedente(valeur);
    setTexte(String(valeur));
  }
  const changer = (n: number) => onChange(Math.min(NOUVELLES_MAX, Math.max(NOUVELLES_MIN, n)));
  const auMin = valeur <= NOUVELLES_MIN;
  const auMax = valeur >= NOUVELLES_MAX;
  return (
    <div className="compteur">
      <button
        type="button"
        className="bouton-icone compteur-bouton"
        aria-label={`${NOUVELLES_PAS} de moins`}
        aria-disabled={auMin}
        onClick={() => !auMin && changer(Math.ceil(valeur / NOUVELLES_PAS) * NOUVELLES_PAS - NOUVELLES_PAS)}
      >
        <Minus size={20} aria-hidden="true" />
      </button>
      <input
        className="compteur-valeur"
        type="number"
        inputMode="numeric"
        min={NOUVELLES_MIN}
        max={NOUVELLES_MAX}
        step={1}
        value={texte}
        aria-labelledby={idNom}
        aria-describedby={idAide}
        onChange={(e) => {
          const v = e.target.value;
          setTexte(v);
          const n = Number(v);
          if (v.trim() !== '' && Number.isInteger(n) && n >= NOUVELLES_MIN && n <= NOUVELLES_MAX) onChange(n);
        }}
        onBlur={() => setTexte(String(valeur))}
      />
      <button
        type="button"
        className="bouton-icone compteur-bouton"
        aria-label={`${NOUVELLES_PAS} de plus`}
        aria-disabled={auMax}
        onClick={() => !auMax && changer(Math.floor(valeur / NOUVELLES_PAS) * NOUVELLES_PAS + NOUVELLES_PAS)}
      >
        <Plus size={20} aria-hidden="true" />
      </button>
      <span className="visuellement-cache" aria-live="polite">
        {pluriel(valeur, 'nouvelle carte', 'nouvelles cartes')} par jour
      </span>
    </div>
  );
}

function Revisions({ reglages }: { reglages: ReglagesType }) {
  const id = useId();
  return (
    <section className="bloc reglages-bloc" aria-labelledby="titre-revisions">
      <h2 id="titre-revisions" className="bloc-titre">
        Révisions
      </h2>
      <div className="reglage">
        <h3 className="reglage-nom" id={`${id}-nouvelles`}>
          Nouvelles cartes par jour
        </h3>
        <p className="petit discret" id={`${id}-aide-nouvelles`}>
          Les cartes jamais vues qui s’ajoutent chaque jour aux cartes à revoir. 20 par défaut, de 0 à {NOUVELLES_MAX}.
        </p>
        <Compteur
          valeur={reglages.nouvellesParJour}
          onChange={(nouvellesParJour) => modifierReglages({ nouvellesParJour })}
          idNom={`${id}-nouvelles`}
          idAide={`${id}-aide-nouvelles`}
        />
      </div>
      <div className="reglage">
        <Interrupteur
          className="interrupteur-ligne"
          libelle="Mélanger les matières"
          actif={reglages.melangerMatieres}
          onChange={(melangerMatieres) => modifierReglages({ melangerMatieres })}
          aide={`${id}-aide-melange`}
        />
        <p className="petit discret" id={`${id}-aide-melange`}>
          Les nouvelles cartes du jour sont prises à tour de rôle dans chaque matière. Sinon, elles suivent l’ordre des
          matières et des chapitres.
        </p>
      </div>
    </section>
  );
}

// --- Dates du compte à rebours ---

function FeuilleDate({ initiale, onFermer }: { initiale: DatePerso | null; onFermer: () => void }) {
  const annoncer = useAnnonce();
  const id = useId();
  const [nom, setNom] = useState(initiale?.nom ?? '');
  const [date, setDate] = useState(initiale?.date ?? '');
  const [erreurs, setErreurs] = useState<ErreursDate>({});
  const champNom = useRef<HTMLInputElement>(null);
  const champDate = useRef<HTMLInputElement>(null);

  // Nouvelle date : le curseur va directement dans le nom (après l'ouverture du panneau).
  useEffect(() => {
    if (!initiale) champNom.current?.focus();
  }, [initiale]);

  const enregistrer = (e: FormEvent) => {
    e.preventDefault();
    const trouvees = verifierDate(nom, date);
    setErreurs(trouvees);
    if (trouvees.nom) return champNom.current?.focus();
    if (trouvees.date) return champDate.current?.focus();
    const dates = lireProgression().reglages.dates;
    modifierReglages({ dates: enregistrerDate(dates, { id: initiale?.id ?? nouvelIdDate(), nom, date }) });
    annoncer(initiale ? 'Date modifiée' : 'Date ajoutée');
    onFermer();
  };

  const supprimer = () => {
    if (!initiale) return;
    modifierReglages({ dates: supprimerDate(lireProgression().reglages.dates, initiale.id) });
    annoncer(`« ${initiale.nom} » supprimée`);
    onFermer();
  };

  const passee = dateValide(date) && isoVersJour(date) < jourCalendaire();
  return (
    <Feuille titre={initiale ? 'Modifier la date' : 'Nouvelle date'} onFermer={onFermer}>
      <form className="formulaire" onSubmit={enregistrer} noValidate>
        <div className="champ">
          <label htmlFor={`${id}-nom`}>Nom</label>
          <input
            ref={champNom}
            id={`${id}-nom`}
            type="text"
            value={nom}
            maxLength={LONGUEUR_MAX_NOM}
            autoComplete="off"
            enterKeyHint="next"
            placeholder="Contrôle d’histoire"
            aria-invalid={erreurs.nom ? true : undefined}
            aria-describedby={erreurs.nom ? `${id}-erreur-nom` : undefined}
            onChange={(e) => setNom(e.target.value)}
          />
          {erreurs.nom && (
            <p id={`${id}-erreur-nom`} className="champ-erreur">
              {erreurs.nom}
            </p>
          )}
        </div>
        <div className="champ">
          <label htmlFor={`${id}-date`}>Date</label>
          <input
            ref={champDate}
            id={`${id}-date`}
            type="date"
            value={date}
            min="2000-01-01"
            max="2100-12-31"
            aria-invalid={erreurs.date ? true : undefined}
            aria-describedby={erreurs.date ? `${id}-erreur-date` : passee ? `${id}-passee` : undefined}
            onChange={(e) => setDate(e.target.value)}
          />
          {erreurs.date ? (
            <p id={`${id}-erreur-date`} className="champ-erreur">
              {erreurs.date}
            </p>
          ) : (
            passee && (
              <p id={`${id}-passee`} className="petit discret">
                Cette date est passée : elle ne s’affichera pas sur l’accueil.
              </p>
            )
          )}
        </div>
        <div className="feuille-actions">
          <button type="submit" className="bouton bouton-principal">
            Enregistrer
          </button>
          {initiale && (
            <button type="button" className="bouton bouton-danger-contour" onClick={supprimer}>
              <Trash2 size={18} aria-hidden="true" />
              Supprimer cette date
            </button>
          )}
        </div>
      </form>
    </Feuille>
  );
}

function LigneDate({ d, onModifier }: { d: DateRangee; onModifier?: () => void }) {
  const contenu = (
    <>
      <CalendarDays size={20} aria-hidden="true" className="ligne-date-icone" />
      <span className="ligne-date-textes">
        <span className="ligne-date-nom">{d.nom}</span>
        <span className="petit discret">
          {formaterDate(d.date)} · {d.ecart < 0 ? 'passée' : formaterEcart(d.ecart)}
        </span>
      </span>
    </>
  );
  const classe = `ligne-date${d.ecart < 0 ? ' ligne-date-passee' : ''}`;
  if (!onModifier) return <div className={classe}>{contenu}</div>;
  return (
    <button type="button" className={classe} onClick={onModifier}>
      {contenu}
      <Pencil size={18} aria-hidden="true" className="discret" />
      <span className="visuellement-cache">(modifier)</span>
    </button>
  );
}

function Dates({ reglages }: { reglages: ReglagesType }) {
  const [edition, setEdition] = useState<DatePerso | 'nouvelle' | null>(null);
  const aujourdhui = jourCalendaire();
  const miennes = rangerDates(reglages.dates, aujourdhui);
  const duContenu = rangerDates(
    index.dates.map((d, i) => ({ ...d, id: `contenu-${i}` })),
    aujourdhui,
  );
  return (
    <section id="dates" className="bloc reglages-bloc" aria-labelledby="titre-dates-reglages">
      <h2 id="titre-dates-reglages" className="bloc-titre">
        Dates à venir
      </h2>
      <p className="petit discret">
        Contrôles, épreuves, rendus : l’accueil affiche les deux prochaines avec le nombre de jours qui restent.
      </p>
      {miennes.length === 0 ? (
        <p className="discret">Aucune date pour l’instant.</p>
      ) : (
        <ul className="liste-dates-reglages">
          {miennes.map((d) => (
            <li key={d.id}>
              <LigneDate d={d} onModifier={() => setEdition(d)} />
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="bouton bouton-secondaire" onClick={() => setEdition('nouvelle')}>
        <CalendarPlus size={20} aria-hidden="true" />
        Ajouter une date
      </button>
      {duContenu.length > 0 && (
        <>
          <h3 className="reglage-nom">Dates fournies avec les cours</h3>
          <p className="petit discret">Elles viennent du fichier contenu/dates.json et se modifient là.</p>
          <ul className="liste-dates-reglages">
            {duContenu.map((d) => (
              <li key={d.id}>
                <LigneDate d={d} />
              </li>
            ))}
          </ul>
        </>
      )}
      {edition && (
        <FeuilleDate
          key={edition === 'nouvelle' ? 'nouvelle' : edition.id}
          initiale={edition === 'nouvelle' ? null : edition}
          onFermer={() => setEdition(null)}
        />
      )}
    </section>
  );
}

// --- Sauvegarde ---

const LIGNES_RESUME: { libelle: string; cle: keyof Resume; seulementSiUtilise?: boolean }[] = [
  { libelle: 'Cartes révisées', cle: 'cartes' },
  { libelle: 'Quiz terminés', cle: 'quiz' },
  { libelle: 'Jours de révision', cle: 'jours' },
  { libelle: 'Dates du compte à rebours', cle: 'dates' },
  { libelle: 'Textes du bac suivis', cle: 'textes', seulementSiUtilise: true },
  { libelle: 'Mini-contrôles notés', cle: 'controles', seulementSiUtilise: true },
];

function FeuilleImport({
  lecture,
  actuel,
  onFermer,
  onExporter,
}: {
  lecture: Extract<LectureSauvegarde, { ok: true }>;
  actuel: Resume;
  onFermer: () => void;
  onExporter: () => void;
}) {
  const annoncer = useAnnonce();
  const remplacer = () => {
    remplacerProgression(lecture.progression);
    annoncer('Progression importée');
    onFermer();
  };
  return (
    <Feuille titre="Remplacer ta progression ?" onFermer={onFermer}>
      <p>
        {lecture.exporteLe ? `Sauvegarde du ${dateEtHeure(lecture.exporteLe)}.` : 'Sauvegarde sans date d’export.'} Voici ce
        qui va changer :
      </p>
      <table className="tableau-comparaison">
        <caption className="visuellement-cache">Ce qui est enregistré maintenant et ce que contient le fichier</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Maintenant</th>
            <th scope="col">Dans le fichier</th>
          </tr>
        </thead>
        <tbody>
          {LIGNES_RESUME.filter((l) => !l.seulementSiUtilise || actuel[l.cle] + lecture.resume[l.cle] > 0).map((l) => (
            <tr key={l.cle}>
              <th scope="row">{l.libelle}</th>
              <td>{actuel[l.cle].toLocaleString('fr-FR')}</td>
              <td>{lecture.resume[l.cle].toLocaleString('fr-FR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="petit discret">
        Les réglages (thème, taille du texte, nouvelles cartes par jour) sont remplacés aussi. Ce qui est enregistré
        maintenant sera perdu, sauf si tu l’exportes d’abord.
      </p>
      <div className="feuille-actions">
        <button type="button" className="bouton bouton-danger" onClick={remplacer}>
          Remplacer ma progression
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onExporter}>
          <Download size={18} aria-hidden="true" />
          Exporter d’abord
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
          Annuler
        </button>
      </div>
    </Feuille>
  );
}

function FeuilleReinitialiser({ onFermer, onExporter }: { onFermer: () => void; onExporter: () => void }) {
  const annoncer = useAnnonce();
  const avecTextes = Object.keys(useProgression().bac.textes).length > 0;
  const effacer = () => {
    remplacerProgression(progressionReinitialisee(lireProgression()));
    // Avec le bloc « Reprendre », l'endroit où l'élève en était dans ses cours.
    effacerPositions();
    annoncer('Progression réinitialisée');
    onFermer();
  };
  return (
    <Feuille titre="Réinitialiser la progression ?" onFermer={onFermer}>
      <p>
        Les cartes (boîtes et dates de révision), les scores de quiz{avecTextes ? ', l’état de tes textes du bac' : ''}, le
        calendrier d’activité et l’endroit où tu en étais dans tes cours seront effacés de ce navigateur.
      </p>
      <p>
        <strong>C’est définitif</strong> : sans fichier exporté, rien ne pourra être récupéré. Les réglages et les dates
        à venir sont gardés.
      </p>
      <div className="feuille-actions">
        <button type="button" className="bouton bouton-danger" onClick={effacer}>
          Effacer ma progression
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onExporter}>
          <Download size={18} aria-hidden="true" />
          Exporter d’abord
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
          Annuler
        </button>
      </div>
    </Feuille>
  );
}

function Sauvegarde() {
  const p = useProgression();
  const annoncer = useAnnonce();
  const champFichier = useRef<HTMLInputElement>(null);
  const [aRemplacer, setARemplacer] = useState<Extract<LectureSauvegarde, { ok: true }> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [reinitialiser, setReinitialiser] = useState(false);
  const actuel = resumer(p);

  const exporter = () => {
    const ok = telechargerTexte(nomFichierExport(), texteExport(lireProgression(), new Date(), __VERSION__));
    annoncer(ok ? 'Fichier de sauvegarde téléchargé' : 'Le téléchargement n’a pas pu se faire');
  };

  const lireFichier = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    e.target.value = ''; // pour pouvoir choisir deux fois le même fichier
    if (!fichier) return;
    if (fichier.size > TAILLE_MAX_IMPORT) {
      setErreur('Ce fichier est trop gros pour être une sauvegarde de Révisions.');
      return;
    }
    let texte: string;
    try {
      texte = await fichier.text();
    } catch {
      setErreur('Ce fichier n’a pas pu être ouvert.');
      return;
    }
    const lecture = lireSauvegarde(texte);
    if (!lecture.ok) {
      setErreur(lecture.erreur);
      return;
    }
    setErreur(null);
    setARemplacer(lecture);
  };

  return (
    <section className="bloc reglages-bloc" aria-labelledby="titre-sauvegarde">
      <h2 id="titre-sauvegarde" className="bloc-titre">
        Sauvegarde
      </h2>
      <p>
        Ta progression est enregistrée dans ce navigateur, sur cet appareil seulement. Exporte-la de temps en temps : le
        fichier permet de la retrouver ou de la passer sur un autre appareil.
      </p>
      <p className="petit discret">Enregistré ici : {decrire(actuel)}.</p>
      <div className="reglages-actions">
        <button type="button" className="bouton bouton-secondaire" onClick={exporter}>
          <Download size={20} aria-hidden="true" />
          Exporter ma progression
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={() => champFichier.current?.click()}>
          <Upload size={20} aria-hidden="true" />
          Importer une sauvegarde
        </button>
        <input
          ref={champFichier}
          type="file"
          accept=".json,application/json"
          hidden
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void lireFichier(e)}
        />
      </div>
      {erreur && (
        <p className="message-erreur" role="alert">
          <TriangleExclamationPoint size={18} aria-hidden="true" />
          {erreur}
        </p>
      )}
      <div className="reglages-danger">
        <button type="button" className="bouton bouton-danger-contour" onClick={() => setReinitialiser(true)}>
          <RotateCcw size={18} aria-hidden="true" />
          Réinitialiser la progression
        </button>
      </div>
      {aRemplacer && (
        <FeuilleImport lecture={aRemplacer} actuel={actuel} onFermer={() => setARemplacer(null)} onExporter={exporter} />
      )}
      {reinitialiser && <FeuilleReinitialiser onFermer={() => setReinitialiser(false)} onExporter={exporter} />}
    </section>
  );
}

// --- À propos ---

function APropos() {
  const { stats, derniereMiseAJour } = index;
  return (
    <section className="reglages-apropos" aria-labelledby="titre-apropos">
      <h2 id="titre-apropos" className="bloc-titre">
        À propos
      </h2>
      <dl>
        <div>
          <dt>Version de l’appli</dt>
          <dd>{__VERSION__}</dd>
        </div>
        <div>
          <dt>Dernière mise à jour du contenu</dt>
          <dd>{derniereMiseAJour ? formaterDate(derniereMiseAJour) : 'pas encore de contenu'}</dd>
        </div>
        <div>
          <dt>Contenu</dt>
          <dd>
            {pluriel(stats.matieres, 'matière')}, {pluriel(stats.chapitres, 'chapitre')}, {pluriel(stats.cartes, 'carte')}{' '}
            et {pluriel(stats.questions, 'question')} de quiz
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function Reglages() {
  const { reglages } = useProgression();
  const location = useLocation();
  // Arrivée sur une partie (« /reglages#dates » depuis l'espace Bac).
  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: 'start' });
  }, [location.hash]);
  return (
    <div>
      <EnTete titre="Réglages" parent="/" />
      <div className="page reglages">
        <Apparence reglages={reglages} />
        <Revisions reglages={reglages} />
        <Dates reglages={reglages} />
        <Sauvegarde />
        <APropos />
      </div>
    </div>
  );
}
