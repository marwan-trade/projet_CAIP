// Analyse hybride d'une candidature.
//
// 1. La NOTE vient uniquement de règles fixes (grille CAIP) : elle est stable,
//    explicable et gratuite. Le CV et la lettre ont chacun leur note sur 100.
// 2. Les règles repèrent aussi les phrases faibles (sans verbe d'action, sans
//    résultat, trop générales). Ces phrases seules pourront être réécrites par
//    l'IA (voir ia.js), puis acceptées ou refusées une à une par le candidat.

export const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const echapper = (m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contient = (texte, mots) => mots.some((m) => new RegExp(`(^|[^a-z])${echapper(m)}`, 'm').test(texte));
const nbMots = (s) => String(s || '').split(/\s+/).filter(Boolean).length;

const SECTIONS = {
  experience: ['experience', 'experiences professionnelles', 'parcours professionnel', 'stage', 'stages', 'emploi', 'work experience'],
  formation: ['formation', 'diplome', 'diplomes', 'etudes', 'education', 'licence', 'master', 'baccalaureat', 'bts', 'dut'],
  competences: ['competences', 'savoir-faire', 'aptitudes', 'skills', 'informatique'],
  langues: ['langues', 'languages'],
};
const LIBELLE_SECTION = { experience: 'Expérience', formation: 'Formation', competences: 'Compétences', langues: 'Langues' };

export const VERBES = [
  'gere', 'organise', 'realise', 'developpe', 'encadre', 'pilote', 'coordonne', 'concu', 'mis en place',
  'ameliore', 'redige', 'analyse', 'negocie', 'forme', 'supervise', 'optimise', 'cree', 'suivi', 'traite',
  'accueilli', 'conseille', 'vendu', 'prepare', 'controle', 'assure', 'participe', 'contribue', 'lance',
  'installe', 'repare', 'diagnostique', 'depanne', 'saisi', 'rapproche', 'livre', 'reduit', 'augmente',
  'planifie', 'etabli', 'verifie', 'tenu', 'classe', 'enregistre', 'reorganise', 'automatise', 'resolu',
  'configure', 'assiste', 'deploye', 'maintenu', 'conduit', 'effectue', 'vendu', 'reussi', 'obtenu',
];
const OUTILS = [
  'excel', 'word', 'powerpoint', 'outlook', 'office', 'sage', 'ciel', 'sap', 'odoo', 'quickbooks', 'erp',
  'python', 'java', 'javascript', 'sql', 'php', 'html', 'react', 'autocad', 'photoshop', 'canva',
  'google', 'crm', 'salesforce', 'linux', 'windows', 'git', 'cisco', 'wms', 'caces', 'multimetre', 'gmao',
];
const MOTS_VIDES = new Set(('de du des la le les en et a au aux un une pour chez d l sur par avec dans vos votre nos notre ' +
  'est sont etre avoir ou qui que quoi dont ce cet cette ces se sa son ses leur leurs plus tres afin ainsi nous vous ils elles ' +
  'il elle on je tu mon ma mes ton ta tes pas ne sous entre vers tout tous toute toutes comme mais donc car poste profil ' +
  'candidat candidate recherche recherchons offre mission missions h/f etc ans annee annees bonne bon bonnes ' +
  'societe recrute recrutons plateforme entreprise sein equipe apprecie appreciee exige exigee souhaite souhaitee djibouti ' +
  'experience maitrise sens profil competences niveau minimum idealement logiciel logiciels documents travail').split(' '));

// Résultat d'un critère : points obtenus sur un maximum.
const critere = (nom, points, max, conseil) => ({ nom, points: Math.round(points), max, ok: points >= max, conseil: points >= max ? null : conseil });

function verdictDe(score) {
  return score >= 85 ? 'Excellente' : score >= 70 ? 'Bonne, quelques détails' : score >= 50 ? 'Bonne base, à affiner' : 'À retravailler';
}

// Découpe un texte en paragraphes (une ligne du DOCX = un paragraphe).
export const paragraphes = (texte) => String(texte || '').split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

// ---------------------------------------------------------------------------
// CV : grille sur 100
// ---------------------------------------------------------------------------
function analyserCv(brut, poste, motsPoste) {
  const t = sansAccents(brut);
  const n = nbMots(brut);
  const forts = [];
  const faibles = [];
  const recos = [];

  if (n < 30) {
    return {
      lisible: false,
      score: 0,
      verdict: 'CV illisible',
      criteres: [],
      forts: ['Votre CV a bien été reçu.'],
      faibles: ['Le texte du CV n’a pas pu être lu : il s’agit peut-être d’une image ou d’un scan.'],
      recos: [{ priorite: 'haute', section: 'Format', titre: 'Déposez un CV au format texte', detail: 'Enregistrez votre CV depuis Word (DOCX) ou en PDF « texte », pas une photo ni un scan, puis relancez l’analyse.' }],
    };
  }

  const criteres = [];
  // Titre du poste en haut (12) : tous les mots du poste dans les 3 premières lignes.
  const debut = sansAccents(paragraphes(brut).slice(0, 3).join(' '));
  const enHaut = motsPoste.length > 0 && motsPoste.every((m) => debut.includes(m));
  criteres.push(critere('Poste visé en titre', enHaut ? 12 : 0, 12));
  if (enHaut) forts.push('Le poste visé apparaît en haut du CV.');
  else {
    faibles.push('Le poste visé n’apparaît pas en haut du CV.');
    recos.push({ priorite: 'haute', section: 'Profil', titre: 'Ajoutez le poste visé en titre', detail: `Écrivez « ${poste} » sous votre nom : le recruteur voit tout de suite ce que vous cherchez.` });
  }

  // Coordonnées (10)
  const email = brut.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i)?.[0] || '';
  const tel = /(\+?\d[\d .-]{7,}\d)/.test(brut);
  const pro = email && /[._-]/.test(email.split('@')[0]) && !/\d{3,}/.test(email.split('@')[0]);
  criteres.push(critere('Coordonnées', (email ? 4 : 0) + (tel ? 4 : 0) + (pro ? 2 : 0), 10));
  if (email && tel) forts.push('Coordonnées complètes : e-mail et téléphone.');
  if (!email || !tel) {
    faibles.push(!email ? 'Adresse e-mail absente.' : 'Numéro de téléphone absent.');
    recos.push({ priorite: 'haute', section: 'Coordonnées', titre: !email ? 'Indiquez votre adresse e-mail' : 'Indiquez votre numéro de téléphone', detail: 'Le recruteur doit pouvoir vous joindre : placez vos coordonnées en haut du CV.' });
  } else if (!pro) {
    recos.push({ priorite: 'basse', section: 'Coordonnées', titre: 'Utilisez une adresse e-mail professionnelle', detail: 'Préférez prenom.nom@…, sans surnom ni longue suite de chiffres.' });
  }

  // Rubriques (25)
  const poids = { experience: 8, formation: 8, competences: 6, langues: 3 };
  const manquantes = Object.keys(SECTIONS).filter((s) => !contient(t, SECTIONS[s]));
  criteres.push(critere('Rubriques essentielles', Object.keys(poids).reduce((s, k) => s + (manquantes.includes(k) ? 0 : poids[k]), 0), 25));
  if (!manquantes.length) forts.push('Toutes les rubriques attendues : expérience, formation, compétences, langues.');
  else {
    const noms = manquantes.map((m) => LIBELLE_SECTION[m]);
    faibles.push(`Rubrique${noms.length > 1 ? 's' : ''} absente${noms.length > 1 ? 's' : ''} : ${noms.join(', ')}.`);
    recos.push({ priorite: manquantes.includes('experience') || manquantes.includes('formation') ? 'haute' : 'moyenne', section: 'Structure', titre: `Ajoutez la rubrique ${noms.join(' et ')}`, detail: 'Des rubriques claires aident le recruteur à trouver l’essentiel en quelques secondes.' });
  }

  // Résultats chiffrés (15)
  const chiffres = (brut.match(/\d+\s?(%|€|fdj|\$|k\b|clients?|factures?|personnes?|dossiers?|ventes?|projets?|heures?|postes?|appels?|colis|tickets?|interventions?|machines?|agents?|m²|tonnes?|comptes?|references?|références?|livraisons?|commandes?|conteneurs?|utilisateurs?|employes?|employés?|logements?|convoyeurs?|pannes?|declarations?|déclarations?)/gi) || []).length;
  criteres.push(critere('Résultats chiffrés', chiffres >= 5 ? 15 : chiffres >= 3 ? 11 : chiffres >= 1 ? 6 : 0, 15));
  if (chiffres >= 5) forts.push('Des résultats concrets et chiffrés.');
  else {
    faibles.push(chiffres ? 'Peu de résultats chiffrés.' : 'Aucun résultat chiffré.');
    recos.push({ priorite: chiffres >= 3 ? 'basse' : chiffres ? 'moyenne' : 'haute', section: 'Expérience', titre: 'Chiffrez vos réalisations', detail: 'Remplacez une tâche par un résultat mesurable : « 120 factures traitées par mois », « 15 postes installés ».' });
  }

  // Verbes d'action (10)
  const verbes = VERBES.filter((v) => t.includes(v)).length;
  criteres.push(critere('Verbes d’action', verbes >= 5 ? 10 : verbes >= 3 ? 6 : verbes >= 1 ? 3 : 0, 10));
  if (verbes >= 5) forts.push('Des verbes d’action qui rendent vos missions concrètes.');
  else {
    faibles.push('Missions décrites sans assez de verbes d’action.');
    recos.push({ priorite: 'moyenne', section: 'Expérience', titre: 'Commencez chaque mission par un verbe d’action', detail: '« Géré », « Organisé », « Installé », « Accueilli » : le recruteur comprend mieux votre rôle.' });
  }

  // Outils (10)
  const outils = OUTILS.filter((o) => contient(t, [o])).length;
  criteres.push(critere('Outils et logiciels', outils >= 3 ? 10 : outils >= 1 ? 5 : 0, 10));
  if (outils >= 3) forts.push('Outils et logiciels cités.');
  else {
    faibles.push('Compétences techniques trop générales.');
    recos.push({ priorite: 'haute', section: 'Compétences', titre: 'Citez vos logiciels et outils', detail: `Indiquez les outils utiles pour le poste de ${poste} et votre niveau pour chacun.` });
  }

  // Dates (8)
  const annees = (brut.match(/\b(19|20)\d{2}\b/g) || []).length;
  criteres.push(critere('Parcours daté', annees >= 4 ? 8 : annees >= 2 ? 4 : 0, 8));
  if (annees >= 4) forts.push('Parcours daté, facile à suivre.');
  else {
    faibles.push('Expériences ou formations sans dates.');
    recos.push({ priorite: 'moyenne', section: 'Mise en page', titre: 'Datez chaque expérience et formation', detail: 'Indiquez au moins l’année de début et de fin, du plus récent au plus ancien.' });
  }

  // Longueur (10)
  const bonne = n >= 150 && n <= 650;
  const moyenne = (n >= 100 && n < 150) || (n > 650 && n <= 900);
  criteres.push(critere('Longueur', bonne ? 10 : moyenne ? 5 : 0, 10));
  if (bonne) forts.push('Longueur adaptée, lecture rapide.');
  else {
    faibles.push(n < 150 ? 'CV très court : il manque des informations.' : 'CV trop long pour une lecture rapide.');
    recos.push(n < 150
      ? { priorite: 'moyenne', section: 'Contenu', titre: 'Étoffez votre CV', detail: 'Détaillez vos stages, projets et compétences : chaque expérience compte.' }
      : { priorite: 'moyenne', section: 'Mise en page', titre: 'Réduisez à une seule page', detail: 'Regroupez les formations secondaires et supprimez les détails anciens.' });
  }

  const score = Math.max(0, Math.min(100, criteres.reduce((s, c) => s + c.points, 0)));
  return { lisible: true, score, verdict: verdictDe(score), criteres, forts, faibles, recos };
}

// ---------------------------------------------------------------------------
// Lettre : grille sur 100
// ---------------------------------------------------------------------------
function analyserLettre(brut, poste, motsPoste) {
  const l = sansAccents(brut);
  const n = nbMots(brut);
  const forts = [];
  const faibles = [];
  const recos = [];

  if (n < 30) {
    return {
      lisible: false, score: 0, verdict: 'Lettre illisible', criteres: [],
      forts: ['Votre lettre a bien été reçue.'],
      faibles: ['Le texte de la lettre n’a pas pu être lu : il s’agit peut-être d’une image ou d’un scan.'],
      recos: [{ priorite: 'haute', section: 'Format', titre: 'Déposez une lettre au format texte', detail: 'Enregistrez votre lettre depuis Word (DOCX) ou en PDF « texte », puis relancez l’analyse.' }],
    };
  }
  const criteres = [];
  const ajoute = (nom, ok, max, fort, faible, reco, partiel = 0) => {
    const pts = ok === true ? max : ok === 'partiel' ? partiel : 0;
    criteres.push(critere(nom, pts, max));
    if (ok === true) { if (fort) forts.push(fort); } else {
      if (faible) faibles.push(faible);
      if (reco) recos.push(reco);
    }
  };

  ajoute('Formule d’appel', /(madame|monsieur)/.test(l.slice(0, 600)), 10,
    'Formule d’appel présente.', 'Pas de formule d’appel.',
    { priorite: 'moyenne', section: 'Structure', titre: 'Commencez par « Madame, Monsieur, »', detail: 'Ou par le nom du recruteur si vous le connaissez.' });

  const cite = motsPoste.length > 0 && motsPoste.filter((m) => l.includes(m)).length >= Math.ceil(motsPoste.length / 2);
  ajoute('Poste cité', cite, 15, 'La lettre cite le poste visé.', 'La lettre ne cite pas le poste visé.',
    { priorite: 'haute', section: 'Ciblage', titre: 'Citez le poste dès le premier paragraphe', detail: `Par exemple : « Je vous propose ma candidature au poste de ${poste}. »` });

  const entreprise = /(votre entreprise|votre societe|votre structure|votre etablissement|votre equipe|vos clients|vos services|chez vous|votre agence|votre enseigne|votre magasin|votre boutique|votre cabinet)/.test(l);
  ajoute('Lien avec l’entreprise', entreprise, 10, 'Vous parlez de l’entreprise, pas seulement de vous.', 'La lettre ne parle pas de l’entreprise.',
    { priorite: 'moyenne', section: 'Ciblage', titre: 'Montrez ce que vous apportez à l’entreprise', detail: 'Une phrase sur l’entreprise et ce que vous pouvez lui apporter montre que la lettre n’est pas générique.' });

  const exemples = (brut.match(/\d+/g) || []).length >= 1 || /(par exemple|lors de|pendant mon|durant mon|au cours de)/.test(l);
  ajoute('Exemples concrets', exemples, 15, 'Des exemples concrets appuient votre motivation.', 'Motivation affirmée sans exemple concret.',
    { priorite: 'haute', section: 'Contenu', titre: 'Donnez un exemple concret', detail: 'Racontez une situation réelle : ce que vous avez fait, et le résultat obtenu.' });

  const nbParagraphes = paragraphes(brut).filter((p) => nbMots(p) >= 15).length;
  ajoute('Paragraphes structurés', nbParagraphes >= 3 ? true : nbParagraphes === 2 ? 'partiel' : false, 10,
    'Lettre bien découpée en paragraphes.', 'Lettre en un seul bloc.',
    { priorite: 'moyenne', section: 'Structure', titre: 'Découpez en trois paragraphes', detail: 'Vous, eux, nous : votre profil, ce que vous savez de l’entreprise, puis la demande d’entretien.' }, 5);

  const longueur = n >= 200 && n <= 450 ? true : (n >= 120 && n < 200) || (n > 450 && n <= 600) ? 'partiel' : false;
  ajoute('Longueur', longueur, 15, 'Longueur adaptée.', n < 200 ? 'Lettre trop courte.' : 'Lettre trop longue.',
    { priorite: 'moyenne', section: 'Longueur', titre: n < 200 ? 'Développez un peu votre lettre' : 'Raccourcissez votre lettre', detail: 'Visez 250 à 400 mots : assez pour convaincre, assez court pour être lu.' }, 7);

  ajoute('Formule de politesse', /(salutations|cordialement|consideration|sentiments)/.test(l), 10,
    'Formule de politesse présente.', 'Pas de formule de politesse.',
    { priorite: 'basse', section: 'Structure', titre: 'Terminez par une formule de politesse', detail: '« Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées. »' });

  ajoute('Demande d’entretien', /(entretien|rencontrer|echanger|rencontre)/.test(l), 10,
    'Vous proposez un entretien.', 'Pas de demande d’entretien.',
    { priorite: 'moyenne', section: 'Conclusion', titre: 'Proposez un entretien', detail: '« Je serais heureux de vous présenter mon parcours lors d’un entretien. »' });

  const phrases = brut.split(/[.!?]+/).map(nbMots).filter((x) => x > 0);
  const moy = phrases.length ? phrases.reduce((a, b) => a + b, 0) / phrases.length : 0;
  ajoute('Phrases claires', moy <= 28, 5, null, 'Phrases trop longues.',
    { priorite: 'basse', section: 'Style', titre: 'Raccourcissez vos phrases', detail: 'Une idée par phrase : la lettre se lit plus facilement.' });

  const score = Math.max(0, Math.min(100, criteres.reduce((s, c) => s + c.points, 0)));
  return { lisible: true, score, verdict: verdictDe(score), criteres, forts, faibles, recos };
}

// ---------------------------------------------------------------------------
// Offre d'emploi : mots importants présents ou absents des documents
// ---------------------------------------------------------------------------
function comparerOffre(offre, textes, motsPoste = []) {
  const o = sansAccents(offre);
  if (nbMots(o) < 10) return null;
  const docs = sansAccents(textes.join(' '));
  // Un mot toujours écrit avec une majuscule est sans doute un nom propre
  // (nom de l'entreprise, ville) : ce n'est pas une compétence.
  const enMinuscule = new Set();
  for (const brut of String(offre).split(/[^A-Za-zÀ-ÿ0-9+#]+/)) if (brut && brut[0] === brut[0].toLowerCase()) enMinuscule.add(sansAccents(brut));
  const compte = new Map();
  for (const m of o.split(/[^a-z0-9+#]+/)) {
    if (m.length < 4 || MOTS_VIDES.has(m) || /^\d+$/.test(m) || motsPoste.includes(m) || !enMinuscule.has(m)) continue;
    compte.set(m, (compte.get(m) || 0) + 1);
  }
  // Les outils cités dans l'offre comptent toujours.
  for (const outil of OUTILS) if (contient(o, [outil])) compte.set(outil, (compte.get(outil) || 0) + 3);
  const mots = [...compte.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([m]) => m);
  const presents = mots.filter((m) => contient(docs, [m.slice(0, Math.max(4, m.length - 2))]));
  const manquants = mots.filter((m) => !presents.includes(m));
  return { presents, manquants, taux: mots.length ? Math.round((presents.length / mots.length) * 100) : 0 };
}

// ---------------------------------------------------------------------------
// Phrases à améliorer (candidates à une réécriture par l'IA)
// ---------------------------------------------------------------------------
const estTitre = (p) => nbMots(p) <= 4 || (p === p.toUpperCase() && /[A-Z]/.test(p));
const estCoordonnee = (p) => /@|\+?\d[\d .-]{7,}\d|linkedin|www\.|http/i.test(p);

export function phrasesFaibles(document, brut, max = 6) {
  const paras = paragraphes(brut);
  const sortie = [];
  paras.forEach((p, i) => {
    if (sortie.length >= max) return;
    const t = sansAccents(p);
    const mots = nbMots(p);
    if (document === 'cv') {
      // Seules les missions (lignes à puce) sont réécrites : titres, diplômes
      // et listes de compétences gardent leur forme.
      if (!/^[-•·*–]/.test(p) || estCoordonnee(p) || mots < 3 || mots > 40) return;
      const sansVerbe = !VERBES.some((v) => t.replace(/^[-•·*–\s]+/, '').startsWith(v));
      const sansChiffre = !/\d/.test(p);
      if (sansVerbe || sansChiffre) {
        sortie.push({ document, ordre: i, avant: p, raison: sansVerbe && sansChiffre ? 'Ni verbe d’action ni résultat' : sansVerbe ? 'Ne commence pas par un verbe d’action' : 'Aucun résultat chiffré' });
      }
    } else {
      if (mots < 12) return;
      const generique = /(je suis (tres )?(motive|dynamique|serieux|rigoureux|polyvalent)|je me permets de|suite a votre annonce|je pense avoir le profil|mes qualites)/.test(t);
      const sansExemple = !/\d/.test(p) && !/(par exemple|lors de|pendant|durant|au cours de)/.test(t);
      if (generique && sansExemple) sortie.push({ document, ordre: i, avant: p, raison: 'Phrase générique, sans exemple concret' });
    }
  });
  return sortie;
}

// ---------------------------------------------------------------------------
// Point d'entrée : un CV, une lettre, ou les deux
// ---------------------------------------------------------------------------
export function analyser({ cv = '', lettre = '', poste = '', offre = '' }) {
  const motsPoste = sansAccents(poste).split(/[^a-z0-9]+/).filter((m) => m.length > 2 && !MOTS_VIDES.has(m));
  const detail = {};
  if (cv) detail.cv = analyserCv(cv, poste, motsPoste);
  if (lettre) detail.lettre = analyserLettre(lettre, poste, motsPoste);
  detail.offre = offre ? comparerOffre(offre, [cv, lettre], motsPoste) : null;

  const docs = ['cv', 'lettre'].filter((d) => detail[d]);
  const score = Math.round(docs.reduce((s, d) => s + detail[d].score, 0) / docs.length);
  const recommandations = [];
  for (const d of docs) for (const r of detail[d].recos) recommandations.push({ ...r, document: d });
  if (detail.offre?.manquants.length) {
    recommandations.push({
      document: docs[0],
      priorite: detail.offre.taux < 50 ? 'haute' : 'moyenne',
      section: 'Offre d’emploi',
      titre: 'Reprenez les mots clés de l’offre que vous maîtrisez',
      detail: `L’offre parle de : ${detail.offre.manquants.slice(0, 6).join(', ')}. Si vous avez ces compétences, écrivez-les avec les mêmes mots.`,
    });
  }
  const ordre = { haute: 0, moyenne: 1, basse: 2 };
  recommandations.sort((a, b) => ordre[a.priorite] - ordre[b.priorite]);

  const candidates = [];
  if (detail.cv?.lisible) candidates.push(...phrasesFaibles('cv', cv));
  if (detail.lettre?.lisible) candidates.push(...phrasesFaibles('lettre', lettre, 3));

  const forts = docs.flatMap((d) => detail[d].forts);
  const faibles = docs.flatMap((d) => detail[d].faibles);
  // On garde dans `detail` la grille, sans les listes déjà stockées à part.
  const resume = {};
  for (const d of docs) resume[d] = { lisible: detail[d].lisible, score: detail[d].score, verdict: detail[d].verdict, criteres: detail[d].criteres, forts: detail[d].forts, faibles: detail[d].faibles };
  resume.offre = detail.offre;

  return {
    score,
    verdict: verdictDe(score),
    pointsForts: forts.length ? forts : ['Votre candidature est déposée : chaque correction vous rapproche du poste.'],
    aCorriger: faibles,
    recommandations,
    detail: resume,
    candidates,
  };
}
