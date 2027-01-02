// Lecture et contrôle du dossier contenu/ (voir docs/cahier-des-charges.md, sections 4, 5, 7 et 12).
// Produit l'index de l'appli, le détail de chaque chapitre et la liste des problèmes trouvés.
// Utilisé par le vérificateur (npm run verifier), le plugin Vite et les tests.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { icons } from 'lucide-react';
import { couleursMatiere } from '../../app/src/partage/couleurs';
import { normaliser } from '../../app/src/partage/texte';
import { clesDe, motsFrequents } from '../../app/src/partage/correcteur';
import type {
  BacFrancais,
  BacMaths,
  CarteDetail,
  ChapitreDetail,
  DetailBac,
  DocumentRecherche,
  ChapitreIndex,
  DateEvenement,
  IndexContenu,
  MatiereIndex,
  MethodeBac,
  OeuvreBac,
  PassageAVerifier,
  PhotoSource,
  QuestionControleDetail,
  QuestionDetail,
  SchemaDetail,
  TexteBac,
} from '../../app/src/partage/types';
import {
  lireSchemas,
  rendreCours,
  rendreEnLigne,
  rendreFiche,
  type Message,
  type MethodeLue,
  type PassageTexte,
} from './markdown';
import {
  messagesZod,
  schemaBacFrancais,
  schemaBacMaths,
  schemaCarte,
  schemaDates,
  schemaMatieres,
  schemaMeta,
  schemaOeuvreBac,
  schemaQuestion,
  schemaQuestionControle,
  schemaTexteBac,
  type Matiere,
  type Meta,
} from './schemas';

z.config(z.locales.fr());

export interface MessageFichier extends Message {
  /** Chemin relatif à la racine du dépôt, avec des « / ». */
  fichier: string;
}

export interface SchemaAVerifier {
  fichier: string;
  ligne?: number;
  titre: string;
  code: string;
}

export interface ResultatLecture {
  index: IndexContenu;
  details: Record<string, ChapitreDetail>;
  messages: MessageFichier[];
  /** Blocs Mermaid de schemas.md et de cours.md, que le vérificateur fait analyser. */
  schemas: SchemaAVerifier[];
  /** Textes indexés par la recherche (module virtual:contenu/recherche). */
  recherche: DocumentRecherche[];
  /** Espace Bac (module virtual:contenu/bac). */
  bac: DetailBac;
}

export const FICHIERS_CHAPITRE = ['meta.json', 'cours.md', 'fiche.md', 'schemas.md', 'flashcards.json', 'quiz.json', 'controle.json'];
const REGEX_DOSSIER_CHAPITRE = /^(premiere|terminale)-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXTENSIONS_IMAGE = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const IGNORES = new Set(['.gitkeep', '.DS_Store', 'Thumbs.db']);
/** Dossier de contenu/ et de sources/ réservé à l'espace Bac : ce n'est pas une matière. */
export const DOSSIER_BAC = 'bac';
export const FICHIERS_BAC = ['francais.json', 'maths.json'];
/** Valeur de « resume » qui désigne le bloc :::hors-cours de la fiche. */
export const RESUME_HORS_COURS = 'hors-cours';

/** Repères tirés du cahier des charges (section 7) : hors limites, simple avertissement. */
export const LIMITES = {
  cartes: { min: 10, max: 40 },
  questions: { min: 5, max: 15 },
  /** Questions rédigées de mini-contrôle (controle.json, facultatif). */
  controle: { min: 4, max: 12 },
  schemas: { min: 1, max: 3 },
  elementsParSchema: 15,
  /** Deux lignes de téléphone, à peu près. */
  longueurVerso: 120,
};

/** « book-open » → « BookOpen », le nom du composant Lucide. */
export function nomComposantIcone(nom: string): string {
  return nom
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

export function iconeExiste(nom: string): boolean {
  return Object.hasOwn(icons, nomComposantIcone(nom));
}

const relatif = (racine: string, chemin: string) => path.relative(racine, chemin).split(path.sep).join('/');

function sousDossiers(dossier: string): string[] {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

function fichiersDe(dossier: string): string[] {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { withFileTypes: true })
    .filter((e) => e.isFile() && !IGNORES.has(e.name))
    .map((e) => e.name)
    .sort();
}

type Signaler = (niveau: Message['niveau'], message: string, ligne?: number) => void;

function lireTexte(chemin: string): string {
  return readFileSync(chemin, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
}

function lireJsonBrut(chemin: string, signaler: Signaler): unknown {
  try {
    return JSON.parse(lireTexte(chemin));
  } catch (e) {
    signaler('erreur', `JSON illisible : ${(e as Error).message}`);
    return undefined;
  }
}

function lireJson<T>(chemin: string, schema: z.ZodType<T>, signaler: Signaler): T | null {
  const brut = lireJsonBrut(chemin, signaler);
  if (brut === undefined) return null;
  const r = schema.safeParse(brut);
  if (!r.success) {
    for (const m of messagesZod(r.error)) signaler('erreur', m);
    return null;
  }
  return r.data;
}

/** Lit une liste JSON élément par élément : un élément invalide n'empêche pas de lire les autres. */
function lireListeJson<T extends { id: string }>(
  chemin: string,
  schema: z.ZodType<T>,
  nomElement: string,
  signaler: Signaler,
): T[] {
  const brut = lireJsonBrut(chemin, signaler);
  if (brut === undefined) return [];
  if (!Array.isArray(brut)) {
    signaler('erreur', 'le fichier doit contenir une liste [ … ]');
    return [];
  }
  return validerListe(brut, schema, nomElement, signaler);
}

function validerListe<T extends { id: string }>(
  brut: unknown[],
  schema: z.ZodType<T>,
  nomElement: string,
  signaler: Signaler,
): T[] {
  const valides: T[] = [];
  brut.forEach((element, i) => {
    const r = schema.safeParse(element);
    if (r.success) {
      valides.push(r.data);
      return;
    }
    const id = typeof element === 'object' && element && 'id' in element ? ` (${String(element.id)})` : '';
    for (const m of messagesZod(r.error)) signaler('erreur', `${nomElement} n° ${i + 1}${id} : ${m}`);
  });
  return valides;
}

function typePhoto(nom: string): PhotoSource['type'] | null {
  const ext = path.extname(nom).toLowerCase();
  if (ext === '.pdf') return 'pdf';
  return EXTENSIONS_IMAGE.has(ext) ? 'image' : null;
}

const ORDRE_NIVEAU = { premiere: 0, terminale: 1 } as const;

/** Vrai si un HTML rendu contient une formule KaTeX. */
const contientFormule = (html: string) => html.includes('class="katex');

/** Lit tout le contenu du dépôt dont la racine est donnée. */
export function lireContenu(racine: string, options: { maintenant?: Date } = {}): ResultatLecture {
  const messages: MessageFichier[] = [];
  const pour =
    (fichier: string): Signaler =>
    (niveau, message, ligne) =>
      messages.push({ fichier, niveau, message, ...(ligne ? { ligne } : {}) });
  const dossierContenu = path.join(racine, 'contenu');
  const dossierSources = path.join(racine, 'sources');

  // --- Matières ---
  const cheminMatieres = path.join(dossierContenu, 'matieres.json');
  const fichierMatieres = relatif(racine, cheminMatieres);
  let matieres: Matiere[] = [];
  if (existsSync(cheminMatieres)) {
    matieres = lireJson(cheminMatieres, schemaMatieres, pour(fichierMatieres)) ?? [];
  } else if (sousDossiers(dossierContenu).length > 0) {
    pour(fichierMatieres)('erreur', 'fichier manquant : il décrit les matières (nom, couleur, icône, ordre)');
  }
  const matieresParId = new Map<string, Matiere>();
  const ordresVus = new Map<number, string>();
  for (const m of matieres) {
    const signaler = pour(fichierMatieres);
    if (matieresParId.has(m.id)) signaler('erreur', `matière « ${m.id} » présente deux fois`);
    matieresParId.set(m.id, m);
    if (m.id === DOSSIER_BAC) signaler('erreur', `« ${DOSSIER_BAC} » est réservé à l’espace Bac (contenu/bac/) : choisir un autre identifiant`);
    if (!iconeExiste(m.icone)) {
      signaler('erreur', `matière « ${m.id} » : l’icône « ${m.icone} » n’existe pas dans Lucide (voir lucide.dev/icons)`);
    }
    const autre = ordresVus.get(m.ordre);
    if (autre) signaler('avertissement', `matières « ${autre} » et « ${m.id} » : même ordre (${m.ordre})`);
    ordresVus.set(m.ordre, m.id);
  }

  // --- Chapitres ---
  const chapitres: ChapitreIndex[] = [];
  const details: Record<string, ChapitreDetail> = {};
  const aVerifier: PassageAVerifier[] = [];
  const schemasAVerifier: SchemaAVerifier[] = [];
  const recherche: DocumentRecherche[] = [];
  const identifiants = new Map<string, string>();
  const methodesParChapitre = new Map<string, MethodeLue[]>();

  const noterIdentifiant = (id: string, ou: string, signaler: Signaler) => {
    const deja = identifiants.get(id);
    if (deja) signaler('erreur', `identifiant « ${id} » déjà utilisé (${deja}) : chaque identifiant est unique dans tout le dépôt`);
    else identifiants.set(id, ou);
  };

  for (const idMatiere of sousDossiers(dossierContenu)) {
    if (idMatiere === DOSSIER_BAC) continue;
    const dossierMatiere = path.join(dossierContenu, idMatiere);
    if (!matieresParId.has(idMatiere)) {
      pour(relatif(racine, dossierMatiere))('erreur', `dossier de matière inconnu : ajouter « ${idMatiere} » à contenu/matieres.json`);
    }
    for (const f of fichiersDe(dossierMatiere)) {
      pour(relatif(racine, path.join(dossierMatiere, f)))('avertissement', 'fichier ignoré : les fichiers vont dans un dossier de chapitre');
    }
    for (const dossier of sousDossiers(dossierMatiere)) {
      const chapitre = lireChapitre(idMatiere, dossier);
      if (chapitre) chapitres.push(chapitre);
    }
  }

  function lireChapitre(idMatiere: string, dossier: string): ChapitreIndex | null {
    const cle = `${idMatiere}/${dossier}`;
    const dossierChapitre = path.join(dossierContenu, idMatiere, dossier);
    const dossierPhotos = path.join(dossierSources, idMatiere, dossier);
    const fichier = (nom: string) => relatif(racine, path.join(dossierChapitre, nom));
    const chemin = (nom: string) => path.join(dossierChapitre, nom);
    const signalerDossier = pour(relatif(racine, dossierChapitre));

    if (!REGEX_DOSSIER_CHAPITRE.test(dossier)) {
      signalerDossier(
        'erreur',
        'nom de dossier invalide : « premiere-… » ou « terminale-… », en minuscules, sans accents, avec des tirets',
      );
    }
    for (const f of fichiersDe(dossierChapitre)) {
      if (!FICHIERS_CHAPITRE.includes(f)) pour(fichier(f))('avertissement', 'fichier inattendu, ignoré par l’appli');
    }

    // meta.json
    if (!existsSync(chemin('meta.json'))) {
      pour(fichier('meta.json'))('erreur', 'fichier manquant : le chapitre ne peut pas être affiché sans lui');
      return null;
    }
    const signalerMeta = pour(fichier('meta.json'));
    const meta: Meta | null = lireJson(chemin('meta.json'), schemaMeta, signalerMeta);
    if (!meta) return null;
    if (meta.matiere !== idMatiere) {
      signalerMeta('erreur', `matiere vaut « ${meta.matiere} » mais le dossier est dans « ${idMatiere} »`);
    }
    if (!dossier.startsWith(`${meta.niveau}-`)) {
      signalerMeta('erreur', `niveau vaut « ${meta.niveau} » mais le nom du dossier commence autrement`);
    }
    if (meta.dateCours && meta.derniereMiseAJour < meta.dateCours) {
      signalerMeta('avertissement', 'derniereMiseAJour est antérieure à dateCours');
    }
    // Un chapitre qui ne vient pas d'un cours n'a pas de photos et le dit (voir docs/decisions.md).
    const deCours = meta.origine === 'cours';
    if (deCours && !meta.dateCours) {
      signalerMeta('erreur', 'dateCours manquante : elle est obligatoire pour un cours');
    }
    if (!deCours && meta.sources.length > 0) {
      signalerMeta(
        'erreur',
        `origine vaut « ${meta.origine} » : un chapitre avec des photos de cours doit avoir l’origine « cours »`,
      );
    }
    if (meta.origine === 'sources' && meta.references.length === 0) {
      signalerMeta('erreur', 'origine « sources » : references doit citer au moins une source');
    }
    if (meta.origine === 'sources') {
      for (const r of meta.references) {
        if (!r.url && !r.auteur) {
          signalerMeta('avertissement', `source « ${r.titre} » sans adresse ni auteur : difficile à retrouver`);
        }
      }
    }

    // Photos d'origine déclarées dans meta.json
    const photos: PhotoSource[] = [];
    const prefixeAttendu = `sources/${idMatiere}/${dossier}/`;
    for (const source of meta.sources) {
      const nom = path.posix.basename(source);
      const type = typePhoto(nom);
      if (!source.startsWith(prefixeAttendu)) {
        signalerMeta('avertissement', `photo « ${source} » rangée hors de ${prefixeAttendu}`);
      }
      if (!type) {
        signalerMeta(
          'erreur',
          `format non pris en charge pour « ${source} » (JPEG, PNG, WebP ou PDF ; une photo HEIC se convertit en JPEG)`,
        );
        continue;
      }
      if (!existsSync(path.join(racine, source))) {
        signalerMeta('erreur', `photo introuvable : ${source}`);
        continue;
      }
      photos.push({ src: `/${source}`, nom, type });
    }
    const nomsDeclares = new Set(meta.sources.map((s) => path.posix.basename(s)));
    for (const f of fichiersDe(dossierPhotos)) {
      if (!meta.sources.includes(`${prefixeAttendu}${f}`)) {
        pour(relatif(racine, path.join(dossierPhotos, f)))('avertissement', 'photo absente de « sources » dans meta.json');
      }
    }

    // cours.md
    let cours: ChapitreDetail['cours'] = null;
    let passagesCours: PassageTexte[] = [];
    let passagesFiche: PassageTexte[] = [];
    const textesCartes: { id: string; recto: string; verso: string }[] = [];
    let ancres = new Map<string, string>();
    let formules = false;
    let nbAVerifier = 0;
    if (!existsSync(chemin('cours.md'))) {
      pour(fichier('cours.md'))('erreur', 'fichier manquant : la transcription du cours est la base de tout le chapitre');
    } else {
      const signalerCours = pour(fichier('cours.md'));
      const r = rendreCours(lireTexte(chemin('cours.md')));
      for (const m of r.messages) signalerCours(m.niveau, m.message, m.ligne);
      cours = { html: r.html, sommaire: r.sommaire };
      if (r.methodes.length) methodesParChapitre.set(cle, r.methodes);
      passagesCours = r.passages;
      ancres = r.ancres;
      formules ||= r.formules;
      nbAVerifier = r.marqueurs.length;
      if (r.sommaire.length === 0) signalerCours('avertissement', 'aucun titre « ## » : pas de sommaire ni d’ancres');
      // Les photos de cours ne sont plus gardées dans le dépôt (voir docs/decisions.md) :
      // la liste en tête n'est attendue que pour un chapitre qui déclare des photos.
      if (!deCours || meta.sources.length === 0) {
        if (r.photosListe) signalerCours('avertissement', 'liste de photos en tête alors que le chapitre n’a pas de photos');
      } else if (!r.photosListe) {
        signalerCours('avertissement', 'liste des photos absente en tête du fichier (<!-- photos : p01.jpg, p02.jpg -->)');
      } else {
        for (const nom of r.photosListe) {
          if (!nomsDeclares.has(nom)) signalerCours('avertissement', `photo « ${nom} » listée mais absente de meta.json`);
        }
        for (const nom of nomsDeclares) {
          if (!r.photosListe.includes(nom)) signalerCours('avertissement', `photo « ${nom} » de meta.json absente de la liste en tête`);
        }
      }
      for (const nom of new Set(r.photosReperes)) {
        if (!nomsDeclares.has(nom)) signalerCours('erreur', `repère de photo « ${nom} » : photo absente de meta.json`);
      }
      for (const m of r.marqueurs) {
        signalerCours('avertissement', `passage à vérifier ${m.marqueur} : « ${m.extrait} »`, m.ligne);
        aVerifier.push({
          cle,
          numero: m.numero,
          marqueur: m.marqueur,
          extrait: m.extrait,
          ancre: m.ancre,
          titreSection: m.titreSection,
          photo: m.photo,
        });
      }
      for (const s of r.schemasMermaid) {
        schemasAVerifier.push({ fichier: fichier('cours.md'), ligne: s.ligne, titre: 'schéma du cours', code: s.code });
      }
    }
    const verifierSection = (section: string, signaler: Signaler, quoi: string) => {
      if (cours && !ancres.has(section)) {
        signaler('erreur', `${quoi} : la section « ${section} » n’est pas une ancre de cours.md`);
      }
    };

    // fiche.md
    let fiche: ChapitreDetail['fiche'] = null;
    if (existsSync(chemin('fiche.md'))) {
      const signalerFiche = pour(fichier('fiche.md'));
      const r = rendreFiche(lireTexte(chemin('fiche.md')));
      for (const m of r.messages) signalerFiche(m.niveau, m.message, m.ligne);
      fiche = { intro: r.intro, parties: r.parties, horsCours: r.horsCours };
      passagesFiche = r.passages;
      formules ||= r.formules;
    }

    // schemas.md
    const schemas: SchemaDetail[] = [];
    if (existsSync(chemin('schemas.md'))) {
      const signalerSchemas = pour(fichier('schemas.md'));
      const r = lireSchemas(lireTexte(chemin('schemas.md')));
      for (const m of r.messages) signalerSchemas(m.niveau, m.message, m.ligne);
      for (const s of r.schemas) {
        schemas.push({ titre: s.titre, ancre: s.ancre, code: s.code, legende: s.legende });
        schemasAVerifier.push({ fichier: fichier('schemas.md'), ligne: s.ligne, titre: s.titre, code: s.code });
      }
      if (schemas.length > LIMITES.schemas.max) {
        signalerSchemas('avertissement', `${schemas.length} schémas : ${LIMITES.schemas.max} au maximum par chapitre`);
      }
    }

    // flashcards.json
    const cartes: CarteDetail[] = [];
    if (existsSync(chemin('flashcards.json'))) {
      const signalerCartes = pour(fichier('flashcards.json'));
      const lues = lireListeJson(chemin('flashcards.json'), schemaCarte, 'carte', signalerCartes);
      const rectos = new Map<string, string>();
      // Mots-clés des versos pour le correcteur des questions courtes (partage/correcteur.ts).
      const frequentsVersos = motsFrequents(lues.map((c) => c.verso));
      for (const c of lues) {
        noterIdentifiant(c.id, fichier('flashcards.json'), signalerCartes);
        verifierSection(c.section, signalerCartes, `carte ${c.id}`);
        const recto = rendreEnLigne(c.recto);
        const verso = rendreEnLigne(c.verso);
        for (const m of [...recto.messages, ...verso.messages]) signalerCartes(m.niveau, `carte ${c.id} : ${m.message}`);
        formules ||= recto.formules || verso.formules;
        const cleRecto = normaliser(recto.texte);
        const doublon = rectos.get(cleRecto);
        if (doublon) signalerCartes('avertissement', `carte ${c.id} : même recto que la carte ${doublon}`);
        rectos.set(cleRecto, c.id);
        if (verso.texte.length > LIMITES.longueurVerso) {
          signalerCartes('avertissement', `carte ${c.id} : réponse longue (${verso.texte.length} caractères), deux lignes au maximum`);
        }
        cartes.push({
          id: c.id,
          type: c.type,
          recto: recto.html,
          verso: verso.html,
          section: c.section,
          tags: c.tags ?? [],
          cles: clesDe(c.verso, c.recto, frequentsVersos),
        });
        textesCartes.push({ id: c.id, recto: recto.texte, verso: verso.texte });
      }
      if (lues.length < LIMITES.cartes.min || lues.length > LIMITES.cartes.max) {
        signalerCartes(
          'avertissement',
          `${lues.length} cartes : on en attend entre ${LIMITES.cartes.min} et ${LIMITES.cartes.max} selon la densité du cours`,
        );
      }
    }

    // quiz.json
    const quiz: QuestionDetail[] = [];
    if (existsSync(chemin('quiz.json'))) {
      const signalerQuiz = pour(fichier('quiz.json'));
      const lues = lireListeJson(chemin('quiz.json'), schemaQuestion, 'question', signalerQuiz);
      for (const q of lues) {
        noterIdentifiant(q.id, fichier('quiz.json'), signalerQuiz);
        verifierSection(q.section, signalerQuiz, `question ${q.id}`);
        const question = rendreEnLigne(q.question);
        const explication = rendreEnLigne(q.explication);
        const choix = q.choix.map((c) => rendreEnLigne(c));
        for (const r of [question, explication, ...choix]) {
          for (const m of r.messages) signalerQuiz(m.niveau, `question ${q.id} : ${m.message}`);
          formules ||= r.formules;
        }
        if (new Set(choix.map((c) => normaliser(c.texte))).size < choix.length) {
          signalerQuiz('erreur', `question ${q.id} : deux propositions identiques`);
        }
        quiz.push({
          id: q.id,
          question: question.html,
          choix: choix.map((c) => c.html),
          bonneReponse: q.bonneReponse,
          explication: explication.html,
          section: q.section,
        });
      }
      if (lues.length < LIMITES.questions.min || lues.length > LIMITES.questions.max) {
        signalerQuiz(
          'avertissement',
          `${lues.length} questions : on en attend entre ${LIMITES.questions.min} et ${LIMITES.questions.max}`,
        );
      }
      if (lues.length >= 4 && new Set(lues.map((q) => q.bonneReponse)).size === 1) {
        signalerQuiz('avertissement', 'la bonne réponse est toujours à la même place : la faire varier');
      }
    }

    // controle.json (facultatif) : questions rédigées des mini-contrôles
    const controle: QuestionControleDetail[] = [];
    if (existsSync(chemin('controle.json'))) {
      const signalerControle = pour(fichier('controle.json'));
      const lues = lireListeJson(chemin('controle.json'), schemaQuestionControle, 'question', signalerControle);
      const consignes = new Map<string, string>();
      // Mots-clés des éléments attendus pour le correcteur automatique (partage/correcteur.ts).
      const frequentsAttendus = motsFrequents(lues.flatMap((q) => q.attendus));
      for (const q of lues) {
        noterIdentifiant(q.id, fichier('controle.json'), signalerControle);
        verifierSection(q.section, signalerControle, `question ${q.id}`);
        const consigne = rendreEnLigne(q.consigne);
        const corrige = rendreEnLigne(q.corrige);
        const attendus = q.attendus.map((a) => rendreEnLigne(a));
        for (const r of [consigne, corrige, ...attendus]) {
          for (const m of r.messages) signalerControle(m.niveau, `question ${q.id} : ${m.message}`);
          formules ||= r.formules;
        }
        if (new Set(attendus.map((a) => normaliser(a.texte))).size < attendus.length) {
          signalerControle('erreur', `question ${q.id} : deux attendus identiques`);
        }
        const cleConsigne = normaliser(consigne.texte);
        const doublon = consignes.get(cleConsigne);
        if (doublon) signalerControle('avertissement', `question ${q.id} : même consigne que la question ${doublon}`);
        consignes.set(cleConsigne, q.id);
        controle.push({
          id: q.id,
          type: q.type,
          consigne: consigne.html,
          attendus: attendus.map((a) => a.html),
          cles: q.attendus.map((a) => clesDe(a, q.consigne, frequentsAttendus)),
          corrige: corrige.html,
          section: q.section,
        });
      }
      if (lues.length < LIMITES.controle.min || lues.length > LIMITES.controle.max) {
        signalerControle(
          'avertissement',
          `${lues.length} questions de contrôle : on en attend entre ${LIMITES.controle.min} et ${LIMITES.controle.max}`,
        );
      }
    }

    details[cle] = { cle, cours, fiche, schemas, cartes, quiz, controle, formules };
    recherche.push({ id: `c:${cle}`, type: 'chapitre', cle, titre: meta.titre, texte: '', ancre: null });
    const ajouterPassages = (type: 'cours' | 'fiche', passages: PassageTexte[]) =>
      passages.forEach((p, n) =>
        recherche.push({
          id: `${type === 'cours' ? 'p' : 'f'}:${cle}:${n}`,
          type,
          cle,
          titre: p.titre ?? '',
          texte: p.texte,
          ancre: p.ancre,
          ...(p.parent ? { parent: p.parent } : {}),
        }),
      );
    ajouterPassages('cours', passagesCours);
    ajouterPassages('fiche', passagesFiche);
    for (const k of textesCartes) {
      recherche.push({ id: `k:${k.id}`, type: 'carte', cle, titre: k.recto, texte: k.verso, ancre: k.id });
    }
    return {
      cle,
      matiere: idMatiere,
      dossier,
      niveau: meta.niveau,
      titre: meta.titre,
      ordre: meta.ordre,
      origine: meta.origine,
      dateCours: meta.dateCours ?? null,
      derniereMiseAJour: meta.derniereMiseAJour,
      references: meta.references,
      onglets: {
        fiche: fiche !== null && (fiche.parties.length > 0 || fiche.intro !== null),
        cours: cours !== null,
        schemas: schemas.length,
        cartes: cartes.length,
        quiz: quiz.length,
        controle: controle.length,
      },
      aVerifier: nbAVerifier,
      cartes: cartes.map((c) => ({ id: c.id, type: c.type })),
      questions: quiz.map((q) => q.id),
      controle: controle.map((q) => ({ id: q.id, points: q.attendus.length })),
      photos,
      demo: idMatiere === 'demo',
    };
  }

  // Dossiers de photos sans chapitre correspondant
  for (const idMatiere of sousDossiers(dossierSources)) {
    if (idMatiere === DOSSIER_BAC) continue;
    for (const dossier of sousDossiers(path.join(dossierSources, idMatiere))) {
      if (!existsSync(path.join(dossierContenu, idMatiere, dossier))) {
        pour(relatif(racine, path.join(dossierSources, idMatiere, dossier)))(
          'avertissement',
          'photos sans chapitre correspondant dans contenu/',
        );
      }
    }
  }

  // --- Dates du compte à rebours fournies avec le contenu ---
  let dates: DateEvenement[] = [];
  const cheminDates = path.join(dossierContenu, 'dates.json');
  if (existsSync(cheminDates)) dates = lireJson(cheminDates, schemaDates, pour(relatif(racine, cheminDates))) ?? [];

  // --- Tri et index ---
  const ordreMatiere = (id: string) => matieresParId.get(id)?.ordre ?? Number.MAX_SAFE_INTEGER;
  chapitres.sort(
    (a, b) =>
      ordreMatiere(a.matiere) - ordreMatiere(b.matiere) ||
      ORDRE_NIVEAU[a.niveau] - ORDRE_NIVEAU[b.niveau] ||
      a.ordre - b.ordre ||
      a.titre.localeCompare(b.titre, 'fr'),
  );
  const ordresParGroupe = new Map<string, string>();
  for (const c of chapitres) {
    const groupe = `${c.matiere}/${c.niveau}/${c.ordre}`;
    const autre = ordresParGroupe.get(groupe);
    if (autre) {
      pour(`contenu/${c.cle}/meta.json`)('avertissement', `même ordre (${c.ordre}) que le chapitre ${autre}`);
    }
    ordresParGroupe.set(groupe, c.cle);
  }
  const rangChapitre = new Map(chapitres.map((c, i) => [c.cle, i]));
  aVerifier.sort((a, b) => (rangChapitre.get(a.cle) ?? 0) - (rangChapitre.get(b.cle) ?? 0) || a.numero - b.numero);

  const matieresIndex: MatiereIndex[] = [...matieres]
    .sort((a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, 'fr'))
    .map((m) => ({
      ...m,
      couleurs: couleursMatiere(m.couleur),
      chapitres: chapitres.filter((c) => c.matiere === m.id).map((c) => c.cle),
    }));

  // --- Espace Bac ---
  const bac = lireBac();

  function lireBac(): DetailBac {
    const dossierBac = path.join(dossierContenu, DOSSIER_BAC);
    for (const f of fichiersDe(dossierBac)) {
      if (!FICHIERS_BAC.includes(f)) {
        pour(relatif(racine, path.join(dossierBac, f)))('avertissement', `fichier ignoré : contenu/bac/ ne contient que ${FICHIERS_BAC.join(' et ')}`);
      }
    }
    for (const d of sousDossiers(dossierBac)) {
      pour(relatif(racine, path.join(dossierBac, d)))('avertissement', 'dossier ignoré : contenu/bac/ ne contient pas de dossier');
    }
    const francais = lireBacFrancais(path.join(dossierBac, 'francais.json'));
    const maths = lireBacMaths(path.join(dossierBac, 'maths.json'));
    // Photos du récapitulatif : seulement dans sources/bac/francais/, déclarées dans francais.json.
    const sourcesBac = path.join(dossierSources, DOSSIER_BAC);
    for (const d of sousDossiers(sourcesBac)) {
      if (d === 'francais' && francais) continue;
      pour(relatif(racine, path.join(sourcesBac, d)))(
        'avertissement',
        d === 'francais' ? 'photos sans fichier contenu/bac/francais.json' : 'dossier ignoré : seul sources/bac/francais/ est lu',
      );
    }
    const htmls = [
      ...(francais?.textes.map((t) => t.titre) ?? []),
      ...(francais?.oeuvres.flatMap((o) => [o.titre, o.resume?.html ?? '']) ?? []),
      ...(francais?.methodes.map((m) => m.html) ?? []),
      ...(maths?.formules.flatMap((g) => g.cartes.flatMap((k) => [k.recto, k.verso])) ?? []),
      ...(maths?.methodes.map((m) => m.html) ?? []),
    ];
    return { francais, maths, formules: htmls.some(contientFormule) };
  }

  /** Vérifie la matière d'un fichier du bac et rend ses chapitres, dans l'ordre. */
  function matiereBac(idMatiere: string, signaler: Signaler): ChapitreIndex[] {
    if (!matieresParId.has(idMatiere)) {
      signaler('erreur', `matière « ${idMatiere} » absente de contenu/matieres.json`);
      return [];
    }
    return chapitres.filter((c) => c.matiere === idMatiere);
  }

  /** Vérifie la clé de chapitre d'un texte, d'une œuvre ou d'un chapitre de maths. */
  function chapitreBac(cle: string, idMatiere: string, quoi: string, signaler: Signaler): ChapitreDetail | null {
    const detail = details[cle];
    if (!detail) {
      signaler('erreur', `${quoi} : chapitre « ${cle} » introuvable dans contenu/`);
      return null;
    }
    if (!cle.startsWith(`${idMatiere}/`)) signaler('avertissement', `${quoi} : le chapitre « ${cle} » n’est pas dans la matière « ${idMatiere} »`);
    return detail;
  }

  function methodesDe(liste: ChapitreIndex[]): MethodeBac[] {
    return liste.flatMap((c) => (methodesParChapitre.get(c.cle) ?? []).map((m) => ({ cle: c.cle, ...m })));
  }

  /** Champ de texte facultatif rendu en HTML en ligne (italique, formules). */
  function enLigne(valeur: string | undefined, quoi: string, signaler: Signaler): { html: string; texte: string } | null {
    if (valeur === undefined) return null;
    const r = rendreEnLigne(valeur);
    for (const m of r.messages) signaler(m.niveau, `${quoi} : ${m.message}`);
    return { html: r.html, texte: r.texte };
  }

  function lireBacFrancais(chemin: string): BacFrancais | null {
    if (!existsSync(chemin)) return null;
    const fichier = relatif(racine, chemin);
    const signaler = pour(fichier);
    const brut = lireJson(chemin, schemaBacFrancais, signaler);
    if (!brut) return null;
    const chapitresMatiere = matiereBac(brut.matiere, signaler);

    // Photos ou PDF du récapitulatif
    const prefixe = `sources/${DOSSIER_BAC}/francais/`;
    const photos: PhotoSource[] = [];
    for (const source of brut.sources ?? []) {
      const nom = path.posix.basename(source);
      const type = typePhoto(nom);
      if (!source.startsWith(prefixe)) signaler('avertissement', `photo « ${source} » rangée hors de ${prefixe}`);
      if (!type) {
        signaler('erreur', `format non pris en charge pour « ${source} » (JPEG, PNG, WebP ou PDF)`);
        continue;
      }
      if (!existsSync(path.join(racine, source))) {
        signaler('erreur', `photo introuvable : ${source}`);
        continue;
      }
      photos.push({ src: `/${source}`, nom, type });
    }
    for (const f of fichiersDe(path.join(racine, prefixe))) {
      if (!(brut.sources ?? []).includes(`${prefixe}${f}`)) {
        pour(`${prefixe}${f}`)('avertissement', 'photo absente de « sources » dans contenu/bac/francais.json');
      }
    }

    // Textes du récapitulatif
    const textes: TexteBac[] = [];
    const numeros = new Map<number, string>();
    for (const t of validerListe(brut.textes ?? [], schemaTexteBac, 'texte', signaler)) {
      const quoi = `texte ${t.id}`;
      noterIdentifiant(t.id, fichier, signaler);
      const autre = numeros.get(t.numero);
      if (autre) signaler('avertissement', `${quoi} : même numéro (${t.numero}) que le texte ${autre}`);
      numeros.set(t.numero, t.id);
      const detail = t.chapitre ? chapitreBac(t.chapitre, brut.matiere, quoi, signaler) : null;
      let titreSection: string | null = null;
      if (t.section) {
        if (!t.chapitre) signaler('erreur', `${quoi} : « section » sans « chapitre »`);
        else if (detail) {
          const entree = detail.cours?.sommaire.find((e) => e.ancre === t.section);
          if (!entree) signaler('erreur', `${quoi} : la section « ${t.section} » n’est pas une ancre de cours.md du chapitre`);
          titreSection = entree?.titre ?? null;
        }
      }
      const titre = enLigne(t.titre, quoi, signaler)!;
      textes.push({
        id: t.id,
        numero: t.numero,
        titre: titre.html,
        titreTexte: titre.texte,
        auteur: enLigne(t.auteur, quoi, signaler)?.html ?? null,
        oeuvre: enLigne(t.oeuvre, quoi, signaler)?.html ?? null,
        objetEtude: t.objetEtude ?? null,
        parcours: t.parcours ?? null,
        chapitre: detail ? t.chapitre! : null,
        section: detail && titreSection ? t.section! : null,
        titreSection,
      });
    }
    textes.sort((a, b) => a.numero - b.numero);

    // Œuvres
    const oeuvres: OeuvreBac[] = [];
    for (const o of validerListe(brut.oeuvres ?? [], schemaOeuvreBac, 'œuvre', signaler)) {
      const quoi = `œuvre ${o.id}`;
      noterIdentifiant(o.id, fichier, signaler);
      const detail = o.chapitre ? chapitreBac(o.chapitre, brut.matiere, quoi, signaler) : null;
      let resume: OeuvreBac['resume'] = null;
      if (o.resume) {
        if (!o.chapitre) signaler('erreur', `${quoi} : « resume » sans « chapitre »`);
        else if (detail) {
          if (!detail.fiche) signaler('erreur', `${quoi} : le chapitre n’a pas de fiche.md où prendre le résumé`);
          else if (o.resume === RESUME_HORS_COURS) {
            if (detail.fiche.horsCours) resume = { html: detail.fiche.horsCours, horsCours: true, ancre: null };
            else signaler('erreur', `${quoi} : « resume » vaut « ${RESUME_HORS_COURS} » mais la fiche n’a pas de bloc :::hors-cours`);
          } else {
            const partie = detail.fiche.parties.find((p) => p.ancre === o.resume);
            if (partie) resume = { html: partie.html, horsCours: false, ancre: partie.ancre };
            else signaler('erreur', `${quoi} : « ${o.resume} » n’est pas une partie « ## » de la fiche du chapitre`);
          }
        }
      }
      const titre = enLigne(o.titre, quoi, signaler)!;
      oeuvres.push({
        id: o.id,
        titre: titre.html,
        titreTexte: titre.texte,
        auteur: enLigne(o.auteur, quoi, signaler)?.html ?? null,
        objetEtude: o.objetEtude ?? null,
        parcours: o.parcours ?? null,
        nature: o.nature ?? null,
        chapitre: detail ? o.chapitre! : null,
        resume,
      });
    }
    if (textes.length === 0 && oeuvres.length === 0) signaler('avertissement', 'aucun texte ni aucune œuvre');
    return { matiere: brut.matiere, photos, textes, oeuvres, methodes: methodesDe(chapitresMatiere) };
  }

  function lireBacMaths(chemin: string): BacMaths | null {
    if (!existsSync(chemin)) return null;
    const signaler = pour(relatif(racine, chemin));
    const brut = lireJson(chemin, schemaBacMaths, signaler);
    if (!brut) return null;
    const chapitresMatiere = matiereBac(brut.matiere, signaler);
    let retenus: ChapitreIndex[];
    if (brut.chapitres) {
      const vus = new Set<string>();
      retenus = [];
      for (const cle of brut.chapitres) {
        if (vus.has(cle)) signaler('avertissement', `chapitre « ${cle} » listé deux fois`);
        vus.add(cle);
        if (chapitreBac(cle, brut.matiere, 'chapitres', signaler) && !retenus.some((c) => c.cle === cle)) {
          retenus.push(chapitres.find((c) => c.cle === cle)!);
        }
      }
    } else {
      retenus = chapitresMatiere.filter((c) => c.niveau === 'premiere');
    }
    const formules = retenus
      .map((c) => ({
        cle: c.cle,
        cartes: details[c.cle].cartes
          .filter((k) => k.type === 'formule')
          .map((k) => ({ id: k.id, recto: k.recto, verso: k.verso, section: k.section })),
      }))
      .filter((g) => g.cartes.length > 0);
    return { matiere: brut.matiere, chapitres: retenus.map((c) => c.cle), formules, methodes: methodesDe(retenus) };
  }

  const dernieres = chapitres.map((c) => c.derniereMiseAJour).sort();
  const index: IndexContenu = {
    genereLe: (options.maintenant ?? new Date()).toISOString(),
    derniereMiseAJour: dernieres.length ? dernieres[dernieres.length - 1] : null,
    matieres: matieresIndex,
    chapitres: Object.fromEntries(chapitres.map((c) => [c.cle, c])),
    aVerifier,
    dates,
    stats: {
      matieres: matieresIndex.length,
      chapitres: chapitres.length,
      cartes: chapitres.reduce((s, c) => s + c.onglets.cartes, 0),
      questions: chapitres.reduce((s, c) => s + c.onglets.quiz, 0),
    },
    bac: {
      francais: bac.francais && {
        matiere: bac.francais.matiere,
        textes: bac.francais.textes.map((t) => t.id),
        oeuvres: bac.francais.oeuvres.length,
        methodes: bac.francais.methodes.length,
      },
      maths: bac.maths && {
        matiere: bac.maths.matiere,
        chapitres: bac.maths.chapitres,
        formules: bac.maths.formules.reduce((n, g) => n + g.cartes.length, 0),
        methodes: bac.maths.methodes.length,
      },
    },
  };
  // Recherche : dans l'ordre des chapitres de l'index.
  recherche.sort((a, b) => (rangChapitre.get(a.cle) ?? 0) - (rangChapitre.get(b.cle) ?? 0));
  return { index, details, messages, schemas: schemasAVerifier, recherche, bac };
}

/** Taille d'un dossier en octets (pour le compte rendu du vérificateur). */
export function tailleDossier(dossier: string): number {
  if (!existsSync(dossier)) return 0;
  let total = 0;
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, e.name);
    total += e.isDirectory() ? tailleDossier(chemin) : statSync(chemin).size;
  }
  return total;
}
