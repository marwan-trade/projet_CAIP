// Pages publiques lisibles par Google : la même source sert au serveur
// (HTML envoyé aux moteurs de recherche) et à React (affichage aux visiteurs).
// Aucune balise JSX ici : ce fichier est importé tel quel par le serveur Node.
import { METIERS, MODELES_CV, LETTRES } from '../cv/catalogue.js';

export const NOM_SITE = 'CAIP';
export const SLOGAN = 'CV, lettre de motivation et préparation à l’entretien à Djibouti';
export const DESCRIPTION_SITE =
  'CAIP aide les chercheurs d’emploi à Djibouti : modèles de CV et de lettres de motivation gratuits, analyse de CV avec note sur 100, préparation aux entretiens et accompagnement par un conseiller.';
export const MOTS_CLES =
  'CV Djibouti, modèle de CV gratuit, lettre de motivation, emploi Djibouti, analyse de CV, entretien d’embauche, premier emploi, recherche d’emploi Djibouti, conseiller emploi, formation Djibouti';

// ---------- Conseils ----------
export const CONSEILS = [
  {
    slug: 'rubriques-cv-efficace',
    titre: 'Les 5 rubriques d’un CV efficace',
    description: 'Les cinq rubriques à mettre dans votre CV, dans le bon ordre, pour convaincre un recruteur à Djibouti en moins de deux minutes.',
    intro: 'Un recruteur lit un CV en moins de deux minutes. Ces cinq rubriques, dans cet ordre, lui donnent l’essentiel.',
    points: [
      ['En-tête', 'Nom, poste visé, téléphone, e-mail professionnel et quartier. Le poste visé doit être le même que celui de l’annonce.'],
      ['Profil', 'Deux ou trois lignes : votre métier, vos années d’expérience et votre point fort. Pas de phrase générale du type « dynamique et motivé ».'],
      ['Expérience', 'De la plus récente à la plus ancienne. Pour chaque poste, trois lignes qui commencent par un verbe et donnent un chiffre : « Saisi 300 factures par mois ».'],
      ['Formation', 'Diplôme, établissement, année. Les formations courtes et les certificats comptent aussi.'],
      ['Compétences et langues', 'Les outils et savoir-faire demandés dans l’annonce, puis vos langues avec un niveau : courant, intermédiaire, notions.'],
    ],
  },
  {
    slug: 'se-presenter-entretien',
    titre: 'Se présenter en 2 minutes en entretien',
    description: 'Comment répondre à « Parlez-moi de vous » en entretien d’embauche : une méthode en trois temps, avec exemples et erreurs à éviter.',
    intro: '« Parlez-moi de vous » ouvre presque tous les entretiens. Préparez une réponse courte en trois temps.',
    points: [
      ['Aujourd’hui (30 secondes)', 'Votre métier ou votre formation, en une phrase : « Je suis assistante comptable, diplômée en 2024. »'],
      ['Votre parcours (1 minute)', 'Deux expériences qui ont un lien avec le poste, chacune avec un résultat concret et chiffré.'],
      ['Ce poste (30 secondes)', 'Pourquoi cette entreprise et ce que vous allez lui apporter. Terminez par une phrase tournée vers l’avenir.'],
      ['À éviter', 'Réciter le CV ligne par ligne, parler de sa vie privée, dépasser trois minutes.'],
      ['Pour s’entraîner', 'Dites-la à voix haute trois fois, chronomètre en main, puis devant un proche.'],
    ],
  },
  {
    slug: 'erreurs-lettre-de-motivation',
    titre: 'Les erreurs courantes dans une lettre de motivation',
    description: 'Les cinq erreurs qui font écarter une lettre de motivation, et comment les éviter : structure en trois paragraphes, relecture, demande d’entretien.',
    intro: 'Une lettre de motivation se lit en trente secondes. Ces erreurs la font souvent mettre de côté.',
    points: [
      ['La lettre passe-partout', 'Le nom de l’entreprise et le poste doivent apparaître. Une lettre qui pourrait être envoyée partout ne convainc personne.'],
      ['Répéter le CV', 'La lettre explique pourquoi vous et pourquoi eux, avec un exemple. Le CV liste déjà votre parcours.'],
      ['Trop long', 'Trois paragraphes suffisent : vous, eux, nous. Une seule page.'],
      ['Les fautes', 'Relisez à voix haute et faites relire. Une faute dans le nom de l’entreprise est éliminatoire.'],
      ['Oublier de demander un entretien', 'Terminez par votre disponibilité et une demande de rencontre claire.'],
    ],
  },
];

// ---------- Métiers ----------
const SLUGS = { compta: 'comptabilite', logis: 'logistique-transit', sante: 'sante', maint: 'maintenance', vente: 'commerce-vente', info: 'informatique', droit: 'droit-juriste', gestion: 'gestion-entreprise', marketing: 'communication-marketing', btp: 'btp-genie-civil', hotel: 'hotellerie-tourisme' };
const ASTUCES = {
  compta: ['Citez les logiciels que vous maîtrisez (Sage, Ciel, Excel) dès le profil.', 'Chiffrez votre volume : nombre de factures, de comptes rapprochés, de déclarations.', 'Mentionnez la TVA et la clôture annuelle si vous y avez participé.'],
  logis: ['Indiquez vos habilitations et permis (CACES, permis poids lourd) en haut du CV.', 'Donnez des volumes : conteneurs traités, références en stock, délais tenus.', 'Les connaissances du port et des procédures de transit sont un vrai atout à Djibouti.'],
  sante: ['Précisez vos services (urgences, pédiatrie, gériatrie) et la durée de chaque stage.', 'Mettez en avant les gestes maîtrisés et les protocoles d’hygiène.', 'Les qualités humaines comptent : écoute, travail d’équipe, gestion du stress.'],
  maint: ['Listez les équipements sur lesquels vous êtes intervenu(e) : groupes électrogènes, automates, climatisation.', 'Chiffrez les résultats : taux de disponibilité, pannes réduites, interventions par mois.', 'Ajoutez vos habilitations électriques et vos certificats.'],
  info: ['Mettez votre stack technique en haut : langages, frameworks, outils.', 'Ajoutez vos projets avec un lien GitHub ou une démo en ligne.', 'Chiffrez : utilisateurs, temps de réponse, applications livrées.'],
  droit: ['Précisez vos domaines : droit des affaires, OHADA, droit du travail, contentieux.', 'Chiffrez votre activité : contrats rédigés, dossiers suivis.', 'Une mise en page sobre et soignée inspire confiance aux cabinets et aux directions juridiques.'],
  gestion: ['Mettez en avant les budgets gérés et les économies réalisées, en francs Djibouti.', 'Citez vos outils : Excel avancé, Power BI, SAP, Sage.', 'Montrez votre impact sur les décisions de la direction.'],
  marketing: ['Chiffrez vos résultats : abonnés gagnés, taux d’engagement, campagnes.', 'Un design coloré est permis, tant qu’il reste lisible.', 'Ajoutez un lien vers votre portfolio ou vos réalisations.'],
  btp: ['Listez vos chantiers avec la surface, le budget et le délai.', 'Indiquez vos logiciels (AutoCAD, Revit) et vos habilitations sécurité.', 'Le zéro accident est un vrai argument : dites-le.'],
  hotel: ['Mettez vos langues en avant : c’est votre premier atout à l’accueil.', 'Citez les logiciels de réservation que vous maîtrisez.', 'Chiffrez : clients accueillis par jour, note de satisfaction.'],
  vente: ['Chiffrez vos résultats : chiffre d’affaires, objectifs atteints, panier moyen.', 'Citez les langues parlées avec la clientèle : français, somali, afar, arabe, anglais.', 'Montrez l’encadrement si vous avez géré une équipe ou une caisse.'],
};

export const PAGES_METIERS = Object.entries(METIERS).map(([cle, m]) => {
  const nb = MODELES_CV.filter((d) => d.metier === cle).length;
  return {
    cle,
    slug: SLUGS[cle] || cle,
    nom: m.nom,
    poste: m.poste,
    nbModeles: nb,
    titre: `Modèle de CV ${m.nom} gratuit — Djibouti`,
    description: `${nb} modèles de CV ${m.nom.toLowerCase()} gratuits, prêts à remplir pour un poste de ${m.poste.toLowerCase()} à Djibouti. Modifiez en ligne et téléchargez en PDF ou Word.`,
    competences: m.competences,
    outils: m.outils,
    missions: (m.experiences || []).flatMap((e) => e.missions || []).map((x) => x.replace(/\[[^\]]*\]/g, '…')).slice(0, 4),
    astuces: ASTUCES[cle] || [],
  };
});

// ---------- Pages ----------
// Chaque page : chemin, titre (balise <title>), description, h1, intro, sections.
// Une section : { titre, texte?, liste?: [texte | [gras, texte]], liens?: [[libellé, chemin]] }
const CTA = { libelle: 'Créer mon compte gratuitement', chemin: '/connexion?mode=inscription' };

function pageAccueil() {
  return {
    chemin: '/',
    titre: `${NOM_SITE} — ${SLOGAN}`,
    description: DESCRIPTION_SITE,
    h1: 'Ouvrez la porte de votre premier entretien',
    intro: 'Préparez votre CV et votre lettre de motivation, faites-les analyser, entraînez-vous aux questions d’entretien et avancez avec un conseiller. Gratuit, au même endroit, depuis votre téléphone.',
    sections: [
      { titre: 'Le parcours CAIP en 5 étapes', liste: [
        ['Le CV', `${MODELES_CV.length} modèles de CV gratuits, à modifier en ligne puis télécharger en PDF ou en Word.`],
        ['La lettre de motivation', `${LETTRES.length} modèles de lettres de motivation prêts à adapter à chaque offre.`],
        ['L’analyse', 'Une note sur 100 pour votre CV et votre lettre, des recommandations classées par priorité et des phrases réécrites.'],
        ['L’entretien', 'Les questions les plus posées, avec des exemples de réponses, pour vous entraîner.'],
        ['La formation', 'Des formations gratuites avec les centres partenaires, au centre ou en ligne.'],
      ] },
      { titre: 'Modèles de CV par métier', liens: PAGES_METIERS.map((p) => [`CV ${p.nom} (${p.nbModeles} modèles)`, `/modeles-cv/${p.slug}`]) },
      { titre: 'Conseils pour trouver un emploi', liens: CONSEILS.map((c) => [c.titre, `/conseils/${c.slug}`]) },
      { titre: 'Vos documents restent privés', texte: 'Vos CV et lettres sont conservés 12 mois au maximum et ne servent jamais à entraîner une intelligence artificielle. Vous pouvez les supprimer à tout moment.' },
    ],
    cta: CTA,
  };
}

function pageModeles() {
  return {
    chemin: '/modeles-cv',
    titre: 'Modèles de CV gratuits par métier — Djibouti | CAIP',
    description: `${MODELES_CV.length} modèles de CV et ${LETTRES.length} lettres de motivation gratuits pour Djibouti : comptabilité, logistique, santé, maintenance, commerce. Modifiables en ligne, en PDF ou Word.`,
    h1: 'Modèles de CV gratuits par métier',
    intro: `Choisissez votre métier : chaque modèle est déjà rempli avec un exemple réaliste que vous remplacez par votre parcours. ${MODELES_CV.length} modèles de CV et ${LETTRES.length} modèles de lettres de motivation, gratuits.`,
    sections: [
      { titre: 'Choisir par métier', liens: PAGES_METIERS.map((p) => [`Modèle de CV ${p.nom} — ${p.poste}`, `/modeles-cv/${p.slug}`]) },
      { titre: 'Ce que vous pouvez faire', liste: ['Modifier le texte directement sur le CV, en cliquant dessus.', 'Changer le design et les couleurs sans perdre votre contenu.', 'Télécharger en PDF ou en Word, sur une page A4.', 'Garder chaque version et revenir à une ancienne.'] },
      { titre: 'Conseils', liens: CONSEILS.map((c) => [c.titre, `/conseils/${c.slug}`]) },
    ],
    cta: CTA,
  };
}

function pageMetier(p) {
  return {
    chemin: `/modeles-cv/${p.slug}`,
    titre: `${p.titre} | CAIP`,
    description: p.description,
    h1: `Modèle de CV ${p.nom}`,
    intro: `${p.nbModeles} modèles de CV gratuits pour un poste de ${p.poste.toLowerCase()} à Djibouti. Chaque modèle contient un exemple de profil, d’expériences et de compétences du métier : remplacez-les par les vôtres.`,
    sections: [
      { titre: 'Compétences à mettre en avant', texte: p.competences },
      { titre: 'Outils et logiciels du métier', texte: p.outils },
      ...(p.missions.length ? [{ titre: 'Exemples de lignes d’expérience', liste: p.missions }] : []),
      { titre: `Nos conseils pour un CV ${p.nom.toLowerCase()}`, liste: p.astuces },
      { titre: 'Autres métiers', liens: PAGES_METIERS.filter((x) => x.slug !== p.slug).map((x) => [`CV ${x.nom}`, `/modeles-cv/${x.slug}`]) },
    ],
    cta: { libelle: `Créer mon CV ${p.nom.toLowerCase()} gratuitement`, chemin: '/connexion?mode=inscription' },
    fil: [['Accueil', '/'], ['Modèles de CV', '/modeles-cv'], [p.nom, `/modeles-cv/${p.slug}`]],
  };
}

function pageConseil(c) {
  return {
    chemin: `/conseils/${c.slug}`,
    titre: `${c.titre} | CAIP`,
    description: c.description,
    h1: c.titre,
    intro: c.intro,
    sections: [
      { titre: 'La méthode', liste: c.points },
      { titre: 'Autres conseils', liens: CONSEILS.filter((x) => x.slug !== c.slug).map((x) => [x.titre, `/conseils/${x.slug}`]) },
      { titre: 'Modèles de CV par métier', liens: PAGES_METIERS.map((x) => [`CV ${x.nom}`, `/modeles-cv/${x.slug}`]) },
    ],
    cta: CTA,
    article: true,
    fil: [['Accueil', '/'], ['Conseils', '/conseils/' + c.slug], [c.titre, '/conseils/' + c.slug]],
  };
}

function pageConnexion() {
  return {
    chemin: '/connexion',
    titre: 'Connexion et inscription gratuite | CAIP',
    description: 'Créez votre compte CAIP gratuitement ou connectez-vous pour retrouver vos CV, vos lettres de motivation et vos analyses.',
    h1: 'Connexion à CAIP',
    intro: 'Créez votre compte en moins de deux minutes, ou connectez-vous pour retrouver vos documents.',
    sections: [],
    cta: CTA,
  };
}

export const PAGES_PUBLIQUES = [
  pageAccueil(),
  pageModeles(),
  ...PAGES_METIERS.map(pageMetier),
  ...CONSEILS.map(pageConseil),
  pageConnexion(),
];

export const pageParChemin = (chemin) => PAGES_PUBLIQUES.find((p) => p.chemin === chemin.replace(/\/+$/, '') || (chemin === '/' && p.chemin === '/'));

// Parties de l'application réservées aux comptes : jamais indexées.
export const PREFIXES_PRIVES = ['/app', '/admin', '/conseiller', '/centre', '/reinitialiser'];
