import { describe, expect, it } from 'vitest';
import { verifierMermaid } from '../scripts/contenu/mermaid';
import { nouveauxIdentifiants } from '../scripts/nouvel-id';

describe('verifierMermaid', () => {
  it('accepte un schéma valide et compte ses éléments', async () => {
    expect(await verifierMermaid('flowchart LR\n  A[Cause] --> B[Effet] --> C')).toEqual({
      ok: true,
      type: 'flowchart-v2',
      elements: 3,
    });
    expect(await verifierMermaid('mindmap\n  root((Chapitre))\n    Fiche\n    Cours')).toMatchObject({ ok: true, elements: 3 });
    expect(await verifierMermaid('timeline\n  1789 : Bastille : 4 août\n  1792 : République')).toMatchObject({
      ok: true,
      elements: 5,
    });
  });

  it('explique pourquoi un schéma ne se lit pas', async () => {
    const casse = await verifierMermaid('flowchart TD\n  A --> ');
    expect(casse.ok).toBe(false);
    expect(casse.ok === false && casse.erreur).toMatch(/Parse error/);
    const inconnu = await verifierMermaid('cycle\n  A\n  B');
    expect(inconnu.ok === false && inconnu.erreur).toMatch(/type de schéma inconnu/);
  });
});

describe('nouveauxIdentifiants', () => {
  it('donne des identifiants neufs de six caractères', () => {
    const existants = new Set(['abc123']);
    const ids = nouveauxIdentifiants(200, existants);
    expect(new Set(ids).size).toBe(200);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]{6}$/);
      expect(id).toMatch(/[a-z]/);
      expect(id).not.toBe('abc123');
    }
  });
});
