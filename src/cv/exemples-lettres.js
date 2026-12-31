// Lettres de motivation d'exemple, remplies, pour la page d'accueil.
// Personnes fictives : les mêmes que les CV de la vitrine.
import { EXEMPLES_VITRINE } from './catalogue.js';

const TEXTES = {
  compta: {
    destinataire: 'Madame la Directrice financière', entreprise: 'Port de Djibouti', adresse: 'Boulevard de la République, Djibouti', appel: 'Madame la Directrice,',
    paragraphes: [
      'Responsable comptable depuis six ans, je souhaite mettre mon expérience au service de votre direction financière. Votre offre correspond exactement à mon parcours.',
      'Dans mon cabinet actuel, j’ai ramené la clôture mensuelle de 12 à 5 jours et encadré une équipe de trois comptables. Je maîtrise la fiscalité djiboutienne et les exigences d’un groupe en croissance.',
      'Je serais heureuse de vous présenter mon parcours lors d’un entretien, à la date qui vous conviendra.',
    ],
  },
  logis: {
    destinataire: 'Monsieur le Responsable des opérations', entreprise: 'Terminal à conteneurs de Doraleh', adresse: 'Zone portuaire de Doraleh, Djibouti', appel: 'Monsieur,',
    paragraphes: [
      'Chef d’équipe logistique depuis cinq ans, je vous propose ma candidature pour encadrer vos équipes de quai.',
      'J’ai coordonné jusqu’à 120 conteneurs par jour avec une équipe de 14 agents, en réduisant de 30 % les délais de chargement. Les procédures de transit et la sécurité sur zone font partie de mon quotidien.',
      'Disponible rapidement, je souhaite vous rencontrer pour en parler lors d’un entretien.',
    ],
  },
  vente: {
    destinataire: 'Madame la Gérante', entreprise: 'Galerie commerciale du Héron', adresse: 'Avenue du Héron, Djibouti', appel: 'Madame,',
    paragraphes: [
      'Responsable de boutique depuis quatre ans, je souhaite rejoindre votre enseigne pour développer ses ventes.',
      'J’ai fait progresser le chiffre d’affaires de mon magasin de 25 % en un an, en formant une équipe de cinq vendeurs et en fidélisant la clientèle en français, somali et arabe.',
      'Je serais ravie d’échanger avec vous lors d’un entretien.',
    ],
  },
};

export function lettreExemple(metier) {
  const p = EXEMPLES_VITRINE[metier];
  const t = TEXTES[metier] || TEXTES.compta;
  return {
    nom: p.nom, tel: p.tel, email: p.email, ville: p.ville,
    destinataire: t.destinataire, entreprise: t.entreprise, adresse: t.adresse,
    lieuDate: 'Djibouti, le 12 janvier 2027',
    objet: `Candidature au poste de ${p.poste}`,
    appel: t.appel,
    paragraphes: t.paragraphes,
    politesse: 'Je vous prie d’agréer l’expression de mes salutations distinguées.',
  };
}
