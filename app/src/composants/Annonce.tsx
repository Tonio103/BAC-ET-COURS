// Petit message temporaire en bas de l'écran (« Message copié »), annoncé aux lecteurs d'écran.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

const Contexte = createContext<(message: string) => void>(() => {});

export function FournisseurAnnonces({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const minuteur = useRef(0);
  const annoncer = useCallback((m: string) => {
    window.clearTimeout(minuteur.current);
    setMessage(m);
    minuteur.current = window.setTimeout(() => setMessage(null), 3500);
  }, []);
  return (
    <Contexte.Provider value={annoncer}>
      {children}
      <div className="annonce-zone" role="status" aria-live="polite">
        {message && <p className="annonce">{message}</p>}
      </div>
    </Contexte.Provider>
  );
}

export function useAnnonce(): (message: string) => void {
  return useContext(Contexte);
}
