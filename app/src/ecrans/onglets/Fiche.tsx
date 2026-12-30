// Onglet Fiche : parties en blocs, « Cacher les définitions », bloc hors cours bien distinct, impression A4.
import { Highlighter } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { Interrupteur } from '../../composants/Elements';
import { RepriseLecture, useSuiviLecture } from '../../composants/Lecture';
import { useIndicesDefilement } from '../../outils/defilement';
import { termesASurligner } from '../../outils/recherche';
import { montrerMarque, surligner } from '../../outils/surligner';
import type { ChapitreDetail } from '../../partage/types';
import { montrer } from './Cours';

/** Nom du bouton qui remplace une définition cachée ; commence par le texte affiché (« Voir la définition »). */
function libelleCache(definition: HTMLElement): string {
  const terme = definition.previousElementSibling?.textContent?.replace(/\s*:\s*$/, '').trim();
  return terme ? `Voir la définition : ${terme}` : 'Voir la définition';
}

export function OngletFiche({ detail, titre }: { detail: ChapitreDetail; titre: string }) {
  const fiche = detail.fiche!;
  const [cacher, setCacher] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const [params, setParams] = useSearchParams();
  const aDesDefinitions = fiche.parties.some((p) => p.html.includes('class="definition"'));
  const aDuStabilo = [fiche.intro ?? '', ...fiche.parties.map((p) => p.html)].some((html) => html.includes('class="stabilo"'));
  const location = useLocation();
  const motsCherches = params.get('surligner');
  const arriveeCiblee = Boolean(location.hash || motsCherches || params.get('imprimer'));

  useIndicesDefilement(zone, fiche);
  useSuiviLecture(zone, detail.cle, 'fiche');

  // Arrivée sur une partie (#ancre, depuis la recherche) : défilement, surlignage de la partie et des mots trouvés.
  useEffect(() => {
    const racine = zone.current;
    if (!racine) return;
    const ancre = location.hash ? decodeURIComponent(location.hash.slice(1)) : null;
    const partie = ancre ? document.getElementById(ancre) : null;
    const cible = partie ?? (ancre === null ? racine.querySelector('.fiche-intro') : null);
    if (!cible) return;
    const { marques, retirer } = surligner([cible], termesASurligner(motsCherches));
    const attente = window.setTimeout(() => {
      if (partie) montrer(partie);
      else if (marques[0]) montrerMarque(marques[0]);
    }, 60);
    return () => {
      window.clearTimeout(attente);
      retirer();
    };
  }, [location.hash, motsCherches]);

  // Mode « cacher » : chaque définition devient un bouton accessible au clavier.
  useEffect(() => {
    const definitions = zone.current?.querySelectorAll<HTMLElement>('.definition') ?? [];
    for (const d of definitions) {
      d.classList.remove('revelee');
      if (cacher) {
        d.setAttribute('role', 'button');
        d.setAttribute('tabindex', '0');
        d.setAttribute('aria-label', libelleCache(d));
      } else {
        d.removeAttribute('role');
        d.removeAttribute('tabindex');
        d.removeAttribute('aria-label');
      }
    }
  }, [cacher]);

  // « Imprimer la fiche » depuis le menu du chapitre.
  useEffect(() => {
    if (params.get('imprimer') !== '1') return;
    const suite = new URLSearchParams(params);
    suite.delete('imprimer');
    setParams(suite, { replace: true, preventScrollReset: true });
    const attente = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(attente);
  }, [params, setParams]);

  const reveler = (cible: EventTarget | null) => {
    if (!cacher) return;
    const d = (cible as HTMLElement | null)?.closest?.('.definition');
    if (!d || d.classList.contains('revelee')) return;
    d.classList.add('revelee');
    d.removeAttribute('role');
    d.removeAttribute('aria-label');
    d.removeAttribute('tabindex');
  };

  const toutReveler = () => {
    for (const d of zone.current?.querySelectorAll('.definition:not(.revelee)') ?? []) reveler(d);
  };

  return (
    <div className="onglet-fiche">
      <h1 className="titre-impression">{titre}</h1>
      <RepriseLecture key={detail.cle} chapitre={detail.cle} onglet="fiche" actif={!arriveeCiblee} onAller={montrer} />
      {aDesDefinitions && (
        <div className="fiche-outils">
          <Interrupteur libelle="Cacher les définitions" actif={cacher} onChange={setCacher} />
          {cacher && (
            <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={toutReveler}>
              Tout révéler
            </button>
          )}
        </div>
      )}
      {aDuStabilo && (
        <p className="petit discret cours-stabilo fiche-stabilo">
          <Highlighter size={16} aria-hidden="true" />
          Mots importants surlignés par Claude, pas par ton prof
        </p>
      )}
      <div
        ref={zone}
        className={`fiche${cacher ? ' definitions-cachees' : ''}`}
        onClick={(e) => reveler(e.target)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).classList.contains('definition')) {
            e.preventDefault();
            reveler(e.target);
          }
        }}
      >
        {fiche.intro && <div className="bloc contenu-html fiche-intro" dangerouslySetInnerHTML={{ __html: fiche.intro }} />}
        {fiche.parties.map((p) => (
          <section key={p.ancre} id={p.ancre} className="bloc partie-fiche">
            <h2>{p.titre}</h2>
            <div className="contenu-html" dangerouslySetInnerHTML={{ __html: p.html }} />
          </section>
        ))}
        {fiche.horsCours && <div className="contenu-html" dangerouslySetInnerHTML={{ __html: fiche.horsCours }} />}
      </div>
    </div>
  );
}
