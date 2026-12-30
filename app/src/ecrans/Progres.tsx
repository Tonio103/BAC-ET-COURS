// Progrès (cahier des charges, section 10) : chiffres de la semaine, calendrier des douze dernières
// semaines, maîtrise par matière, répartition des cartes dans les cinq boîtes, chapitres à retravailler.
// L'activité (calendrier, série) concerne tous les niveaux ; le choix Première / Terminale / Tout
// s'applique à ce qui est en dessous de lui.
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Inbox, Settings } from 'lucide-react';
import { chapitresDe, contenuVide, index, tousLesChapitres } from '../contenu';
import { ARetravailler } from '../composants/ARetravailler';
import { BarreMaitrise, EtatVide, Segments } from '../composants/Elements';
import { IconeMatiere } from '../composants/IconeMatiere';
import { NotesControles } from '../composants/MiniControle';
import { maitrise, serie, useJour } from '../etat/calculs';
import { estARevoir, INTERVALLES, repartition, type Boite } from '../etat/leitner';
import {
  bilan,
  calendrier,
  cartesDeLaSemaine,
  libelleNiveau,
  type CaseCalendrier,
  type NiveauActivite,
} from '../etat/progres';
import { modifierReglages, useProgression, type Activite, type FiltreNiveau } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { accord, pluriel } from '../partage/texte';
import { moyenneQuiz } from './quiz-scores';

const NIVEAUX: { valeur: FiltreNiveau; libelle: string }[] = [
  { valeur: 'premiere', libelle: 'Première' },
  { valeur: 'terminale', libelle: 'Terminale' },
  { valeur: 'tout', libelle: 'Tout' },
];
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const INITIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MS_PAR_JOUR = 86_400_000;

const date = (jour: number, options: Intl.DateTimeFormatOptions) =>
  new Date(jour * MS_PAR_JOUR).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' });

/** « Mardi 8 décembre » */
function dateLongue(jour: number): string {
  const texte = date(jour, { weekday: 'long', day: 'numeric', month: 'long' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** « 24 cartes revues et 3 questions de quiz », ou « aucune révision ». */
function texteJour(c: Pick<CaseCalendrier, 'cartes' | 'questions'>): string {
  const parties = [
    c.cartes > 0 ? `${pluriel(c.cartes, 'carte')} revue${c.cartes > 1 ? 's' : ''}` : null,
    c.questions > 0 ? `${pluriel(c.questions, 'question')} de quiz` : null,
  ].filter(Boolean);
  return parties.length ? parties.join(' et ') : 'aucune révision';
}

function ChiffresCles({ activite, jour }: { activite: Record<string, Activite>; jour: number }) {
  const p = useProgression();
  const ids = useMemo(() => tousLesChapitres('tout').flatMap((c) => c.cartes.map((k) => k.id)), []);
  const r = repartition(ids, p.cartes);
  const semaine = cartesDeLaSemaine(activite, jour);
  const jours = serie(activite, jour);
  const chiffres = [
    { cle: 'semaine', valeur: semaine, libelle: `${accord(semaine, 'carte revue', 'cartes revues')} cette semaine` },
    { cle: 'serie', valeur: jours, libelle: `${accord(jours, 'jour')} d’affilée` },
    {
      cle: 'maitrisees',
      valeur: r.maitrisees,
      libelle: `${accord(r.maitrisees, 'carte maîtrisée', 'cartes maîtrisées')} sur ${r.total.toLocaleString('fr-FR')}`,
    },
  ];
  return (
    <ul className="chiffres-cles" aria-label="En bref">
      {chiffres.map((c) => (
        <li key={c.cle} className="chiffre-cle">
          <span className="chiffre-cle-valeur">{c.valeur.toLocaleString('fr-FR')}</span>
          <span className="chiffre-cle-libelle">{c.libelle}</span>
        </li>
      ))}
    </ul>
  );
}

function Calendrier({ activite, jour }: { activite: Record<string, Activite>; jour: number }) {
  const semaines = useMemo(() => calendrier(activite, jour), [activite, jour]);
  const [choisi, setChoisi] = useState(jour);
  const [survol, setSurvol] = useState<number | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const parJour = useMemo(() => new Map(semaines.flat().map((c) => [c.jour, c])), [semaines]);
  const premier = semaines[0][0].jour;
  const affiche = parJour.get(survol ?? choisi) ?? parJour.get(jour)!;
  const total = bilan(semaines);

  // Mois au-dessus de la première semaine de chaque mois (pas deux étiquettes côte à côte).
  const mois = semaines.map((s, i) => {
    const m = date(s[0].jour, { month: 'short' });
    return i === 0 || m !== date(semaines[i - 1][0].jour, { month: 'short' }) ? m : '';
  });
  if (mois[1]) mois[0] = '';

  // Flèches : une semaine à gauche ou à droite, un jour en haut ou en bas.
  const deplacer = (e: KeyboardEvent<HTMLButtonElement>, c: CaseCalendrier) => {
    const pas = ({ ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[e.key];
    if (pas === undefined) return;
    e.preventDefault();
    const cible = c.jour + pas;
    if (cible < premier || cible > jour) return;
    setChoisi(cible);
    table.current?.querySelector<HTMLButtonElement>(`[data-jour="${cible}"]`)?.focus();
  };

  return (
    <section className="bloc bloc-activite" aria-labelledby="titre-activite">
      <h2 id="titre-activite" className="bloc-titre">
        Activité
      </h2>
      <div className="activite-contenu">
        <table className="calendrier" ref={table}>
          <caption className="visuellement-cache">
            Cartes revues chaque jour pendant les douze dernières semaines, une colonne par semaine
          </caption>
          <thead>
            <tr>
              <td />
              {semaines.map((s, i) => (
                <th key={s[0].jour} scope="col" className="calendrier-mois">
                  <span aria-hidden="true">{mois[i]}</span>
                  <span className="visuellement-cache">Semaine du {date(s[0].jour, { day: 'numeric', month: 'long' })}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {JOURS.map((nom, d) => (
              <tr key={nom}>
                <th scope="row" className="calendrier-jour">
                  <span aria-hidden="true">{d % 2 === 0 ? INITIALES[d] : ''}</span>
                  <span className="visuellement-cache">{nom}</span>
                </th>
                {semaines.map((s) => {
                  const c = s[d];
                  return (
                    <td key={c.jour}>
                      {!c.futur && (
                        <button
                          type="button"
                          data-jour={c.jour}
                          className={`case-activite niveau-${c.niveau}${c.jour === choisi ? ' case-choisie' : ''}${
                            c.jour === jour ? ' case-aujourdhui' : ''
                          }`}
                          tabIndex={c.jour === choisi ? 0 : -1}
                          aria-label={`${dateLongue(c.jour)}${c.jour === jour ? ' (aujourd’hui)' : ''} : ${texteJour(c)}`}
                          onClick={() => setChoisi(c.jour)}
                          onFocus={() => setChoisi(c.jour)}
                          onKeyDown={(e) => deplacer(e, c)}
                          onPointerEnter={() => setSurvol(c.jour)}
                          onPointerLeave={() => setSurvol(null)}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="activite-textes">
          <p className="calendrier-detail">
            <strong>{dateLongue(affiche.jour)}</strong>
            {affiche.jour === jour && ' (aujourd’hui)'}
            <br />
            {texteJour(affiche)}
          </p>
          <div className="legende-activite">
            <span className="petit discret">Cartes revues dans la journée</span>
            <ul aria-label="Légende des couleurs">
              {([0, 1, 2, 3, 4] as NiveauActivite[]).map((n) => (
                <li key={n}>
                  <span className={`case-legende niveau-${n}`} aria-hidden="true" />
                  {libelleNiveau(n)}
                </li>
              ))}
            </ul>
          </div>
          <p className="petit discret">
            {total.jours === 0
              ? 'Aucune révision sur les douze dernières semaines : chaque carte revue colore la case du jour.'
              : `Sur douze semaines : ${pluriel(total.jours, 'jour')} de révision, ${pluriel(total.cartes, 'carte')} revue${
                  total.cartes > 1 ? 's' : ''
                } et ${pluriel(total.questions, 'question')} de quiz.`}
          </p>
        </div>
      </div>
    </section>
  );
}

function ParMatiere({ niveau }: { niveau: FiltreNiveau }) {
  const p = useProgression();
  const jour = useJour();
  const lignes = index.matieres
    .map((m) => {
      const chapitres = chapitresDe(m.id, niveau);
      const ids = chapitres.flatMap((c) => c.cartes.map((k) => k.id));
      return {
        m,
        chapitres,
        valeur: maitrise(ids, p.cartes),
        aRevoir: ids.filter((id) => estARevoir(p.cartes[id], jour)).length,
        quiz: moyenneQuiz(p.quiz, [...chapitres.map((c) => c.cle), `matiere:${m.id}`]),
      };
    })
    .filter((l) => l.chapitres.length > 0);
  return (
    <section className="bloc bloc-matieres-progres" aria-labelledby="titre-par-matiere">
      <h2 id="titre-par-matiere" className="bloc-titre">
        Maîtrise par matière
      </h2>
      {lignes.length === 0 ? (
        <p className="discret">Aucun chapitre à ce niveau pour l’instant.</p>
      ) : (
        <ul className="liste-progres">
          {lignes.map(({ m, valeur, aRevoir, quiz }) => (
            <li key={m.id}>
              <Link to={`/m/${m.id}`} className="ligne-progres avec-matiere" style={styleMatiere(m)}>
                <span className="ligne-progres-tete">
                  <IconeMatiere nom={m.icone} taille={20} />
                  <span className="ligne-progres-nom">{m.nom}</span>
                  <span className="ligne-progres-valeur">
                    {valeur === null ? (
                      <span className="petit discret">pas de cartes</span>
                    ) : (
                      <>
                        <span className="visuellement-cache">maîtrise </span>
                        {valeur} %
                      </>
                    )}
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className="discret" />
                </span>
                <BarreMaitrise valeur={valeur} />
                <span className="petit discret">
                  {aRevoir > 0 ? `${pluriel(aRevoir, 'carte')} à revoir` : 'rien à revoir'} ·{' '}
                  {quiz === null ? 'pas encore de quiz' : `quiz : ${quiz} % de moyenne`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RepartitionBoites({ niveau }: { niveau: FiltreNiveau }) {
  const p = useProgression();
  const ids = useMemo(() => tousLesChapitres(niveau).flatMap((c) => c.cartes.map((k) => k.id)), [niveau]);
  const r = repartition(ids, p.cartes);
  const lignes = [
    ...r.boites.map((n, i) => {
      const boite = (i + 1) as Boite;
      const jours = INTERVALLES[boite];
      return {
        cle: `boite-${boite}`,
        nom: `Boîte ${boite}`,
        detail: `${boite >= 4 ? 'maîtrisée, ' : ''}revient après ${pluriel(jours, 'jour')}`,
        n,
      };
    }),
    { cle: 'boite-neuve', nom: 'Jamais vues', detail: 'pas encore révisées', n: r.nouvelles },
  ];
  const max = Math.max(1, ...lignes.map((l) => l.n));
  return (
    <section className="bloc bloc-boites" aria-labelledby="titre-boites">
      <h2 id="titre-boites" className="bloc-titre">
        Répartition des cartes
      </h2>
      {r.total === 0 ? (
        <p className="discret">Pas encore de cartes à ce niveau.</p>
      ) : (
        <>
          <p className="petit discret">
            {pluriel(r.total, 'carte')}, dont {pluriel(r.maitrisees, 'maîtrisée', 'maîtrisées')} (boîtes 4 et 5). Une carte
            monte d’une boîte quand tu la sais.
          </p>
          <table className="barres-boites">
            <caption className="visuellement-cache">Nombre de cartes dans chaque boîte</caption>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.cle}>
                  <th scope="row">
                    <span className="barre-nom">{l.nom}</span>
                    <span className="barre-detail">{l.detail}</span>
                  </th>
                  <td className="barre-piste">
                    <span className={`barre ${l.cle}`} style={{ width: `${(l.n / max) * 100}%` }} aria-hidden="true" />
                  </td>
                  <td className="barre-nombre">{l.n.toLocaleString('fr-FR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export function Progres() {
  const p = useProgression();
  const jour = useJour();
  const niveau = p.reglages.niveau;
  return (
    <div className="page page-large progres">
      <header className="accueil-en-tete">
        <h1>Progrès</h1>
        <Link to="/reglages" className="bouton-icone" aria-label="Réglages">
          <Settings size={24} aria-hidden="true" />
        </Link>
      </header>
      {contenuVide ? (
        <EtatVide Icone={Inbox} titre="Pas encore de progrès à montrer">
          <p>Tes statistiques de révision apparaîtront ici avec tes premiers cours.</p>
        </EtatVide>
      ) : (
        <>
          <ChiffresCles activite={p.activite} jour={jour} />
          <Calendrier activite={p.activite} jour={jour} />
          <div className="progres-filtre">
            <h2 className="intertitre">Cartes et quiz</h2>
            <Segments
              libelle="Niveau affiché"
              options={NIVEAUX}
              valeur={niveau}
              onChange={(v) => modifierReglages({ niveau: v })}
            />
          </div>
          <div className="progres-grille">
            <ParMatiere niveau={niveau} />
            <RepartitionBoites niveau={niveau} />
            <ARetravailler niveau={niveau} className="progres-retravailler" />
            <NotesControles niveau={niveau} />
          </div>
        </>
      )}
    </div>
  );
}
