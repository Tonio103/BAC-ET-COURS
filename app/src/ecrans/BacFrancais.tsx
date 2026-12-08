// Bac de français : textes du récapitulatif (avec l'état choisi par l'élève), tirage au sort,
// chronomètre, œuvres avec leur résumé tiré de la fiche, méthodes des cours.
// Les textes et les œuvres sont recopiés du récapitulatif de l'élève (contenu/bac/francais.json).
import { lazy, Suspense, use, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, ChevronRight, Circle, CircleCheck, CircleDot, FileText, Images, Shuffle } from 'lucide-react';
import { chargerBac, index, trouverChapitre, trouverMatiere, urlChapitre } from '../contenu';
import { LimiteChargement, SectionMethodes, urlPartie, useFeuilleFormules } from '../composants/BacCommun';
import { Chrono } from '../composants/Chrono';
import { BarreMaitrise, Chargement, EtatVide, Interrupteur, Segments } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { Feuille } from '../composants/Feuille';
import { useAnnonce } from '../composants/Annonce';
import { compterTextes, ETATS_TEXTE, etatTexte, grouperTextes, NOMS_ETATS, tirerTexte, type EtatTexte } from '../etat/bac';
import { lireProgression, modifierStatutTexte, useProgression } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { entierDeParametre, useParametresFenetre } from '../outils/navigation';
import type { BacFrancais as DonneesFrancais, OeuvreBac, TexteBac } from '../partage/types';
import { pluriel } from '../partage/texte';

const Visionneuse = lazy(() => import('../composants/Visionneuse'));

const ICONES_ETATS = { 'a-travailler': Circle, 'en-cours': CircleDot, maitrise: CircleCheck } as const;

function PastilleEtat({ etat }: { etat: EtatTexte }) {
  const Icone = ICONES_ETATS[etat];
  return (
    <span className={`bac-etat bac-etat-${etat}`}>
      <Icone size={16} aria-hidden="true" />
      {NOMS_ETATS[etat]}
    </span>
  );
}

/** « Auteur, Œuvre » en HTML (les deux viennent du récapitulatif, déjà rendus au build). */
function auteurEtOeuvre(t: Pick<TexteBac, 'auteur' | 'oeuvre'>): string | null {
  const parties = [t.auteur, t.oeuvre].filter((p): p is string => Boolean(p));
  return parties.length ? parties.join(', ') : null;
}

function LigneTexte({ t, etat, onOuvrir }: { t: TexteBac; etat: EtatTexte; onOuvrir: () => void }) {
  const sousTitre = auteurEtOeuvre(t);
  return (
    <li>
      <button type="button" className="bac-ligne-texte" onClick={onOuvrir}>
        <span className="bac-numero" aria-hidden="true">
          {t.numero}
        </span>
        <span className="bac-ligne-textes">
          <span className="visuellement-cache">Texte n° {t.numero} : </span>
          <span className="bac-ligne-titre" dangerouslySetInnerHTML={{ __html: t.titre }} />
          {sousTitre && <span className="petit discret" dangerouslySetInnerHTML={{ __html: sousTitre }} />}
          <PastilleEtat etat={etat} />
        </span>
        <ChevronRight size={20} aria-hidden="true" className="discret" />
      </button>
    </li>
  );
}

/** Fiche d'un texte : où en est l'élève, liens vers le cours, chronomètre ; en mode tirage, « Tirer un autre texte ». */
function FeuilleTexte({
  t,
  tirage,
  onFermer,
  onTirerAutre,
  sansMaitrises,
  onSansMaitrises,
}: {
  t: TexteBac;
  tirage: boolean;
  onFermer: () => void;
  onTirerAutre: () => void;
  sansMaitrises: boolean;
  onSansMaitrises: (v: boolean) => void;
}) {
  const p = useProgression();
  const annoncer = useAnnonce();
  const etat = etatTexte(t.id, p.bac.textes);
  const sousTitre = auteurEtOeuvre(t);
  const c = t.chapitre ? trouverChapitre(t.chapitre) : undefined;
  const lienCours = t.chapitre ? urlPartie(t.chapitre, 'cours', t.section) : null;
  const contexte = [t.objetEtude, t.parcours].filter(Boolean).join(' · ');
  return (
    <Feuille titre={tirage ? 'Texte tiré au sort' : `Texte n° ${t.numero}`} onFermer={onFermer} className="feuille-texte-bac">
      <div className="bac-feuille-texte" aria-live={tirage ? 'polite' : undefined}>
        {tirage && <p className="bac-feuille-numero">Texte n° {t.numero}</p>}
        <p className="bac-feuille-titre" dangerouslySetInnerHTML={{ __html: t.titre }} />
        {sousTitre && <p className="discret" dangerouslySetInnerHTML={{ __html: sousTitre }} />}
        {contexte && <p className="petit discret">{contexte}</p>}
      </div>
      <div className="bac-feuille-bloc">
        <p className="reglage-nom">Où en es-tu ?</p>
        <Segments
          libelle="Où en es-tu sur ce texte ?"
          options={ETATS_TEXTE}
          valeur={etat}
          onChange={(v) => {
            modifierStatutTexte(t.id, v === 'a-travailler' ? null : v);
            annoncer(`Texte n° ${t.numero} : ${NOMS_ETATS[v].toLowerCase()}`);
          }}
        />
      </div>
      <div className="bac-feuille-bloc bac-feuille-liens">
        {c && lienCours ? (
          <>
            <Link to={lienCours} className="bouton bouton-secondaire">
              <BookOpen size={18} aria-hidden="true" />
              {t.titreSection ? 'Ouvrir l’explication dans le cours' : 'Ouvrir le cours'}
            </Link>
            {c.onglets.fiche && (
              <Link to={urlChapitre(c, 'fiche')} className="bouton bouton-secondaire">
                <FileText size={18} aria-hidden="true" />
                Fiche du chapitre
              </Link>
            )}
          </>
        ) : (
          <p className="petit discret">
            Ce texte n’est pas encore relié à un cours : il le sera quand le cours où il est étudié aura été ajouté.
          </p>
        )}
      </div>
      <div className="bac-feuille-bloc">
        <p className="reglage-nom">Chronomètre</p>
        <Chrono key={t.id} titre={`Chronomètre, texte n° ${t.numero}`} />
      </div>
      {tirage && (
        <div className="bac-feuille-bloc bac-feuille-tirage">
          <button type="button" className="bouton bouton-principal bouton-large" onClick={onTirerAutre}>
            <Shuffle size={18} aria-hidden="true" />
            Tirer un autre texte
          </button>
          <Interrupteur libelle="Laisser de côté les textes maîtrisés" actif={sansMaitrises} onChange={onSansMaitrises} />
        </div>
      )}
    </Feuille>
  );
}

function Oeuvre({ o }: { o: OeuvreBac }) {
  const lienFiche = o.chapitre && o.resume && !o.resume.horsCours ? urlPartie(o.chapitre, 'fiche', o.resume.ancre) : null;
  const c = o.chapitre ? trouverChapitre(o.chapitre) : undefined;
  const contexte = [o.nature, o.objetEtude, o.parcours].filter(Boolean).join(' · ');
  return (
    <li className="bloc bac-oeuvre">
      <h3 className="bac-oeuvre-titre" dangerouslySetInnerHTML={{ __html: o.titre }} />
      {o.auteur && <p className="discret" dangerouslySetInnerHTML={{ __html: o.auteur }} />}
      {contexte && <p className="petit discret">{contexte}</p>}
      {o.resume ? (
        <div className="contenu-html bac-resume" dangerouslySetInnerHTML={{ __html: o.resume.html }} />
      ) : (
        <p className="petit discret bac-resume-absent">Pas de résumé dans tes cours pour l’instant.</p>
      )}
      {(lienFiche || c) && (
        <Link to={lienFiche ?? urlChapitre(c!, 'fiche')} className="lien-discret petit">
          Voir la fiche du chapitre
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </li>
  );
}

function ContenuFrancais() {
  const bac = use(chargerBac());
  useFeuilleFormules(bac);
  const fr = bac.francais as DonneesFrancais;
  const p = useProgression();
  const annoncer = useAnnonce();
  const { params, ouvrir, remplacer, fermer } = useParametresFenetre();
  const [sansMaitrises, setSansMaitrises] = useState(false);

  const compte = compterTextes(
    fr.textes.map((t) => t.id),
    p.bac.textes,
  );
  const groupes = grouperTextes(fr.textes);
  const idOuvert = params.get('texte');
  const idTire = params.get('tirage');
  const texteOuvert = fr.textes.find((t) => t.id === (idTire ?? idOuvert));
  const photo = entierDeParametre(params.get('photo'));

  const tirer = (precedent: string | null) => {
    const t = tirerTexte(fr.textes, lireProgression().bac.textes, { sansMaitrises, precedent });
    if (!t) return;
    if (precedent) remplacer('tirage', t.id);
    else ouvrir('tirage', t.id, ['texte']);
    if (precedent) annoncer(`Texte n° ${t.numero} tiré au sort`);
  };

  return (
    <>
      {fr.textes.length > 0 && (
        <>
          <dl className="chiffres">
            <div>
              <dt>Textes</dt>
              <dd>{compte.total}</dd>
            </div>
            <div>
              <dt>Maîtrisés</dt>
              <dd>{compte.maitrises}</dd>
            </div>
            <div>
              <dt>En cours</dt>
              <dd>{compte.enCours}</dd>
            </div>
            <div>
              <dt>Œuvres</dt>
              <dd>{fr.oeuvres.length}</dd>
            </div>
          </dl>
          <BarreMaitrise
            valeur={Math.round((compte.maitrises / compte.total) * 100)}
            libelle={`Textes maîtrisés : ${compte.maitrises} sur ${compte.total}`}
          />
          <button type="button" className="bouton bouton-principal bouton-large bac-tirer" onClick={() => tirer(null)}>
            <Shuffle size={18} aria-hidden="true" />
            Tirer un texte au hasard
          </button>
        </>
      )}

      <section aria-labelledby="titre-textes">
        <h2 id="titre-textes" className="intertitre">
          Textes du récapitulatif
        </h2>
        {fr.textes.length === 0 ? (
          <p className="discret">Aucun texte pour l’instant : ils seront recopiés de ton récapitulatif.</p>
        ) : (
          <>
            <p className="petit discret bac-aide">
              Touche un texte pour noter où tu en es, ouvrir son explication dans le cours ou t’entraîner avec le
              chronomètre.
            </p>
            {groupes.map((g, i) => (
              <div key={g.objetEtude ?? `sans-objet-${i}`} className="bac-groupe">
                {(g.objetEtude || groupes.length > 1) && (
                  <h3 className="bac-groupe-titre">
                    {g.objetEtude ?? 'Autres textes'}
                    {g.parcours && <span className="bac-groupe-parcours">{g.parcours}</span>}
                  </h3>
                )}
                <ul className="bloc bac-textes">
                  {g.textes.map((t) => (
                    <LigneTexte key={t.id} t={t} etat={etatTexte(t.id, p.bac.textes)} onOuvrir={() => ouvrir('texte', t.id)} />
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </section>

      <section aria-labelledby="titre-oeuvres">
        <h2 id="titre-oeuvres" className="intertitre">
          Œuvres
        </h2>
        {fr.oeuvres.length === 0 ? (
          <p className="discret">Aucune œuvre pour l’instant : elles seront recopiées de ton récapitulatif.</p>
        ) : (
          <ul className="bac-oeuvres">
            {fr.oeuvres.map((o) => (
              <Oeuvre key={o.id} o={o} />
            ))}
          </ul>
        )}
      </section>

      <SectionMethodes methodes={fr.methodes} vide="Les encadrés « Méthode » de tes cours de français apparaîtront ici." />

      {fr.photos.length > 0 && (
        <section aria-labelledby="titre-recapitulatif" className="bac-origine">
          <h2 id="titre-recapitulatif" className="intertitre">
            Récapitulatif d’origine
          </h2>
          <button type="button" className="bouton bouton-secondaire" onClick={() => ouvrir('photo', '0')}>
            <Images size={18} aria-hidden="true" />
            {fr.photos.length > 1 ? `Voir les ${fr.photos.length} photos` : 'Voir la photo'}
          </button>
        </section>
      )}

      {texteOuvert && (
        <FeuilleTexte
          t={texteOuvert}
          tirage={idTire !== null}
          onFermer={() => fermer('texte', 'tirage')}
          onTirerAutre={() => tirer(texteOuvert.id)}
          sansMaitrises={sansMaitrises}
          onSansMaitrises={setSansMaitrises}
        />
      )}
      {photo !== null && fr.photos.length > 0 && (
        <Suspense fallback={null}>
          <Visionneuse
            photos={fr.photos}
            index={Math.min(photo, fr.photos.length - 1)}
            onChanger={(i) => remplacer('photo', String(i))}
            onFermer={() => fermer('photo')}
          />
        </Suspense>
      )}
    </>
  );
}

function FrancaisAbsent() {
  return (
    <EtatVide Icone={BookOpen} titre="Ton récapitulatif n’est pas encore là">
      <p>
        Pour remplir cette page, dépose dans <code>inbox/</code> la photo ou le PDF de ton récapitulatif (la liste des
        textes et des œuvres donnée par ton professeur de français), avec tes cours de français, puis lance{' '}
        <code>/ajouter-cours</code> dans Claude Code.
      </p>
      <p>Tu trouveras ici :</p>
      <ul>
        <li>chaque texte, avec un lien vers son explication dans ton cours et où tu en es ;</li>
        <li>un tirage au sort et un chronomètre pour t’entraîner à l’oral ;</li>
        <li>les œuvres, avec le résumé qui figure dans tes fiches ;</li>
        <li>les méthodes de tes cours.</li>
      </ul>
    </EtatVide>
  );
}

export function BacFrancais() {
  const fr = index.bac.francais;
  const m = trouverMatiere(fr?.matiere);
  const nbTextes = fr?.textes.length ?? 0;
  return (
    <div className="avec-matiere" style={styleMatiere(m)}>
      <EnTete
        titre="Bac de français"
        sousTitre={fr ? [nbTextes ? pluriel(nbTextes, 'texte') : null, fr.oeuvres ? pluriel(fr.oeuvres, 'œuvre') : null].filter(Boolean).join(' · ') || undefined : undefined}
        parent="/bac"
      />
      <div className="page bac">
        {fr ? (
          <LimiteChargement>
            <Suspense fallback={<Chargement />}>
              <ContenuFrancais />
            </Suspense>
          </LimiteChargement>
        ) : (
          <FrancaisAbsent />
        )}
      </div>
    </div>
  );
}
