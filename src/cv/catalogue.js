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

// Couleurs que le candidat peut choisir à la place de celles du design.
export const PALETTES = {
  bleu: { nom: 'Bleu', couleurs: c('#0A1550', '#1A4BFF', '#D5DCF0', '#EEF2FF') },
  vert: { nom: 'Vert', couleurs: c('#0F3D2E', '#12805C', '#CDEBDF', '#EDF8F3') },
  bordeaux: { nom: 'Bordeaux', couleurs: c('#3A1220', '#7A1F35', '#E5D3D8', '#FBF4F6') },
  ardoise: { nom: 'Ardoise', couleurs: c('#23272F', '#C2410C', '#DADDE3', '#F4F5F7') },
  violet: { nom: 'Violet', couleurs: c('#3B2A55', '#7C4DC4', '#E3D7F3', '#F6F1FC') },
};

export const designParId = (id) => DESIGNS.find((d) => d.id === id) || LETTRES.find((d) => d.id === id) || null;
export const designsDuMetier = (metier) => DESIGNS.filter((d) => d.metier === metier);

// Couleurs effectives : celles du design, ou la palette choisie par le candidat.
export const couleursDe = (design, palette) => (palette && PALETTES[palette] ? PALETTES[palette].couleurs : design.couleurs);

const copie = (x) => JSON.parse(JSON.stringify(x));

// Nouveau CV : exemples du métier, et coordonnées du profil quand elles existent.
export function nouveauCV(metier, profil = {}) {
  const m = METIERS[metier] || METIERS.compta;
  return {
    nom: profil.nom || 'Prénom NOM',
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
    rubriques: [],
  };
}

export function nouvelleLettre(profil = {}, poste = '') {
  return {
    nom: profil.nom || 'Prénom NOM',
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

// Textes d'un document, pour compter les crochets restants ou analyser.
export function textesDe(d) {
  const sortie = [];
  const ajoute = (x) => {
    if (Array.isArray(x)) x.forEach(ajoute);
    else if (x && typeof x === 'object') Object.values(x).forEach(ajoute);
    else if (typeof x === 'string') sortie.push(x);
  };
  ajoute(d);
  return sortie;
}
export const compterCrochets = (d) => textesDe(d).reduce((n, t) => n + (t.match(/\[[^\]]{1,80}\]/g) || []).length, 0);

// Les lignes non vides d'un texte saisi (une ligne = une puce).
export const lignes = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean);
