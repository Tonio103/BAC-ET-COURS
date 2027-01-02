// @vitest-environment jsdom
// « Faire corriger par Claude » (outils/claude.ts) : le texte copié pour Claude.
import { describe, expect, it } from 'vitest';
import { deMatiere, messagePourClaude, texteDeHtml } from '../app/src/outils/claude';
import { rendreEnLigne } from '../scripts/contenu/markdown';

describe('faire corriger par Claude', () => {
  it('accorde « de » avec le nom de la matière', () => {
    expect(deMatiere('Physique-chimie')).toBe('de physique-chimie');
    expect(deMatiere('Histoire-géographie')).toBe('d’histoire-géographie');
    expect(deMatiere('Anglais LLCE')).toBe('d’anglais LLCE');
    expect(deMatiere('Enseignement scientifique')).toBe('d’enseignement scientifique');
    expect(deMatiere('Mathématiques')).toBe('de mathématiques');
  });

  it('remet les formules en LaTeX et garde les listes lisibles', () => {
    const { html } = rendreEnLigne('La concentration $c = \\dfrac{n}{V}$, en **mol/L**');
    expect(texteDeHtml(html)).toBe('La concentration $c = \\dfrac{n}{V}$, en mol/L');
    expect(texteDeHtml('<ul><li>un</li><li>deux</li></ul>')).toBe('- un\n- deux');
  });

  it('donne à Claude la consigne, les attendus, le corrigé et la réponse de l’élève', () => {
    const texte = messagePourClaude({
      matiere: 'Physique-chimie',
      titre: 'Physique-chimie · Chap 1',
      qcm: { obtenus: 4, total: 5 },
      questions: [
        { nature: 'courte', numero: 6, question: 'Unité de la quantité de matière', reponseCours: 'La mole (mol).', reponse: 'mol' },
        {
          nature: 'redigee',
          numero: 7,
          type: 'Application',
          points: 2,
          consigne: 'Calcule $n$.',
          attendus: ['La relation $n = c \\times V$', 'Le résultat avec son unité'],
          corrige: '<p>On applique la relation.</p>',
          reponse: '   ',
        },
      ],
    });
    expect(texte).toContain('Tu es mon professeur de physique-chimie en classe de première.');
    expect(texte).toContain('QCM, déjà corrigés : 4 sur 5.');
    expect(texte).toContain('Question 6 · Question courte (1 point)');
    expect(texte).toContain('Réponse du cours : La mole (mol).');
    expect(texte).toContain('Question 7 · Application (2 points)');
    expect(texte).toContain('- La relation $n = c \\times V$');
    expect(texte).toContain('Corrigé : On applique la relation.');
    expect(texte).toContain('Ma réponse : (pas de réponse)');
    expect(texte).toContain('la note totale sur 20');
  });

  it('pour une seule question, ne parle ni de copie entière ni de note sur 20', () => {
    const texte = messagePourClaude({
      matiere: 'Français',
      titre: 'Français · Musset',
      questions: [
        { nature: 'courte', numero: 1, question: 'Date de la pièce', reponseCours: '1834', reponse: '1834' },
      ],
    });
    expect(texte).toContain('Corrige ma réponse à cette question');
    expect(texte).not.toContain('sur 20');
    expect(texte).not.toContain('QCM');
  });
});
