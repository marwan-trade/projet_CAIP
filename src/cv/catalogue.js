// Catalogue des modèles de CV et de lettres (partagé par le navigateur et le serveur).
//
// Un modèle = un métier (les exemples pré-remplis) + un design (la mise en page
// et les couleurs). Les données du candidat ne dépendent jamais du design :
// changer de design ne fait rien perdre.

export const METIERS = {
  compta: {
    nom: 'Comptabilité', poste: 'Assistant(e) comptable',
    profil: '[Diplômé(e) en comptabilité, à l’aise avec la saisie, les rapprochements et la TVA. Disponible immédiatement.]',
    experiences: [
      { titre: 'Assistant(e) comptable — [Cabinet ou entreprise]', dates: '[2024 – 2025]', missions: ['Saisi [nombre] factures fournisseurs par mois dans [logiciel]', 'Rapproché les relevés de [nombre] comptes bancaires', 'Préparé les déclarations de TVA mensuelles'] },
      { titre: 'Stagiaire comptable — [Structure]', dates: '[2023]', missions: ['Classé et archivé les pièces de [nombre] clients', 'Participé à la clôture annuelle'] },
    ],
    formations: ['[Licence / BTS] Comptabilité et gestion · [Université de Djibouti] · [Année]', 'Baccalauréat [série] · [Lycée] · [Année]'],
    competences: 'Comptabilité générale, fiscalité et TVA, rapprochement bancaire, paie',
    outils: 'Sage, Excel, Ciel, Word',
    extra: { titre: 'Certifications', texte: '[Excel avancé] — [année]' },
    chiffres: '[300] | factures saisies par mois\n[5 jours] | pour la clôture mensuelle\n[0] | écart de caisse',
  },
  logis: {
    nom: 'Logistique et transit', poste: 'Agent logistique',
    profil: '[Expérience en entrepôt ou au port : réception, préparation, stocks. Permis B, CACES [catégorie].]',
    experiences: [
      { titre: 'Agent logistique — [Société de transit]', dates: '[2022 – 2025]', missions: ['Réceptionné et contrôlé [nombre] conteneurs par semaine', 'Préparé [nombre] commandes par jour dans le WMS', 'Réduit les écarts d’inventaire à [nombre] %'] },
      { titre: 'Magasinier — [Entreprise]', dates: '[2020 – 2022]', missions: ['Organisé le stockage de [nombre] références', 'Chargé les camions selon le plan de livraison'] },
    ],
    formations: ['Formation Gestion des stocks · [Centre de formation] · [Année]', 'Baccalauréat professionnel [spécialité] · [Lycée] · [Année]'],
    competences: 'Gestion des stocks, documents de transit, inventaires, conduite d’engins',
    outils: 'WMS, Excel, scanner, CACES [catégorie]',
    extra: { titre: 'Permis et habilitations', texte: 'Permis B\nCACES [catégorie] — [année]' },
    chiffres: '[120] | conteneurs traités par jour\n[-30 %] | délais de chargement\n[14] | agents encadrés',
  },
  sante: {
    nom: 'Santé', poste: 'Aide-soignant(e)',
    profil: '[Diplômé(e) aide-soignant(e), attentif(ve) au confort des patients, à l’aise en équipe de soins.]',
    experiences: [
      { titre: 'Aide-soignant(e) — [Hôpital ou clinique]', dates: '[2023 – 2025]', missions: ['Assuré les soins d’hygiène de [nombre] patients par service', 'Relevé les constantes et transmis au personnel infirmier', 'Accompagné les patients à mobilité réduite'] },
      { titre: 'Stage — [Centre de santé]', dates: '[2022]', missions: ['Participé à l’accueil de [nombre] patients par jour', 'Préparé et désinfecté le matériel'] },
    ],
    formations: ['Diplôme d’aide-soignant(e) · [École de santé] · [Année]', 'Formation premiers secours · [Organisme] · [Année]'],
    competences: 'Soins d’hygiène et de confort, relevé des constantes, transmissions, écoute',
    outils: 'Dossier patient, tensiomètre, protocoles d’hygiène',
    extra: { titre: 'Savoir-faire', texte: '[Geste ou protocole maîtrisé]\n[Geste ou protocole maîtrisé]' },
    chiffres: '[12] | patients suivis par jour\n[3] | services de stage\n[100 %] | protocoles respectés',
  },
  maint: {
    nom: 'Maintenance', poste: 'Technicien(ne) de maintenance',
    profil: '[Technicien(ne) en maintenance industrielle : diagnostic, dépannage et maintenance préventive. Habilitations à jour.]',
    experiences: [
      { titre: 'Technicien(ne) de maintenance — [Entreprise industrielle]', dates: '[2021 – 2025]', missions: ['Assuré la maintenance préventive de [nombre] machines', 'Diagnostiqué et réparé [nombre] pannes par an', 'Réduit les arrêts non planifiés de [nombre] %'] },
      { titre: 'Électricien(ne) — [Entreprise]', dates: '[2019 – 2021]', missions: ['Installé le câblage de [nombre] locaux', 'Saisi les interventions dans la GMAO'] },
    ],
    formations: ['BTS Maintenance des systèmes · [Lycée industriel] · [Année]', 'Baccalauréat [STI2D / professionnel] · [Lycée] · [Année]'],
    competences: 'Électricité industrielle, automatismes, hydraulique, lecture de schémas',
    outils: 'GMAO, multimètre, automates, Excel',
    extra: { titre: 'Habilitations', texte: 'Habilitation électrique [niveau] — [année]' },
    chiffres: '[98 %] | disponibilité des machines\n[-40 %] | pannes en un an\n[25] | interventions par mois',
  },
  vente: {
    nom: 'Commerce et vente', poste: 'Vendeur(se) / Responsable de magasin',
    profil: '[Expérience en boutique : accueil, conseil, caisse et animation d’équipe. Objectif : responsable de magasin.]',
    experiences: [
      { titre: 'Vendeur(se) — [Boutique ou enseigne]', dates: '[2022 – 2025]', missions: ['Conseillé en moyenne [nombre] clients par jour', 'Atteint [nombre] % de l’objectif de ventes mensuel', 'Formé [nombre] nouvelles vendeuses'] },
      { titre: 'Caissier(ère) — [Supermarché]', dates: '[2020 – 2022]', missions: ['Tenu la caisse sans écart sur [durée]', 'Mis en rayon et assuré le réassort'] },
    ],
    formations: ['[Bac pro / BTS] Commerce · [Établissement] · [Année]', 'Formation [vente / merchandising] · [Organisme] · [Année]'],
    competences: 'Conseil client, gestion de caisse, merchandising, animation d’équipe',
    outils: 'Caisse enregistreuse, Excel, réseaux sociaux',
    extra: { titre: 'Qualités', texte: 'Sens commercial : [exemple]\nPatience et sourire : [exemple]' },
    chiffres: '[+25 %] | chiffre d’affaires\n[5] | vendeurs formés\n[110 %] | de l’objectif atteint',
  },
  info: {
    nom: 'Informatique et numérique', poste: 'Développeur(se) web',
    profil: '[Développeur(se) web, à l’aise sur le front et le back. Projets livrés pour [type de clients]. Je cherche un poste en CDI à Djibouti.]',
    experiences: [
      { titre: 'Développeur(se) web — [Entreprise ou agence]', dates: '[2023 – 2025]', missions: ['Développé [nombre] applications web avec React et Node.js', 'Réduit le temps de chargement de [nombre] %', 'Mis en place les tests et le déploiement automatique'] },
      { titre: 'Stagiaire développeur(se) — [Structure]', dates: '[2022]', missions: ['Créé une application interne utilisée par [nombre] agents', 'Corrigé [nombre] anomalies signalées par les utilisateurs'] },
    ],
    formations: ['[Licence / Master] Informatique · [Université de Djibouti] · [Année]', 'Certification [nom] · [Organisme] · [Année]'],
    competences: 'Développement web, API REST, bases de données SQL, Git, méthodes agiles',
    outils: 'React, Node.js, SQL, Docker, Git, Linux',
    extra: { titre: 'Projets', texte: '[Nom du projet] : [ce qu’il fait, technologies]\n[Nom du projet] : [lien GitHub]' },
    chiffres: '[12+] | applications livrées\n[45 000] | utilisateurs touchés\n[-60 %] | temps de chargement',
  },
  droit: {
    nom: 'Droit et juridique', poste: 'Juriste d’entreprise',
    profil: '[Juriste en droit des affaires : rédaction de contrats, conseil aux équipes et suivi des contentieux. Rigueur et sens de la confidentialité.]',
    experiences: [
      { titre: 'Juriste — [Entreprise ou cabinet]', dates: '[2022 – 2025]', missions: ['Rédigé et négocié [nombre] contrats commerciaux par an', 'Suivi [nombre] dossiers contentieux avec les avocats', 'Formé les équipes à la conformité et à la protection des données'] },
      { titre: 'Juriste stagiaire — [Cabinet d’avocats]', dates: '[2021]', missions: ['Préparé des notes de recherche juridique', 'Assisté aux audiences du tribunal de commerce'] },
    ],
    formations: ['Master Droit des affaires · [Université] · [Année]', 'Licence en droit · [Université de Djibouti] · [Année]'],
    competences: 'Droit des affaires OHADA, droit du travail, rédaction de contrats, contentieux, conformité',
    outils: 'Bases juridiques en ligne, Word, Excel',
    extra: { titre: 'Engagements', texte: '[Association ou clinique juridique] — [rôle]' },
    chiffres: '[200+] | contrats rédigés\n[35] | contentieux suivis\n[100 %] | délais respectés',
  },
  gestion: {
    nom: 'Gestion et direction d’entreprise', poste: 'Contrôleur(se) de gestion',
    profil: '[Contrôleur(se) de gestion : budgets, tableaux de bord et analyse des coûts pour aider la direction à décider.]',
    experiences: [
      { titre: 'Contrôleur(se) de gestion — [Entreprise]', dates: '[2022 – 2025]', missions: ['Piloté un budget annuel de [montant] FDJ', 'Réalisé [montant] FDJ d’économies sur les achats', 'Réduit la clôture mensuelle de [nombre] à [nombre] jours'] },
      { titre: 'Analyste financier(ère) — [Banque ou société]', dates: '[2020 – 2022]', missions: ['Analysé [nombre] dossiers de financement par mois', 'Préparé les rapports pour le comité de direction'] },
    ],
    formations: ['Master Gestion des entreprises · [Université] · [Année]', 'Licence Économie et gestion · [Université de Djibouti] · [Année]'],
    competences: 'Budget et prévisions, reporting, analyse des coûts, tableaux de bord, gestion de projet',
    outils: 'Excel avancé, Power BI, SAP, Sage',
    extra: { titre: 'Certifications', texte: '[Certification] — [année]' },
    chiffres: '[2,4 Md] | FDJ de budget géré\n[180 M] | FDJ économisés\n[-18 %] | coûts de fonctionnement',
  },
  marketing: {
    nom: 'Communication et marketing', poste: 'Chargé(e) de communication digitale',
    profil: '[Créatif(ve) et organisé(e) : je conçois des campagnes qui font grandir les marques sur les réseaux sociaux.]',
    experiences: [
      { titre: 'Chargé(e) de communication — [Entreprise ou agence]', dates: '[2023 – 2025]', missions: ['Gagné [nombre] abonnés en [durée] sur Instagram et Facebook', 'Lancé [nombre] campagnes publicitaires par an', 'Porté le taux d’engagement à [nombre] %'] },
      { titre: 'Community manager — [Structure]', dates: '[2022]', missions: ['Rédigé et publié [nombre] contenus par semaine', 'Organisé [nombre] événements de lancement'] },
    ],
    formations: ['Licence Communication · [Université] · [Année]', 'Formation [marketing digital] · [Organisme] · [Année]'],
    competences: 'Stratégie de contenu, réseaux sociaux, rédaction, publicité en ligne, événementiel',
    outils: 'Canva, Meta Business Suite, Photoshop, CapCut, Google Analytics',
    extra: { titre: 'Centres d’intérêt', texte: '[Photographie]\n[Vidéo]\n[Voyages]' },
    chiffres: '[+60 500] | abonnés gagnés\n[30] | campagnes lancées\n[7,4 %] | taux d’engagement',
  },
  btp: {
    nom: 'BTP et génie civil', poste: 'Ingénieur(e) génie civil',
    profil: '[Ingénieur(e) génie civil : études, suivi de chantier et coordination des entreprises, dans le respect des délais et de la sécurité.]',
    experiences: [
      { titre: 'Ingénieur(e) travaux — [Entreprise de BTP]', dates: '[2022 – 2025]', missions: ['Suivi [nombre] chantiers d’un budget total de [montant] FDJ', 'Coordonné [nombre] sous-traitants et [nombre] ouvriers', 'Livré [nombre] m² de bâtiments dans les délais'] },
      { titre: 'Conducteur(rice) de travaux adjoint(e) — [Projet]', dates: '[2020 – 2022]', missions: ['Établi les plannings et les métrés', 'Contrôlé la qualité du béton et des ouvrages'] },
    ],
    formations: ['Diplôme d’ingénieur génie civil · [École] · [Année]', 'Habilitation [sécurité chantier] · [Organisme] · [Année]'],
    competences: 'Suivi de chantier, métrés et devis, béton armé, planification, sécurité',
    outils: 'AutoCAD, Revit, MS Project, Robot Structural, Excel',
    extra: { titre: 'Projets marquants', texte: '[Nom du projet] — [ville], [année]' },
    chiffres: '[12 000 m²] | construits\n[850 M] | FDJ de travaux\n[0] | accident sur chantier',
  },
  hotel: {
    nom: 'Hôtellerie et tourisme', poste: 'Réceptionniste d’hôtel',
    profil: '[Souriant(e) et polyglotte, j’accueille les clients et je gère les réservations avec rigueur, en plusieurs langues.]',
    experiences: [
      { titre: 'Réceptionniste — [Hôtel]', dates: '[2022 – 2025]', missions: ['Accueilli en moyenne [nombre] clients par jour', 'Géré les réservations et les arrivées sur [logiciel]', 'Atteint une note de satisfaction de [note] / 5'] },
      { titre: 'Agent d’accueil — [Agence de voyages ou aéroport]', dates: '[2021]', missions: ['Renseigné les voyageurs en [nombre] langues', 'Traité les réclamations avec calme'] },
    ],
    formations: ['[BTS] Tourisme ou Hôtellerie · [Établissement] · [Année]', 'Baccalauréat [série] · [Lycée] · [Année]'],
    competences: 'Accueil client, réservations, gestion des réclamations, encaissement, organisation',
    outils: 'Opera PMS, Booking.com, Excel, caisse',
    extra: { titre: 'Qualités', texte: 'Sens du service : [exemple]\nCalme face aux imprévus : [exemple]' },
    chiffres: '[120] | clients par jour\n[4,8 / 5] | satisfaction client\n[5] | langues parlées',
  },
};

const c = (fonce, accent, doux, clair) => ({ fonce, accent, doux, clair });

// Mises en page disponibles (le moteur sait les dessiner en aperçu, PDF et Word).
export const MISES = {
  classique: 'Sobre, une colonne',
  lateral: 'Bandeau latéral',
  elegant: 'Dense et élégant',
  technique: 'Outils et habilitations',
  frise: 'Frise du parcours',
  accroche: 'Accroche colorée',
  mosaique: 'Mosaïque (structure complexe)',
};

export const DESIGNS = [
  { id: 'compta-bilan', nom: 'Bilan', metier: 'compta', mise: 'classique', couleurs: c('#0A1550', '#1A4BFF', '#D5DCF0', '#EEF2FF') },
  { id: 'compta-grand-livre', nom: 'Grand livre', metier: 'compta', mise: 'lateral', couleurs: c('#0B2A6F', '#1A4BFF', '#2B4C9B', '#8FD3FF') },
  { id: 'compta-audit', nom: 'Audit', metier: 'compta', mise: 'elegant', couleurs: c('#3A1220', '#7A1F35', '#E5D3D8', '#FBF4F6') },
  { id: 'logis-conteneur', nom: 'Conteneur', metier: 'logis', mise: 'technique', couleurs: c('#2E3440', '#E8730C', '#DADDE3', '#F4F5F7') },
  { id: 'logis-quai', nom: 'Quai', metier: 'logis', mise: 'lateral', couleurs: c('#0F3D3E', '#138A84', '#1F5F60', '#8FE3DA') },
  { id: 'logis-itineraire', nom: 'Itinéraire', metier: 'logis', mise: 'frise', couleurs: c('#1E3A5F', '#2F6FB2', '#CFE0F2', '#EEF4FB') },
  { id: 'sante-soin', nom: 'Soin', metier: 'sante', mise: 'frise', couleurs: c('#12805C', '#12805C', '#CDEBDF', '#EDF8F3') },
  { id: 'sante-ecoute', nom: 'Écoute', metier: 'sante', mise: 'classique', couleurs: c('#0D4F5C', '#1593A6', '#CFE8EC', '#EEF8FA') },
  { id: 'sante-bienveillance', nom: 'Bienveillance', metier: 'sante', mise: 'accroche', couleurs: c('#3B2A55', '#8A5CC7', '#E3D7F3', '#F6F1FC') },
  { id: 'maint-atelier', nom: 'Atelier', metier: 'maint', mise: 'technique', couleurs: c('#23272F', '#C98A00', '#DADDE3', '#F5F5F2') },
  { id: 'maint-circuit', nom: 'Circuit', metier: 'maint', mise: 'frise', couleurs: c('#2C3E50', '#3A7CA5', '#D3E2EE', '#EEF4F9') },
  { id: 'maint-precision', nom: 'Précision', metier: 'maint', mise: 'mosaique', couleurs: c('#1F2A36', '#3D5A80', '#D6DEE8', '#F3F6FA') },
  { id: 'vente-vitrine', nom: 'Vitrine', metier: 'vente', mise: 'accroche', couleurs: c('#5A1E1B', '#C9443F', '#F3D3CF', '#FFF6F4') },
  { id: 'vente-boutique', nom: 'Boutique', metier: 'vente', mise: 'lateral', couleurs: c('#4A1942', '#C2417F', '#6B2D60', '#F5A3C7') },
  { id: 'vente-comptoir', nom: 'Comptoir', metier: 'vente', mise: 'classique', couleurs: c('#2B2B2B', '#B45309', '#EFE2CF', '#FFF7EC') },
];

export const LETTRES = [
  { id: 'lettre-sobre', nom: 'Sobre', mise: 'l-sobre', couleurs: c('#0A1550', '#1A4BFF', '#D5DCF0', '#F6F8FD'), detail: 'Réponse à une offre, classique' },
  { id: 'lettre-bandeau', nom: 'Bandeau', mise: 'l-bandeau', couleurs: c('#0B2A6F', '#1A4BFF', '#2B4C9B', '#8FD3FF'), detail: 'En-tête coloré, assorti aux CV à bandeau' },
  { id: 'lettre-spontanee', nom: 'Spontanée', mise: 'l-spontanee', couleurs: c('#12805C', '#12805C', '#CDEBDF', '#EDF8F3'), detail: 'Candidature spontanée' },
  { id: 'lettre-elegante', nom: 'Élégante', mise: 'l-elegante', couleurs: c('#3A1220', '#7A1F35', '#E5D3D8', '#FBF4F6'), detail: 'Assortie aux CV élégants' },
];

import { CV_GENERES, LETTRES_GENEREES } from './generes.js';

LETTRES.push(...LETTRES_GENEREES);

// Couleurs que le candidat peut choisir à la place de celles du design.
export const PALETTES = {
  bleu: { nom: 'Bleu', couleurs: c('#0A1550', '#1A4BFF', '#D5DCF0', '#EEF2FF') },
  vert: { nom: 'Vert', couleurs: c('#0F3D2E', '#12805C', '#CDEBDF', '#EDF8F3') },
  bordeaux: { nom: 'Bordeaux', couleurs: c('#3A1220', '#7A1F35', '#E5D3D8', '#FBF4F6') },
  ardoise: { nom: 'Ardoise', couleurs: c('#23272F', '#C2410C', '#DADDE3', '#F4F5F7') },
  violet: { nom: 'Violet', couleurs: c('#3B2A55', '#7C4DC4', '#E3D7F3', '#F6F1FC') },
};

export const designParId = (id) => MODELES_CV.find((d) => d.id === id) || LETTRES.find((d) => d.id === id) || null;
export const designsDuMetier = (metier) => MODELES_CV.filter((d) => d.metier === metier);

// Couleurs effectives : celles du design, ou la palette choisie par le candidat.
export const couleursDe = (design, palette) => (palette && PALETTES[palette] ? PALETTES[palette].couleurs : design.couleurs);

const copie = (x) => JSON.parse(JSON.stringify(x));

// Nouveau CV : exemples du métier, et coordonnées du profil quand elles existent.
export function nouveauCV(metier, profil = {}) {
  const m = METIERS[metier] || METIERS.compta;
  return {
    nom: profil.nom || 'Prénom Nom',
    poste: m.poste,
    tel: profil.telephone || '[Téléphone]',
    email: profil.email || '[Adresse e-mail]',
    ville: '[Quartier], Djibouti',
    profil: m.profil,
    experiences: copie(m.experiences),
    formations: copie(m.formations),
    competences: m.competences,
    outils: m.outils,
    langues: 'Français ([niveau]), Somali / Afar / Arabe, Anglais ([niveau])',
    extra: copie(m.extra),
    chiffres: m.chiffres || '',
    rubriques: [],
  };
}

export function nouvelleLettre(profil = {}, poste = '') {
  return {
    nom: profil.nom || 'Prénom Nom',
    tel: profil.telephone || '[Téléphone]',
    email: profil.email || '[Adresse e-mail]',
    ville: '[Quartier], Djibouti',
    destinataire: '[Nom du recruteur]',
    entreprise: '[Entreprise]',
    adresse: '[Adresse de l’entreprise]',
    lieuDate: 'Djibouti, le [date]',
    objet: `Candidature au poste de ${profil.poste || poste || '[intitulé du poste]'}`,
    appel: 'Madame, Monsieur,',
    paragraphes: [
      '[Vous : le poste visé, où vous avez vu l’offre, et en une phrase pourquoi vous.]',
      '[Eux : ce que vous savez de l’entreprise et ce que vous pouvez lui apporter, avec un exemple concret de votre parcours.]',
      '[Nous : votre disponibilité et la demande d’entretien.]',
    ],
    politesse: 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
  };
}

// Rubriques que le candidat peut masquer (l'œil dans l'éditeur) : le texte est
// gardé, il n'apparaît simplement plus sur le CV.
export const MASQUABLES = { profil: 'Profil', formations: 'Formation', competences: 'Compétences', outils: 'Outils', langues: 'Langues', extra: 'Rubrique du métier', chiffres: 'Chiffres clés' };
export function appliquerMasques(d) {
  const m = Array.isArray(d?.masquer) ? d.masquer : [];
  if (!m.length) return d;
  const r = { ...d };
  for (const cle of m) {
    if (cle === 'formations') r.formations = [];
    else if (cle === 'extra') r.extra = { ...(r.extra || {}), texte: '' };
    else if (cle in MASQUABLES) r[cle] = '';
  }
  return r;
}

// Textes d'un document, pour compter les crochets restants ou analyser.
export function textesDe(d) {
  const sortie = [];
  if (d && typeof d === 'object' && 'masquer' in d) { d = { ...d }; delete d.masquer; }
  const ajoute = (x) => {
    if (Array.isArray(x)) x.forEach(ajoute);
    else if (x && typeof x === 'object') Object.values(x).forEach(ajoute);
    else if (typeof x === 'string') sortie.push(x);
  };
  ajoute(d);
  return sortie;
}
export const compterCrochets = (d) => textesDe(appliquerMasques(d)).reduce((n, t) => n + (t.match(/\[[^\]]{1,80}\]/g) || []).length, 0);

// Liste des champs texte (chemin et valeur), pour rendre le CV cliquable.
export function champsDe(d, prefixe = '') {
  const out = [];
  const voir = (v, chemin) => {
    if (typeof v === 'string') { if (v.trim().length >= 2) out.push({ chemin, valeur: v.trim() }); }
    else if (Array.isArray(v)) v.forEach((x, i) => voir(x, `${chemin}.${i}`));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (k !== 'masquer' && !k.startsWith('__')) voir(x, chemin ? `${chemin}.${k}` : k); });
  };
  voir(d, prefixe);
  return out;
}

// Les lignes non vides d'un texte saisi (une ligne = une puce).
export const lignes = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean);

// ---------------------------------------------------------------------------
// Modèles « vitrine » : designs très travaillés montrés sur la page d'accueil.
// Ils ne sont pas dans la galerie des candidats. Exemples entièrement remplis
// (personnes fictives).
// ---------------------------------------------------------------------------
export const VITRINE = [
  { id: 'v-lingot', nom: 'Lingot', metier: 'compta', mise: 'v-lingot', couleurs: c('#0E1B3D', '#C9A227', '#2A3A66', '#F6F1E1'), accroche: 'Barre latérale marine, filets or, monogramme en filigrane' },
  { id: 'v-cargo', nom: 'Cargo', metier: 'logis', mise: 'v-cargo', couleurs: c('#0F2742', '#F07C1E', '#FCE3CF', '#F3F5F8'), accroche: 'En-tête en biseau, frise du parcours, filigrane incliné' },
  { id: 'v-lotus', nom: 'Lotus', metier: 'sante', mise: 'v-lotus', couleurs: c('#0B5D57', '#1FA38F', '#CFEDE2', '#F2FAF7'), accroche: 'Formes douces, titres en pastille, filigrane vertical' },
  { id: 'v-blueprint', nom: 'Blueprint', metier: 'maint', mise: 'v-blueprint', couleurs: c('#1F2933', '#F2B705', '#E4E7EB', '#F7F8FA'), accroche: 'Bandes verticales, barres de niveau, esprit plan technique' },
  { id: 'v-velours', nom: 'Velours', metier: 'vente', mise: 'v-velours', couleurs: c('#3D1F3A', '#E4572E', '#F9D8CC', '#FFF8F5'), accroche: 'Colonne prune, cercles corail, filigrane en hauteur' },
  { id: 'v-signature', nom: 'Signature', metier: 'compta', mise: 'v-signature', couleurs: c('#1E2A38', '#B08D57', '#E8DCC6', '#FBF8F2'), accroche: 'Papier crème, typographie à empattements, double filet' },
];

export const EXEMPLES_VITRINE = {
  compta: {
    nom: 'Hodan Ali Farah', poste: 'Responsable comptable', tel: '+253 77 12 34 56', email: 'hodan.farah@mail.dj', ville: 'Plateau du Serpent, Djibouti',
    profil: 'Comptable avec 6 ans d’expérience en cabinet et en entreprise. Clôtures mensuelles en 5 jours, fiscalité djiboutienne et encadrement d’une équipe de 3 personnes.',
    experiences: [
      { titre: 'Responsable comptable — Groupe Port Horizon', dates: '2022 – 2026', missions: ['Pilote la clôture mensuelle de 4 sociétés, réduite de 9 à 5 jours', 'Encadre 3 comptables et valide 1 200 écritures par mois', 'Prépare la liasse fiscale et les déclarations de TVA'] },
      { titre: 'Comptable — Cabinet Audit Mer Rouge', dates: '2019 – 2022', missions: ['Tient la comptabilité de 25 clients PME', 'Réalise les rapprochements bancaires et le suivi des créances'] },
    ],
    formations: ['Master Comptabilité, contrôle, audit · Université de Djibouti · 2019', 'Licence Gestion · Université de Djibouti · 2017'],
    competences: 'Clôtures et consolidation, fiscalité et TVA, contrôle de gestion, encadrement, audit interne',
    outils: 'Sage 100, Excel avancé, Power BI, Odoo',
    langues: 'Français (courant), Somali (maternelle), Anglais (professionnel), Arabe (intermédiaire)',
    extra: { titre: 'Certifications', texte: 'Excel expert — 2023\nIFRS : les fondamentaux — 2024' },
    rubriques: [],
  },
  logis: {
    nom: 'Abdourahman Said Omar', poste: 'Chef d’équipe logistique', tel: '+253 77 45 67 89', email: 'a.said.omar@mail.dj', ville: 'Balbala, Djibouti',
    profil: 'Chef d’équipe en entrepôt portuaire. 8 ans de terrain, du quai à la planification : 120 conteneurs traités par semaine et zéro accident sur 3 ans.',
    experiences: [
      { titre: 'Chef d’équipe — Terminal Doraleh Logistics', dates: '2021 – 2026', missions: ['Organise le travail de 14 agents en 3 équipes', 'Traite 120 conteneurs par semaine avec le WMS', 'Réduit les écarts d’inventaire de 4 % à 0,8 %'] },
      { titre: 'Agent logistique — Djibouti Transit Services', dates: '2017 – 2021', missions: ['Prépare 80 commandes par jour', 'Conduit chariots et reach stackers en sécurité'] },
    ],
    formations: ['BTS Transport et logistique · Lycée technique de Djibouti · 2017', 'CACES R489 catégories 3 et 5 · 2020'],
    competences: 'Gestion des stocks, planification, management d’équipe, sécurité, documents de transit',
    outils: 'WMS, SAP EWM, Excel, scanners RF',
    langues: 'Français (courant), Afar (maternelle), Somali (courant), Anglais (intermédiaire)',
    extra: { titre: 'Permis et habilitations', texte: 'Permis B et C\nCACES R489 cat. 3 et 5\nSauveteur secouriste du travail' },
    rubriques: [],
  },
  sante: {
    nom: 'Fatouma Youssouf Ahmed', poste: 'Infirmière diplômée d’État', tel: '+253 77 98 76 54', email: 'fatouma.ya@mail.dj', ville: 'Héron, Djibouti',
    profil: 'Infirmière en médecine et urgences, attentive au confort et à la sécurité des patients. Habituée au travail de nuit et aux équipes pluridisciplinaires.',
    experiences: [
      { titre: 'Infirmière — Hôpital Général Peltier', dates: '2021 – 2026', missions: ['Prend en charge 12 patients par poste en médecine interne', 'Assure l’accueil et le tri aux urgences', 'Forme 6 étudiants infirmiers par an'] },
      { titre: 'Infirmière — Centre de santé de Balbala', dates: '2019 – 2021', missions: ['Consultations de vaccination : 40 enfants par semaine', 'Éducation thérapeutique des patients diabétiques'] },
    ],
    formations: ['Diplôme d’État infirmier · Institut supérieur des sciences de la santé · 2019', 'Formation urgences vitales AFGSU 2 · 2022'],
    competences: 'Soins techniques, tri aux urgences, éducation du patient, hygiène, transmissions',
    outils: 'Dossier patient informatisé, pompes et moniteurs, protocoles d’hygiène',
    langues: 'Français (courant), Somali (maternelle), Arabe (intermédiaire), Anglais (notions)',
    extra: { titre: 'Qualités', texte: 'Calme dans l’urgence\nÉcoute et douceur\nRigueur des protocoles' },
    rubriques: [],
  },
  maint: {
    nom: 'Ibrahim Moussa Daher', poste: 'Technicien de maintenance industrielle', tel: '+253 77 23 45 67', email: 'ibrahim.daher@mail.dj', ville: 'Arhiba, Djibouti',
    profil: 'Technicien polyvalent : électricité, automatismes et hydraulique. Maintenance préventive de lignes de production et dépannage rapide.',
    experiences: [
      { titre: 'Technicien de maintenance — Djibouti Cimenterie', dates: '2020 – 2026', missions: ['Assure la maintenance préventive de 35 machines', 'Réduit les arrêts non planifiés de 22 %', 'Met à jour 300 fiches dans la GMAO'] },
      { titre: 'Électricien industriel — EDD', dates: '2017 – 2020', missions: ['Câble et met en service 12 armoires électriques', 'Intervient sur postes HTA en équipe'] },
    ],
    formations: ['BTS Maintenance des systèmes · Lycée industriel et commercial · 2017', 'Habilitation électrique B2V BR H0 · 2024'],
    competences: 'Électricité industrielle, automates, hydraulique, pneumatique, lecture de schémas',
    outils: 'GMAO, Siemens TIA Portal, multimètre, caméra thermique',
    langues: 'Français (courant), Somali (maternelle), Anglais (professionnel)',
    extra: { titre: 'Habilitations', texte: 'B2V BR H0 — 2024\nTravail en hauteur — 2023' },
    rubriques: [],
  },
  vente: {
    nom: 'Kadra Mohamed Ismaïl', poste: 'Responsable de boutique', tel: '+253 77 34 56 78', email: 'kadra.mh@mail.dj', ville: 'Centre-ville, Djibouti',
    profil: 'Responsable de boutique prêt-à-porter. Je fais grandir le chiffre d’affaires par le conseil, la vitrine et une équipe motivée.',
    experiences: [
      { titre: 'Responsable de boutique — Maison Bab el Mandeb', dates: '2022 – 2026', missions: ['Fait progresser le chiffre d’affaires de 18 % en 2 ans', 'Recrute et anime une équipe de 6 vendeuses', 'Renouvelle la vitrine chaque mois'] },
      { titre: 'Vendeuse conseil — Galerie du Héron', dates: '2019 – 2022', missions: ['Conseille 50 clientes par jour', 'Atteint 115 % de l’objectif annuel'] },
    ],
    formations: ['BTS Management commercial opérationnel · 2019', 'Formation visual merchandising · 2023'],
    competences: 'Vente conseil, management, merchandising, gestion des stocks, fidélisation',
    outils: 'Caisse, Excel, Instagram et WhatsApp Business',
    langues: 'Français (courant), Somali (maternelle), Arabe (courant), Anglais (intermédiaire)',
    extra: { titre: 'Réalisations', texte: 'Meilleure boutique du réseau 2024\nCarte fidélité : 900 clientes inscrites' },
    rubriques: [],
  },
};

// Tous les modèles de CV proposés aux candidats : 6 de la vitrine, 30 générés, 15 de base.
// Designs inspirés de CV générés sur Canva (une mise en page, deux jeux de couleurs).
export const CV_CANVA = [
  { id: 'c-terminal', nom: 'Terminal', metier: 'info', mise: 'c-tech', couleurs: c('#0B1426', '#2BE38B', '#1F3A5F', '#EEF6F2'), accroche: 'Colonne nuit, accent néon, stack en tuiles, chiffres clés' },
  { id: 'c-pixel', nom: 'Pixel', metier: 'info', mise: 'c-tech', couleurs: c('#1E1240', '#38C6FF', '#3B2A70', '#EEF5FB'), accroche: 'Violet profond et cyan, frise des projets' },
  { id: 'c-plaidoirie', nom: 'Plaidoirie', metier: 'droit', mise: 'c-juriste', couleurs: c('#2B1A17', '#8E2B3A', '#D9C4B8', '#FBF5EC'), accroche: 'Papier crème, monogramme bordeaux, doubles filets' },
  { id: 'c-toge', nom: 'Toge', metier: 'droit', mise: 'c-juriste', couleurs: c('#101B33', '#1F3A6E', '#C9D2E6', '#F7F6F1'), accroche: 'Empattements marine, colonne des repères' },
  { id: 'c-pilotage', nom: 'Pilotage', metier: 'gestion', mise: 'c-corporate', couleurs: c('#0C2340', '#2F6FED', '#CFDDF5', '#F1F4F9'), accroche: 'Bandeau marine, chiffres clés en grand, barres' },
  { id: 'c-stratege', nom: 'Stratège', metier: 'gestion', mise: 'c-corporate', couleurs: c('#1F2933', '#0F9D8A', '#C8E6E1', '#F2F5F4'), accroche: 'Anthracite et émeraude, style direction' },
  { id: 'c-confetti', nom: 'Confetti', metier: 'marketing', mise: 'c-creatif', couleurs: c('#4B2BC4', '#FF6B57', '#FFC93C', '#F1EDFF'), accroche: 'Formes colorées, titres en pastilles, chiffres vitaminés' },
  { id: 'c-pop', nom: 'Pop', metier: 'marketing', mise: 'c-creatif', couleurs: c('#0E7C7B', '#E84A8A', '#F7B32B', '#E8F6F5'), accroche: 'Turquoise, rose et ambre, étiquettes et bulles' },
  { id: 'c-chantier', nom: 'Chantier', metier: 'btp', mise: 'c-chantier', couleurs: c('#2B2F36', '#F28C28', '#E3E5E8', '#F5F6F7'), accroche: 'En-tête en biseau, trame de plan, projets encadrés' },
  { id: 'c-beton', nom: 'Béton', metier: 'btp', mise: 'c-chantier', couleurs: c('#37474F', '#F2C230', '#DDE3E6', '#F4F6F7'), accroche: 'Gris béton et jaune sécurité, repères chiffrés' },
  { id: 'c-escale', nom: 'Escale', metier: 'hotel', mise: 'c-escale', couleurs: c('#06706F', '#E9B872', '#BFE6E3', '#EEF8F7'), accroche: 'Mer Rouge et sable, vague, langues en avant' },
  { id: 'c-riviera', nom: 'Riviera', metier: 'hotel', mise: 'c-escale', couleurs: c('#123E7C', '#FF8A65', '#C9DAF5', '#F0F5FD'), accroche: 'Bleu océan et corail, chiffres d’accueil' },
];

export const MODELES_CV = [...VITRINE, ...CV_CANVA, ...CV_GENERES, ...DESIGNS];

// Lettres assorties : même nom, même style que le CV correspondant.
const MISE_LETTRE = { 'c-tech': 'cl-tech', 'c-juriste': 'cl-juriste', 'c-corporate': 'cl-corporate', 'c-creatif': 'cl-creatif', 'c-chantier': 'cl-chantier', 'c-escale': 'cl-escale' };
export const LETTRES_CANVA = CV_CANVA.map((d) => ({ id: `l${d.id}`, nom: d.nom, mise: MISE_LETTRE[d.mise], couleurs: d.couleurs, detail: `Assortie au CV ${d.nom} · ${METIERS[d.metier].nom}` }));
LETTRES.unshift(...LETTRES_CANVA);
export const estVitrine = (d) => VITRINE.includes(d);
export const estNouveau = (d) => CV_CANVA.includes(d) || LETTRES_CANVA.includes(d) || CV_GENERES.includes(d) || LETTRES_GENEREES.includes(d);
