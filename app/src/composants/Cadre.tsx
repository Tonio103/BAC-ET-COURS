// Cadre de l'appli : barre d'onglets en bas sur mobile, colonne à gauche sur ordinateur,
// bandeaux « Hors ligne » et « progression non enregistrée ».
import { useEffect, useState } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BookOpenCheck, ChartColumn, GraduationCap, House, Layers, Search, WifiOff, TriangleExclamationPoint } from 'lucide-react';
import { index } from '../contenu';
import { useCartesDuJour } from '../etat/calculs';
import { demanderStockagePersistant, stockageFonctionne, useProgression } from '../etat/progression';
import { styleMatiere } from '../outils/matiere';
import { useAppliquerApparence } from '../outils/theme';
import { IconeMatiere } from './IconeMatiere';
import { MiseAJour } from './MiseAJour';

const ENTREES = [
  { vers: '/', libelle: 'Accueil', Icone: House, fin: true },
  { vers: '/reviser', libelle: 'Réviser', Icone: Layers, fin: false },
  { vers: '/rechercher', libelle: 'Rechercher', Icone: Search, fin: false },
  { vers: '/progres', libelle: 'Progrès', Icone: ChartColumn, fin: false },
];

/** Écrans plein écran, sans barre de navigation. */
const PLEIN_ECRAN = ['/session', '/quiz', '/controle'];

function useEnLigne(): boolean {
  const [enLigne, setEnLigne] = useState(() => navigator.onLine);
  useEffect(() => {
    const maj = () => setEnLigne(navigator.onLine);
    window.addEventListener('online', maj);
    window.addEventListener('offline', maj);
    return () => {
      window.removeEventListener('online', maj);
      window.removeEventListener('offline', maj);
    };
  }, []);
  return enLigne;
}

function Pastille({ nombre, etiquette }: { nombre: number; etiquette: string }) {
  if (nombre <= 0) return null;
  return (
    <span className="pastille-nav" aria-label={etiquette}>
      {nombre > 99 ? '99+' : nombre}
    </span>
  );
}

export function Cadre() {
  const progression = useProgression();
  useAppliquerApparence(progression.reglages.theme, progression.reglages.taille, progression.reglages.stabilo);
  const { total } = useCartesDuJour();
  const location = useLocation();
  const enLigne = useEnLigne();
  const pleinEcran = PLEIN_ECRAN.some((p) => location.pathname.startsWith(p));
  const stockageOk = stockageFonctionne();

  useEffect(() => {
    void demanderStockagePersistant();
  }, []);

  const etiquetteRevue = `${total} carte${total > 1 ? 's' : ''} à revoir aujourd’hui`;

  return (
    <div className={`cadre${pleinEcran ? ' cadre-plein-ecran' : ''}`}>
      <a className="lien-evitement" href="#contenu">
        Aller au contenu
      </a>
      {!pleinEcran && (
        <nav className="colonne" aria-label="Navigation principale">
          <p className="colonne-titre">
            <span className="logo" aria-hidden="true">
              <BookOpenCheck size={19} />
            </span>
            Révisions
          </p>
          <ul className="colonne-entrees">
            {ENTREES.map(({ vers, libelle, Icone, fin }) => (
              <li key={vers}>
                <NavLink to={vers} end={fin} className="colonne-lien">
                  <Icone size={22} aria-hidden="true" />
                  <span>{libelle}</span>
                  {vers === '/reviser' && <Pastille nombre={total} etiquette={etiquetteRevue} />}
                </NavLink>
              </li>
            ))}
          </ul>
          <ul className="colonne-entrees colonne-entrees-bac">
            <li>
              <NavLink to="/bac" className="colonne-lien">
                <GraduationCap size={22} aria-hidden="true" />
                <span>Bac</span>
              </NavLink>
            </li>
          </ul>
          {index.matieres.length > 0 && (
            <>
              <p className="colonne-intertitre">Matières</p>
              <ul className="colonne-matieres">
                {index.matieres.map((m) => (
                  <li key={m.id}>
                    <NavLink to={`/m/${m.id}`} className="colonne-lien avec-matiere" style={styleMatiere(m)}>
                      <span className="colonne-pastille">
                        <IconeMatiere nom={m.icone} taille={18} />
                      </span>
                      <span>{m.nom}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
      )}
      <div className="cadre-principal">
        {(!enLigne || !stockageOk) && (
          <div className="bandeaux" role="status">
            {!enLigne && (
              <p className="bandeau-etat">
                <WifiOff size={16} aria-hidden="true" /> Hors ligne
              </p>
            )}
            {!stockageOk && (
              <p className="bandeau-etat bandeau-alerte">
                <TriangleExclamationPoint size={16} aria-hidden="true" />
                Le navigateur refuse l’enregistrement : ta progression ne sera pas gardée (navigation privée ?).
              </p>
            )}
          </div>
        )}
        <main id="contenu" className="cadre-contenu" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      {!pleinEcran && (
        <nav className="barre-onglets" aria-label="Navigation principale">
          {ENTREES.map(({ vers, libelle, Icone, fin }) => (
            <NavLink key={vers} to={vers} end={fin} className="barre-onglet">
              <span className="barre-onglet-icone">
                <Icone size={24} aria-hidden="true" />
                {vers === '/reviser' && <Pastille nombre={total} etiquette={etiquetteRevue} />}
              </span>
              <span className="barre-onglet-libelle">{libelle}</span>
            </NavLink>
          ))}
        </nav>
      )}
      <MiseAJour masquer={pleinEcran} />
      <ScrollRestoration />
    </div>
  );
}
