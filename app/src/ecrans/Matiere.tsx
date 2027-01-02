// Page d'une matière (cahier des charges, section 10).
import { Link, useParams } from 'react-router';
import { ChevronRight, FileText, Inbox, Layers, ListChecks, Workflow } from 'lucide-react';
import { chapitresDe, trouverMatiere, urlChapitre } from '../contenu';
import { EnTete } from '../composants/EnTete';
import { Anneau, EtatVide } from '../composants/Elements';
import { IconeMatiere } from '../composants/IconeMatiere';
import { sousTitreChapitre } from '../composants/MentionOrigine';
import { LienControleMatiere } from '../composants/MiniControle';
import { maitrise } from '../etat/calculs';
import { useProgression } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { NOMS_NIVEAUX, type ChapitreIndex, type Niveau } from '../partage/types';
import { pluriel } from '../partage/texte';
import { moyenneQuiz } from './quiz-scores';
import { Introuvable } from './Introuvable';

export function LigneChapitre({ c }: { c: ChapitreIndex }) {
  const p = useProgression();
  const valeur = maitrise(
    c.cartes.map((k) => k.id),
    p.cartes,
  );
  const contenu = [
    c.onglets.fiche ? 'fiche' : null,
    c.onglets.schemas > 0 ? pluriel(c.onglets.schemas, 'schéma') : null,
    c.onglets.cartes > 0 ? pluriel(c.onglets.cartes, 'carte') : null,
    c.onglets.quiz > 0 ? 'quiz' : null,
  ].filter(Boolean);
  return (
    <li>
      <Link to={urlChapitre(c)} className="ligne-chapitre">
        <Anneau valeur={valeur} libelle={valeur === null ? 'Pas de cartes' : `Maîtrise ${valeur} %`} />
        <span className="ligne-chapitre-textes">
          <span className="ligne-chapitre-titre">{c.titre}</span>
          <span className="petit discret">{sousTitreChapitre(c)}</span>
          <span className="ligne-chapitre-icones petit discret">
            {c.onglets.fiche && <FileText size={16} aria-hidden="true" />}
            {c.onglets.schemas > 0 && <Workflow size={16} aria-hidden="true" />}
            {c.onglets.cartes > 0 && (
              <span className="icone-nombre">
                <Layers size={16} aria-hidden="true" />
                {c.onglets.cartes}
              </span>
            )}
            {c.onglets.quiz > 0 && <ListChecks size={16} aria-hidden="true" />}
            <span className="visuellement-cache">
              {contenu.length ? `Contient : ${contenu.join(', ')}.` : 'Rien de généré pour l’instant.'}
            </span>
          </span>
        </span>
        {c.aVerifier > 0 && (
          <span className="point-attention" title={`${pluriel(c.aVerifier, 'passage')} à vérifier`}>
            <span className="visuellement-cache">{pluriel(c.aVerifier, 'passage')} à vérifier</span>
          </span>
        )}
        <ChevronRight size={20} aria-hidden="true" className="discret" />
      </Link>
    </li>
  );
}

export function Matiere() {
  const { matiere: id } = useParams();
  const p = useProgression();
  const m = trouverMatiere(id);
  if (!m) return <Introuvable quoi="Cette matière" />;

  const niveau = p.reglages.niveau;
  const chapitres = chapitresDe(m.id, niveau);
  const ids = chapitres.flatMap((c) => c.cartes.map((k) => k.id));
  const nbQuestions = chapitres.reduce((s, c) => s + c.onglets.quiz, 0);
  const valeur = maitrise(ids, p.cartes);
  const moyenne = moyenneQuiz(p.quiz, [...chapitres.map((c) => c.cle), `matiere:${m.id}`]);
  const groupes = (['premiere', 'terminale'] as Niveau[])
    .map((n) => ({ niveau: n, chapitres: chapitres.filter((c) => c.niveau === n) }))
    .filter((g) => g.chapitres.length > 0);
  const autresNiveaux = niveau !== 'tout' && chapitresDe(m.id, 'tout').length > chapitres.length;

  return (
    <div className="page-matiere avec-matiere" style={styleMatiere(m)}>
      <EnTete
        className="en-tete-matiere"
        parent="/"
        filigrane={<IconeMatiere nom={m.icone} taille={140} />}
        titre={
          <span className="titre-avec-icone">
            <IconeMatiere nom={m.icone} taille={26} />
            {m.nom}
          </span>
        }
      />
      <div className="page">
        <dl className="chiffres">
          <div>
            <dt>Chapitres</dt>
            <dd>{chapitres.length}</dd>
          </div>
          <div>
            <dt>Cartes</dt>
            <dd>{ids.length}</dd>
          </div>
          <div>
            <dt>Maîtrise</dt>
            <dd>{valeur === null ? '—' : `${valeur} %`}</dd>
          </div>
          <div>
            <dt>Quiz</dt>
            <dd>{moyenne === null ? '—' : `${moyenne} %`}</dd>
          </div>
        </dl>
        <div className="actions-matiere">
          {ids.length > 0 ? (
            <Link to={`/session?matiere=${m.id}`} className="bouton bouton-principal bouton-matiere">
              <Layers size={20} aria-hidden="true" />
              Réviser les cartes de la matière
            </Link>
          ) : (
            <span className="bouton bouton-principal bouton-matiere bouton-inactif" aria-disabled="true">
              Réviser les cartes de la matière
            </span>
          )}
          {nbQuestions > 0 ? (
            <Link to={`/quiz?matiere=${m.id}`} className="bouton bouton-secondaire">
              <ListChecks size={20} aria-hidden="true" />
              Quiz de la matière
            </Link>
          ) : (
            <span className="bouton bouton-secondaire bouton-inactif" aria-disabled="true">
              Quiz de la matière
            </span>
          )}
        </div>
        <LienControleMatiere m={m} chapitres={chapitres} />

        {groupes.length === 0 ? (
          <EtatVide Icone={Inbox} titre="Pas encore de chapitre ici">
            {autresNiveaux ? (
              <p>
                Cette matière a des chapitres dans l’autre niveau : choisis « Tout » ou l’autre niveau sur
                l’accueil.
              </p>
            ) : (
              <p>
                Dépose les photos d’un cours de {m.nom.toLowerCase()} dans <code>inbox/</code>, puis lance{' '}
                <code>/ajouter-cours</code> dans Claude Code.
              </p>
            )}
          </EtatVide>
        ) : (
          groupes.map((g) => (
            <section key={g.niveau} aria-labelledby={`niveau-${g.niveau}`}>
              <h2 id={`niveau-${g.niveau}`} className="intertitre">
                {NOMS_NIVEAUX[g.niveau]}
              </h2>
              <ul className="liste-chapitres bloc">
                {g.chapitres.map((c) => (
                  <LigneChapitre key={c.cle} c={c} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
