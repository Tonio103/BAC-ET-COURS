// Espace Bac : entrée vers le français et les maths, et prochaines dates.
// Tout vient des cours et du récapitulatif de l'élève (contenu/bac/) : aucune modalité d'épreuve
// (durée, barème, date officielle) n'est affichée, faute de pouvoir la vérifier.
import { Link } from 'react-router';
import { BookOpen, CalendarDays, ChevronRight, Sigma, type LucideIcon } from 'lucide-react';
import { index, trouverChapitre, trouverMatiere } from '../contenu';
import { BarreMaitrise } from '../composants/Elements';
import { EnTete } from '../composants/EnTete';
import { IconeMatiere } from '../composants/IconeMatiere';
import { compterTextes } from '../etat/bac';
import { maitrise } from '../etat/calculs';
import { formaterDate, formaterEcart, isoVersJour, jourCalendaire } from '../etat/jour';
import { useProgression } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import type { MatiereIndex } from '../partage/types';
import { accord, pluriel } from '../partage/texte';

function TuileBac({
  vers,
  nom,
  matiere,
  Icone,
  lignes,
  valeur,
  libelleValeur,
}: {
  vers: string;
  nom: string;
  matiere: MatiereIndex | undefined;
  Icone: LucideIcon;
  lignes: string[];
  valeur: number | null;
  libelleValeur?: string;
}) {
  return (
    <Link to={vers} className="bloc bac-tuile avec-matiere" style={styleMatiere(matiere)}>
      <span className="bac-tuile-icone" aria-hidden="true">
        {matiere ? <IconeMatiere nom={matiere.icone} taille={28} /> : <Icone size={28} />}
      </span>
      <span className="bac-tuile-textes">
        <span className="bac-tuile-nom">{nom}</span>
        {lignes.map((l) => (
          <span key={l} className="petit discret">
            {l}
          </span>
        ))}
        {libelleValeur && <BarreMaitrise valeur={valeur} libelle={libelleValeur} />}
      </span>
      <ChevronRight size={20} aria-hidden="true" className="discret" />
    </Link>
  );
}

function TuileFrancais() {
  const p = useProgression();
  const fr = index.bac.francais;
  const m = trouverMatiere(fr?.matiere);
  if (!fr) {
    return (
      <TuileBac vers="/bac/francais" nom="Français" matiere={m} Icone={BookOpen} lignes={['En attente de ton récapitulatif']} valeur={null} />
    );
  }
  const c = compterTextes(fr.textes, p.bac.textes);
  const lignes = [
    c.total > 0 ? `${c.maitrises} ${accord(c.maitrises, 'texte maîtrisé', 'textes maîtrisés')} sur ${c.total}` : null,
    [fr.oeuvres > 0 ? pluriel(fr.oeuvres, 'œuvre') : null, fr.methodes > 0 ? pluriel(fr.methodes, 'méthode') : null]
      .filter(Boolean)
      .join(' · ') || null,
  ].filter((l): l is string => Boolean(l));
  return (
    <TuileBac
      vers="/bac/francais"
      nom="Français"
      matiere={m}
      Icone={BookOpen}
      lignes={lignes.length ? lignes : ['Récapitulatif vide pour l’instant']}
      valeur={c.total ? Math.round((c.maitrises / c.total) * 100) : null}
      libelleValeur={c.total ? `Textes maîtrisés : ${c.maitrises} sur ${c.total}` : undefined}
    />
  );
}

function TuileMaths() {
  const p = useProgression();
  const ma = index.bac.maths;
  const m = trouverMatiere(ma?.matiere);
  if (!ma) {
    return (
      <TuileBac vers="/bac/maths" nom="Mathématiques" matiere={m} Icone={Sigma} lignes={['En attente de tes cours de maths']} valeur={null} />
    );
  }
  const ids = ma.chapitres.flatMap((cle) => trouverChapitre(cle)?.cartes.map((k) => k.id) ?? []);
  const valeur = maitrise(ids, p.cartes);
  const lignes = [
    [pluriel(ma.chapitres.length, 'chapitre'), valeur === null ? null : `maîtrise ${valeur} %`].filter(Boolean).join(' · '),
    [ma.formules > 0 ? pluriel(ma.formules, 'formule') : null, ma.methodes > 0 ? pluriel(ma.methodes, 'méthode') : null]
      .filter(Boolean)
      .join(' · ') || null,
  ].filter((l): l is string => Boolean(l));
  return (
    <TuileBac
      vers="/bac/maths"
      nom={m?.nom ?? 'Mathématiques'}
      matiere={m}
      Icone={Sigma}
      lignes={lignes}
      valeur={valeur}
      libelleValeur={valeur === null ? undefined : `Maîtrise des cartes : ${valeur} %`}
    />
  );
}

function ProchainesDates() {
  const { reglages } = useProgression();
  const aujourdhui = jourCalendaire();
  const dates = [...index.dates, ...reglages.dates]
    .map((d) => ({ nom: d.nom, date: d.date, ecart: isoVersJour(d.date) - aujourdhui }))
    .filter((d) => d.ecart >= 0)
    .sort((a, b) => a.ecart - b.ecart)
    .slice(0, 3);
  return (
    <section aria-labelledby="titre-dates-bac">
      <h2 id="titre-dates-bac" className="intertitre">
        Prochaines dates
      </h2>
      <div className="bloc">
        {dates.length === 0 ? (
          <p className="discret">
            Aucune date pour l’instant. Ajoute la date de tes épreuves : le compte à rebours s’affichera ici et sur
            l’accueil.
          </p>
        ) : (
          <ul className="liste-dates">
            {dates.map((d) => (
              <li key={`${d.nom}-${d.date}`}>
                <CalendarDays size={20} aria-hidden="true" className="discret" />
                <span>
                  <strong>{d.nom}</strong> {formaterEcart(d.ecart)}
                  <span className="petit discret"> · {formaterDate(d.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link to="/reglages#dates" className="lien-discret bac-lien-dates">
          {dates.length === 0 ? 'Ajouter une date' : 'Gérer les dates'}
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function Bac() {
  return (
    <div>
      <EnTete titre="Bac" sousTitre="Français et mathématiques" parent="/" />
      <div className="page bac">
        <p className="bac-intro">Tes textes, tes œuvres, tes méthodes et tes formules, rassemblés à partir de tes cours.</p>
        <ul className="bac-tuiles">
          <li>
            <TuileFrancais />
          </li>
          <li>
            <TuileMaths />
          </li>
        </ul>
        <ProchainesDates />
      </div>
    </div>
  );
}
