// Service worker (scripts/pwa.ts) : message « Nouvelle version disponible » avec « Recharger »,
// et annonce quand l'appli est prête à marcher hors connexion (cahier des charges, section 10).
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';
import { useAnnonce } from './Annonce';

/** Une appli restée ouverte vérifie toutes les heures si une nouvelle version est en ligne. */
const VERIFICATION_MS = 60 * 60 * 1000;

export function MiseAJour({ masquer }: { masquer: boolean }) {
  const annoncer = useAnnonce();
  const {
    needRefresh: [nouvelleVersion, setNouvelleVersion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, enregistrement) {
      if (!enregistrement) return;
      window.setInterval(() => {
        if (navigator.onLine) enregistrement.update().catch(() => {});
      }, VERIFICATION_MS);
    },
    onOfflineReady() {
      annoncer('Révisions marche maintenant hors connexion');
    },
  });
  // Pendant une session de cartes ou un quiz, le message attend la fin.
  if (!nouvelleVersion || masquer) return null;
  return (
    <div className="mise-a-jour" role="status">
      <RefreshCw size={20} aria-hidden="true" className="mise-a-jour-icone" />
      <p className="mise-a-jour-texte">Nouvelle version disponible</p>
      <button type="button" className="bouton bouton-principal bouton-petit" onClick={() => void updateServiceWorker(true)}>
        Recharger
      </button>
      <button type="button" className="bouton-icone" aria-label="Plus tard" onClick={() => setNouvelleVersion(false)}>
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
