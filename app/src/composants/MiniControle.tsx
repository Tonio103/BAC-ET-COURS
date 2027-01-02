// Accès aux mini-contrôles (docs/decisions.md, 2026-12-30) : onglet Quiz d'un chapitre, page
// matière, écran Réviser, et les notes récentes de l'écran Progrès. Le contrôle lui-même est
// dans ecrans/Controle.tsx.
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ChevronRight, ClipboardCheck } from 'lucide-react';
import { chapitresDe, index, trouverChapitre, trouverMatiere } from '../contenu';
import { composerControle, dureeIndicative, formaterNote, noteSur20, notesRecentes, derniereNote } from '../etat/controle';
import { formaterDate, jourVersIso } from '../etat/jour';
import { useProgression, type FiltreNiveau, type NoteControle } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { pluriel } from '../partage/texte';
import type { ChapitreIndex, MatiereIndex } from '../partage/types';
import { IconeMatiere } from './IconeMatiere';

/** « 13,5 / 20 » */
export function texteNote(n: Pick<NoteControle, 'points' | 'total'>): string {
  return `${formaterNote(noteSur20(n.points, n.total))} / 20`;
}

/** De quoi parle un contrôle : « Histoire-géo · La Révolution française », « Maths · toute la matière »… */
export function libelleSelection(cle: string, chapitres: readonly string[]): string {
  if (cle.startsWith('matiere:')) {
    const m = trouverMatiere(cle.slice('matiere:'.length));
    return m ? `${m.nom} · toute la matière` : 'Toute une matière';
  }
  const liste = chapitres.flatMap((k) => trouverChapitre(k) ?? []);
  if (cle !== 'libre' && liste.length === 1) {
    const m = trouverMatiere(liste[0].matiere);
    return m ? `${m.nom} · ${liste[0].titre}` : liste[0].titre;
  }
  const matieres = new Set(liste.map((c) => c.matiere));
  const m = matieres.size === 1 ? trouverMatiere([...matieres][0]) : undefined;
  return `${m ? `${m.nom} · ` : ''}${pluriel(chapitres.length, 'chapitre')}`;
}

/** Adresse de l'écran de départ d'une sélection (pour refaire un contrôle depuis Progrès). */
export function adresseControle(cle: string, chapitres: readonly string[]): string {
  if (cle.startsWith('matiere:')) return `/controle?matiere=${encodeURIComponent(cle.slice('matiere:'.length))}`;
  if (cle !== 'libre') return `/controle?chapitre=${encodeURIComponent(cle)}`;
  return `/controle?chapitres=${chapitres.map(encodeURIComponent).join(',')}`;
}

/** Durée indicative d'un contrôle sur ces chapitres (tirage fixe : le chiffre ne bouge pas à l'écran). */
function dureeApercu(chapitres: ChapitreIndex[]): number | null {
  const elements = composerControle(chapitres, () => 0);
  return elements.length ? dureeIndicative(elements) : null;
}

/** Onglet Quiz d'un chapitre : le mini-contrôle, sous le quiz. */
export function BlocControleChapitre({ chapitre }: { chapitre: ChapitreIndex }) {
  const p = useProgression();
  const duree = useMemo(() => dureeApercu([chapitre]), [chapitre]);
  if (duree === null) return null;
  const derniere = derniereNote(p.controles, chapitre.cle);
  return (
    <section className="bloc controle-acces" aria-labelledby="titre-mini-controle">
      <h2 id="titre-mini-controle" className="bloc-titre">
        Mini-contrôle
      </h2>
      <p>
        {chapitre.controle.length > 0
          ? 'Des QCM, des questions courtes et des questions rédigées, notés sur 20 et corrigés à la fin, comme en classe.'
          : chapitre.cartes.length > 0
            ? 'Des QCM et des questions courtes, notés sur 20 et corrigés à la fin, comme en classe.'
            : 'Des QCM notés sur 20 et corrigés à la fin, comme en classe.'}{' '}
        <span className="discret">Environ {duree} min.</span>
      </p>
      <p className="petit discret">
        {derniere
          ? `Dernière note : ${texteNote(derniere)}, le ${formaterDate(jourVersIso(derniere.jour), true)}.`
          : 'Pas encore de note : la première s’affichera ici.'}
      </p>
      <Link to={`/controle?chapitre=${encodeURIComponent(chapitre.cle)}`} className="bouton bouton-secondaire bouton-large">
        <ClipboardCheck size={20} aria-hidden="true" />
        Faire un mini-contrôle
      </Link>
    </section>
  );
}

/** Page matière : un contrôle sur toute la matière ou les chapitres de son choix. */
export function LienControleMatiere({ m, chapitres }: { m: MatiereIndex; chapitres: ChapitreIndex[] }) {
  const p = useProgression();
  const possibles = chapitres.filter((c) => c.questions.length + c.controle.length > 0);
  if (possibles.length === 0) return null;
  const derniere = derniereNote(p.controles, `matiere:${m.id}`);
  return (
    <Link to={`/controle?matiere=${encodeURIComponent(m.id)}`} className="bloc bloc-lien controle-lien-matiere">
      <span className="pastille-icone" aria-hidden="true">
        <ClipboardCheck size={22} className="controle-lien-icone" />
      </span>
      <span className="bloc-lien-textes">
        <span className="bloc-lien-titre">Mini-contrôle de la matière</span>
        <span className="petit discret">
          Noté sur 20, sur toute la matière ou les chapitres de ton choix
          {derniere ? ` · dernière note : ${texteNote(derniere)}` : ''}
        </span>
      </span>
      <ChevronRight size={20} aria-hidden="true" className="discret" />
    </Link>
  );
}

/** Écran Réviser : une pastille par matière, avec la dernière note. */
export function BlocControleReviser({ niveau }: { niveau: FiltreNiveau }) {
  const p = useProgression();
  const matieres = index.matieres.filter((m) => chapitresDe(m.id, niveau).some((c) => c.questions.length + c.controle.length > 0));
  return (
    <section className="bloc reviser-controle" aria-labelledby="titre-reviser-controle">
      <h2 id="titre-reviser-controle" className="bloc-titre">
        Mini-contrôle
      </h2>
      {matieres.length === 0 ? (
        <p className="discret">Aucun quiz pour ce niveau pour l’instant : les mini-contrôles arrivent avec les cours.</p>
      ) : (
        <>
          <p>
            Un contrôle noté sur 20, sur une matière entière ou les chapitres de ton choix, que tu corriges à la fin. Choisis la
            matière :
          </p>
          <ul className="controle-pastilles">
            {matieres.map((m) => {
              const derniere = derniereNote(p.controles, `matiere:${m.id}`);
              return (
                <li key={m.id}>
                  <Link
                    to={`/controle?matiere=${encodeURIComponent(m.id)}`}
                    className="controle-pastille avec-matiere"
                    style={styleMatiere(m)}
                  >
                    <IconeMatiere nom={m.icone} taille={18} />
                    <span>{m.nom}</span>
                    {derniere && (
                      <span className="controle-pastille-note">
                        <span className="visuellement-cache">dernière note : </span>
                        {texteNote(derniere)}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

const NOTES_AFFICHEES = 6;

/** Écran Progrès : les dernières notes, avec un lien pour refaire le même contrôle. */
export function NotesControles({ niveau }: { niveau: FiltreNiveau }) {
  const p = useProgression();
  const notes = notesRecentes(p.controles, NOTES_AFFICHEES, (n) =>
    niveau === 'tout' ? true : n.chapitres.some((k) => trouverChapitre(k)?.niveau === niveau),
  );
  const moyenne =
    notes.length > 1 ? Math.round((notes.reduce((s, n) => s + noteSur20(n.points, n.total), 0) / notes.length) * 2) / 2 : null;
  return (
    <section className="bloc progres-controles" aria-labelledby="titre-notes-controles">
      <h2 id="titre-notes-controles" className="bloc-titre">
        Mini-contrôles
      </h2>
      {notes.length === 0 ? (
        <p className="discret">
          Pas encore de note. Un mini-contrôle se lance depuis l’onglet Quiz d’un chapitre, la page d’une matière ou
          l’écran Réviser.
        </p>
      ) : (
        <>
          {moyenne !== null && (
            <p className="petit discret">
              Moyenne de {notes.length === NOTES_AFFICHEES ? `tes ${NOTES_AFFICHEES} dernières notes` : 'ces notes'} :{' '}
              {formaterNote(moyenne)} / 20.
            </p>
          )}
          <ul className="controle-notes">
            {notes.map((n, i) => {
              const m = trouverMatiere(n.cle.startsWith('matiere:') ? n.cle.slice(8) : trouverChapitre(n.chapitres[0])?.matiere);
              return (
                <li key={`${n.jour}-${i}`}>
                  <Link to={adresseControle(n.cle, n.chapitres)} className="controle-note-ligne avec-matiere" style={styleMatiere(m)}>
                    <IconeMatiere nom={m?.icone ?? ''} taille={20} />
                    <span className="controle-note-textes">
                      <span className="controle-note-titre">{libelleSelection(n.cle, n.chapitres)}</span>
                      <span className="petit discret">{formaterDate(jourVersIso(n.jour), true)}</span>
                    </span>
                    <span className={`controle-note-badge${noteSur20(n.points, n.total) < 10 ? ' controle-note-faible' : ''}`}>
                      {texteNote(n)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
