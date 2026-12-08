// Chronomètre simple pour s'entraîner à l'oral : il compte le temps écoulé, sans durée imposée.
import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { direChrono, formaterChrono } from '../etat/bac';

export function Chrono({ titre = 'Chronomètre' }: { titre?: string }) {
  const [debut, setDebut] = useState<number | null>(null);
  const [accumule, setAccumule] = useState(0);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const enMarche = debut !== null;

  useEffect(() => {
    if (!enMarche) return;
    const minuterie = window.setInterval(() => setMaintenant(Date.now()), 250);
    return () => window.clearInterval(minuterie);
  }, [enMarche]);

  // Calculé à partir de l'heure : juste même si l'onglet a été mis en veille.
  const ecoule = accumule + (debut !== null ? Math.max(0, maintenant - debut) : 0);

  const basculer = () => {
    const t = Date.now();
    if (debut !== null) {
      setAccumule((a) => a + Math.max(0, t - debut));
      setDebut(null);
    } else {
      setDebut(t);
    }
    setMaintenant(t);
  };

  const remettre = () => {
    setDebut(null);
    setAccumule(0);
    setMaintenant(Date.now());
  };

  return (
    <div className="chrono" role="group" aria-label={titre}>
      <p className="chrono-temps" role="timer" aria-label={`Temps écoulé : ${direChrono(ecoule)}`}>
        {formaterChrono(ecoule)}
      </p>
      <div className="chrono-boutons">
        <button type="button" className="bouton bouton-principal" onClick={basculer}>
          {enMarche ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {enMarche ? 'Pause' : ecoule > 0 ? 'Reprendre' : 'Démarrer'}
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={remettre} disabled={ecoule === 0 && !enMarche}>
          <RotateCcw size={18} aria-hidden="true" />
          Remettre à zéro
        </button>
      </div>
    </div>
  );
}
