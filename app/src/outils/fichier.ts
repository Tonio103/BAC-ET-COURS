// Téléchargement d'un fichier fabriqué dans le navigateur (export de la progression).

/** Propose le texte en téléchargement. Renvoie faux si le navigateur l'a empêché. */
export function telechargerTexte(nom: string, texte: string, type = 'application/json'): boolean {
  try {
    const url = URL.createObjectURL(new Blob([texte], { type }));
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = nom;
    lien.rel = 'noopener';
    document.body.append(lien);
    lien.click();
    lien.remove();
    // Laisse le temps au navigateur de lire le fichier avant de libérer la mémoire.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return true;
  } catch {
    return false;
  }
}
