// Onglet Cours : sommaire repliable, passages mal lus surlignés et reliés à leur photo,
// arrivée sur une partie précise (« Voir dans le cours ») avec surlignage temporaire.
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';
import { Highlighter, Images, TriangleExclamationPoint } from 'lucide-react';
import { index } from '../../contenu';
import { Feuille } from '../../composants/Feuille';
import { BoutonSommaire, RepriseLecture, useSuiviLecture } from '../../composants/Lecture';
import { Schema } from '../../composants/Schema';
import { useIndicesDefilement } from '../../outils/defilement';
import { entierDeParametre, useParametresFenetre } from '../../outils/navigation';
import { termesASurligner } from '../../outils/recherche';
import { elementsDePartie, montrerMarque, surligner } from '../../outils/surligner';
import type { ChapitreDetail, ChapitreIndex, MatiereIndex } from '../../partage/types';
import { pluriel } from '../../partage/texte';

const SchemaPleinEcran = lazy(() => import('../../composants/SchemaPleinEcran'));

/** Schéma redessiné dans le cours : la <figure> préparée au build et le code Mermaid qu'elle contient. */
interface SchemaDuCours {
  figure: HTMLElement;
  code: string;
}

/** Fait défiler jusqu'à un élément et le surligne une à deux secondes. */
export function montrer(element: Element) {
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
  element.classList.remove('surligne');
  void (element as HTMLElement).offsetWidth; // relance l'animation
  element.classList.add('surligne');
  window.setTimeout(() => element.classList.remove('surligne'), 2200);
}

export function OngletCours({ detail, chapitre, matiere }: { detail: ChapitreDetail; chapitre: ChapitreIndex; matiere: MatiereIndex }) {
  const cours = detail.cours!;
  const zone = useRef<HTMLDivElement>(null);
  const sommaire = useRef<HTMLDetailsElement>(null);
  const [schemas, setSchemas] = useState<SchemaDuCours[]>([]);
  const fichier = `contenu/${chapitre.cle}/cours.md`;
  const location = useLocation();
  const { params, ouvrir, fermer } = useParametresFenetre();
  const plein = entierDeParametre(params.get('schema'));
  const marqueurDemande = params.get('marqueur');
  const motsCherches = params.get('surligner');
  const passage = entierDeParametre(params.get('passage'));
  const infoPassage =
    passage === null ? undefined : index.aVerifier.find((p) => p.cle === chapitre.cle && p.numero === passage);
  const indexPhoto = (nom: string | null) => (nom ? chapitre.photos.findIndex((p) => p.nom === nom) : -1);
  // Arrivée sur un endroit précis (carte, quiz, recherche, passage à vérifier) : pas de « Reprendre ta lecture ».
  const arriveeCiblee = Boolean(location.hash || marqueurDemande || motsCherches || passage !== null || plein !== null);

  useIndicesDefilement(zone, cours.html);
  useSuiviLecture(zone, chapitre.cle, 'cours');

  // Arrivée avec #ancre (depuis une carte, un quiz, la recherche) ou ?marqueur=N (liste à vérifier).
  useEffect(() => {
    const racine = zone.current;
    if (!racine) return;
    let cible: Element | null = null;
    if (location.hash) cible = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    else if (marqueurDemande) cible = racine.querySelector(`mark[data-marqueur="${CSS.escape(marqueurDemande)}"]`);
    if (!cible) return;
    const attente = window.setTimeout(() => montrer(cible), 60);
    return () => window.clearTimeout(attente);
  }, [location.hash, marqueurDemande]);

  // Arrivée depuis la recherche : les mots trouvés sont surlignés dans la partie ouverte.
  useEffect(() => {
    const racine = zone.current;
    if (!racine || !motsCherches) return;
    const ancre = location.hash ? decodeURIComponent(location.hash.slice(1)) : null;
    const { marques, retirer } = surligner(elementsDePartie(racine, ancre), termesASurligner(motsCherches));
    // Sans ancre (texte d'avant le premier titre), on va au premier mot trouvé.
    const attente = ancre === null && marques[0] ? window.setTimeout(() => montrerMarque(marques[0]), 60) : 0;
    return () => {
      window.clearTimeout(attente);
      retirer();
    };
  }, [location.hash, motsCherches, cours.html]);

  // Les schémas du cours sont dessinés dans les <figure> du HTML (le code Mermaid est dedans).
  useLayoutEffect(() => {
    const figures = zone.current?.querySelectorAll<HTMLElement>('figure.schema-cours') ?? [];
    setSchemas(
      Array.from(figures, (figure) => {
        figure.classList.add('schema-actif');
        return { figure, code: figure.querySelector('code')?.textContent ?? '' };
      }),
    );
  }, [cours.html]);

  const activerPassage = (cible: EventTarget | null) => {
    const mark = (cible as HTMLElement | null)?.closest?.('mark.a-verifier');
    if (mark instanceof HTMLElement && mark.dataset.marqueur) ouvrir('passage', mark.dataset.marqueur);
  };

  const photo = infoPassage ? indexPhoto(infoPassage.photo) : -1;

  return (
    <div className="onglet-cours">
      <div className="cours-outils">
        <RepriseLecture key={chapitre.cle} chapitre={chapitre.cle} onglet="cours" actif={!arriveeCiblee} onAller={montrer} />
        {cours.sommaire.length > 1 && (
          <details ref={sommaire} className="sommaire bloc">
            <summary>Sommaire</summary>
            <ol>
              {cours.sommaire.map((e) => (
                <li key={e.ancre} className={`sommaire-niveau-${e.niveau}`}>
                  <a
                    href={`#${e.ancre}`}
                    onClick={(ev) => {
                      ev.preventDefault();
                      const cible = document.getElementById(e.ancre);
                      if (cible) montrer(cible);
                    }}
                  >
                    {e.titre}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}
        <div className="cours-boutons">
          {chapitre.photos.length > 0 && (
            <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={() => ouvrir('photo', '0')}>
              <Images size={18} aria-hidden="true" />
              {chapitre.photos.length === 1 ? 'La photo d’origine' : `Les ${chapitre.photos.length} photos d’origine`}
            </button>
          )}
          {chapitre.aVerifier > 0 && (
            <p className="petit discret cours-a-verifier">
              <TriangleExclamationPoint size={16} aria-hidden="true" />
              {pluriel(chapitre.aVerifier, 'passage')} surligné{chapitre.aVerifier > 1 ? 's' : ''} à vérifier
            </p>
          )}
          {cours.html.includes('class="stabilo"') && (
            <p className="petit discret cours-stabilo">
              <Highlighter size={16} aria-hidden="true" />
              Mots importants surlignés par Claude, pas par ton prof
            </p>
          )}
        </div>
      </div>
      <article
        ref={zone}
        className="bloc contenu-html cours"
        onClick={(e) => activerPassage(e.target)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).matches('mark.a-verifier')) {
            e.preventDefault();
            activerPassage(e.target);
          }
        }}
        dangerouslySetInnerHTML={{ __html: cours.html }}
      />
      {cours.sommaire.length > 1 && <BoutonSommaire sommaire={sommaire} />}
      {schemas.map((s, i) =>
        createPortal(
          <Schema
            code={s.code}
            titre={`Schéma ${i + 1} du cours`}
            couleurs={matiere.couleurs}
            fichier={fichier}
            onAgrandir={() => ouvrir('schema', String(i))}
          />,
          s.figure,
          `schema-${i}`,
        ),
      )}
      {plein !== null && schemas[plein] && (
        <Suspense fallback={null}>
          <SchemaPleinEcran
            code={schemas[plein].code}
            titre={`Schéma ${plein + 1} du cours`}
            couleurs={matiere.couleurs}
            fichier={fichier}
            onFermer={() => fermer('schema')}
          />
        </Suspense>
      )}
      {passage !== null && (
        <Feuille titre="Passage mal lu à la transcription" onFermer={() => fermer('passage')}>
          {infoPassage ? (
            <>
              <p>
                <mark className="a-verifier">{infoPassage.marqueur}</mark>
              </p>
              <p className="discret">
                {infoPassage.marqueur.startsWith('[incertain')
                  ? 'Deux lectures étaient possibles : vérifie sur la photo laquelle est la bonne.'
                  : 'Ce mot ou ce passage n’a pas pu être lu sur la photo.'}
              </p>
              {infoPassage.titreSection && <p className="petit discret">Partie : {infoPassage.titreSection}</p>}
              {photo >= 0 ? (
                <button
                  type="button"
                  className="bouton bouton-principal bouton-large"
                  onClick={() => ouvrir('photo', String(photo), ['passage'])}
                >
                  <Images size={20} aria-hidden="true" />
                  Voir la photo ({chapitre.photos[photo].nom})
                </button>
              ) : chapitre.photos.length > 0 ? (
                <button
                  type="button"
                  className="bouton bouton-secondaire bouton-large"
                  onClick={() => ouvrir('photo', '0', ['passage'])}
                >
                  Voir les photos d’origine
                </button>
              ) : null}
            </>
          ) : (
            <p>Ce passage n’existe plus : le cours a peut-être été corrigé.</p>
          )}
        </Feuille>
      )}
    </div>
  );
}
