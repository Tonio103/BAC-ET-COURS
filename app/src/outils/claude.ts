// « Faire corriger par Claude » (mini-contrôles) : le texte d'une copie, prêt à coller dans une
// conversation avec Claude, qui corrige avec nuance ce que le correcteur automatique ne comprend pas.
// L'appli n'envoie rien : elle copie le texte, l'élève l'ouvre lui-même (docs/decisions.md, 2027-01-02).

/** Adresse d'une nouvelle conversation avec Claude. */
export const ADRESSE_CLAUDE = 'https://claude.ai/new';

/**
 * Texte brut d'un HTML du contenu : formules remises en LaTeX (« $…$ »), listes à tirets,
 * un paragraphe par ligne.
 */
export function texteDeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const racine = doc.body.firstElementChild;
  if (!racine) return '';
  for (const k of [...racine.querySelectorAll('.katex-display, .katex')]) {
    if (!k.isConnected) continue;
    const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
    const bloc = k.classList.contains('katex-display');
    k.replaceWith(doc.createTextNode(tex ? (bloc ? ` $$${tex}$$ ` : `$${tex}$`) : (k.textContent ?? '')));
  }
  for (const li of racine.querySelectorAll('li')) li.prepend(doc.createTextNode('- '));
  for (const b of racine.querySelectorAll('p, li, br, h2, h3, h4, tr, blockquote')) b.append(doc.createTextNode('\n'));
  return (racine.textContent ?? '')
    .replace(/[ \t\u00a0\u202f]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export type QuestionPourClaude =
  | { nature: 'courte'; numero: number; question: string; reponseCours: string; reponse: string }
  | {
      nature: 'redigee';
      numero: number;
      type: string;
      points: number;
      consigne: string;
      attendus: string[];
      corrige: string;
      reponse: string;
    };

const points = (n: number) => `${n} point${n > 1 ? 's' : ''}`;

/** « de physique-chimie », « d’histoire-géographie », « d’anglais LLCE » : nom de la matière après « professeur ». */
export function deMatiere(nom: string): string {
  const n = nom.charAt(0).toLowerCase() + nom.slice(1);
  return /^[aeiouyhàâéèêëîïôûù]/i.test(n) ? `d’${n}` : `de ${n}`;
}

/** Le message à coller dans Claude : consigne de correction, puis chaque question avec ce qu'il faut pour la corriger (textes en HTML). */
export function messagePourClaude({
  matiere,
  titre,
  questions,
  qcm,
}: {
  matiere: string;
  titre: string;
  questions: QuestionPourClaude[];
  /** Points des QCM, déjà corrigés par l'appli. */
  qcm?: { obtenus: number; total: number };
}): string {
  const une = questions.length === 1;
  const lignes = [
    `Tu es mon professeur ${deMatiere(matiere)} en classe de première. Corrige ${une ? 'ma réponse à cette question' : 'ma copie'} de mini-contrôle (« ${titre} »).`,
    `${une ? 'Dis' : 'Pour chaque question, dis'} ce qui est juste, ce qui manque ou ce qui est faux, puis donne une note sur le barème indiqué. Appuie-toi sur les éléments attendus et sur le corrigé, qui viennent de mon cours. Sois exigeant mais bienveillant.${une ? '' : ' Termine par la note totale sur 20 et deux conseils pour progresser.'}`,
  ];
  if (qcm && qcm.total > 0) lignes.push(`QCM, déjà corrigés : ${qcm.obtenus} sur ${qcm.total}.`);
  for (const q of questions) {
    lignes.push('');
    if (q.nature === 'courte') {
      lignes.push(
        `Question ${q.numero} · Question courte (1 point)`,
        `Question : ${texteDeHtml(q.question)}`,
        `Réponse du cours : ${texteDeHtml(q.reponseCours)}`,
        `Ma réponse : ${q.reponse.trim() || '(pas de réponse)'}`,
      );
    } else {
      lignes.push(
        `Question ${q.numero} · ${q.type} (${points(q.points)})`,
        `Consigne : ${texteDeHtml(q.consigne)}`,
        'Éléments attendus (1 point chacun) :',
        ...q.attendus.map((a) => `- ${texteDeHtml(a)}`),
        `Corrigé : ${texteDeHtml(q.corrige)}`,
        `Ma réponse : ${q.reponse.trim() || '(pas de réponse)'}`,
      );
    }
  }
  return lignes.join('\n');
}

/** Copie un texte dans le presse-papiers ; faux si le navigateur refuse. */
export async function copierTexte(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    return false;
  }
}
