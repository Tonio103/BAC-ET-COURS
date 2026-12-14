// Service worker (scripts/pwa.ts) : message « Nouvelle version disponible » avec « Recharger »,
// et annonce quand l'appli est prête à marcher hors connexion (cahier des charges, section 10).
// Derrière Cloudflare Access (docs/deploiement.md), signale aussi une session expirée.
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { LogIn, RefreshCw, X } from 'lucide-react';
import { useAnnonce } from './Annonce';

/** Une appli restée ouverte vérifie toutes les heures si une nouvelle version est en ligne. */
const VERIFICATION_MS = 60 * 60 * 1000;

/** Adresse que le service worker laisse passer au réseau (scripts/pwa.ts), donc à Cloudflare Access. */
export const ADRESSE_CONNEXION = `${import.meta.env.BASE_URL}connexion`;

/**
 * Session Cloudflare Access expirée : l'appli s'ouvre depuis le cache, mais ses mises à jour échouent
 * sans rien dire. Access ne laisse plus passer les requêtes : il redirige vers sa page de connexion
 * (ou refuse). On le voit en demandant sw.js sans suivre les redirections.
 */
export async function sessionExpiree(): Promise<boolean> {
  try {
    const reponse = await fetch(`${import.meta.env.BASE_URL}sw.js`, { cache: 'no-store', redirect: 'manual', credentials: 'same-origin' });
    return reponse.type === 'opaqueredirect' || reponse.status === 401 || reponse.status === 403;
  } catch {
    // Hors connexion ou réseau indisponible : rien à signaler ici.
    return false;
  }
}

function useSessionExpiree(): boolean {
  const [expiree, setExpiree] = useState(false);
  useEffect(() => {
    // Seulement dans l'appli construite : en développement, il n'y a ni sw.js ni Access.
    if (!import.meta.env.PROD) return;
    let actif = true;
    const verifier = () => {
      if (!navigator.onLine) return;
      void sessionExpiree().then((oui) => {
        if (actif) setExpiree(oui);
      });
    };
    verifier();
    const minuterie = window.setInterval(verifier, VERIFICATION_MS);
    window.addEventListener('online', verifier);
    return () => {
      actif = false;
      window.clearInterval(minuterie);
      window.removeEventListener('online', verifier);
    };
  }, []);
  return expiree;
}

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
  const expiree = useSessionExpiree();
  const [plusTard, setPlusTard] = useState(false);
  // Pendant une session de cartes ou un quiz, les messages attendent la fin.
  if (masquer) return null;
  if (nouvelleVersion) {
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
  if (!expiree || plusTard) return null;
  return (
    <div className="mise-a-jour connexion-expiree" role="status">
      <LogIn size={20} aria-hidden="true" className="mise-a-jour-icone" />
      <p className="mise-a-jour-texte">Connexion expirée : reconnecte-toi pour recevoir tes nouveaux cours.</p>
      {/* Lien ordinaire, pas <Link> : il faut une vraie navigation, qui passe par Cloudflare Access. */}
      <a className="bouton bouton-principal bouton-petit" href={ADRESSE_CONNEXION}>
        Se reconnecter
      </a>
      <button type="button" className="bouton-icone" aria-label="Plus tard" onClick={() => setPlusTard(true)}>
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
