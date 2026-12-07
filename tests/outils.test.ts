import { describe, expect, it } from 'vitest';
import { conseilLargeur, verifierMermaid } from '../scripts/contenu/mermaid';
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

describe('conseilLargeur', () => {
  it('conseille le sens vertical pour les organigrammes et frises larges', () => {
    expect(conseilLargeur('flowchart LR\n  A --> B --> C --> D', 4)).toMatch(/flowchart TD/);
    expect(conseilLargeur('%% commentaire\ngraph RL\n  A --> B', 4)).toMatch(/flowchart TD/);
    expect(conseilLargeur('timeline\n  1789 : a\n  1791 : b\n  1792 : c', 6)).toMatch(/timeline TD/);
  });

  it('laisse tranquilles les schémas étroits', () => {
    expect(conseilLargeur('flowchart LR\n  A --> B', 2)).toBeNull();
    expect(conseilLargeur('flowchart TD\n  A --> B --> C --> D --> E', 5)).toBeNull();
    expect(conseilLargeur('timeline TD\n  1789 : a\n  1791 : b\n  1792 : c', 6)).toBeNull();
    expect(conseilLargeur('mindmap\n  root((A))', 1)).toBeNull();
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
