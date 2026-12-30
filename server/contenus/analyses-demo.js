// Version 6 : analyse hybride et CV d'exemple.
//
// Les comptes de démonstration reçoivent de vrais CV et de vraies lettres
// (fichiers DOCX, et un PDF), analysés par le moteur de la plateforme, avec
// des propositions de réécriture déjà préparées pour montrer le parcours.
// Les noms d'entreprises sont fictifs.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maintenant } from '../db.js';
import { analyser } from '../analyse.js';
import { docxSimple } from '../docx.js';
import { extraireTexte } from '../extraction.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SQL = path.join(ICI, '..', '..', 'database', 'mysql', '006_analyse_hybride.sql');
const JOUR = 86400000;
const il_y_a = (jours) => maintenant(-jours * JOUR);
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// ---------------------------------------------------------------------------
// Les documents d'exemple
// ---------------------------------------------------------------------------
const N = (t) => ({ t, style: 'nom' });
const T = (t) => ({ t, style: 'titre' });
const R = (t) => ({ t, style: 'rubrique' });
const P = (t) => ({ t, style: 'puce' });
const G = (t) => ({ t, style: 'gras' });
const S = (t) => ({ t, style: 'petit' });
const L = (t) => ({ t });

const CV_AMINA_V1 = [
  N('Amina Djama'),
  S('Quartier 7, Djibouti · amina77@mail.dj · +253 77 00 00 00'),
  R('Expérience'),
  G('Stage – Cabinet comptable Al-Baraka, Djibouti'),
  P('- Chargée de la saisie des factures fournisseurs'),
  P('- Aide à la préparation des déclarations de TVA'),
  P('- Classement des pièces comptables'),
  G('Vendeuse – Boutique familiale'),
  P('- Responsable de la caisse et de l’accueil des clients'),
  R('Formation'),
  L('Licence en comptabilité et gestion – Université de Djibouti'),
  L('Baccalauréat série ES'),
  R('Compétences'),
  L('Comptabilité générale, rigueur, travail en équipe, Excel'),
];

const CV_AMINA_V2 = [
  N('Amina Djama'),
  T('Assistante comptable'),
  S('Quartier 7, Djibouti · amina.djama@mail.dj · +253 77 00 00 00'),
  R('Profil'),
  L('Jeune diplômée en comptabilité, à l’aise avec la saisie, les rapprochements bancaires et les déclarations fiscales. Disponible immédiatement.'),
  R('Expérience professionnelle'),
  G('Stagiaire comptable – Cabinet comptable Al-Baraka, Djibouti (2024 – 2025, 6 mois)'),
  P('- Saisi 300 factures fournisseurs par mois dans Sage'),
  P('- Aide à la préparation des déclarations de TVA'),
  P('- Rapproché les relevés de 4 comptes bancaires chaque mois'),
  P('- Classement des pièces comptables et archivage'),
  G('Vendeuse – Boutique familiale, Djibouti (2021 – 2023)'),
  P('- Responsable de la caisse et de l’accueil des clients'),
  P('- Tenu le cahier de caisse quotidien, sans écart sur 2 ans'),
  R('Formation'),
  L('2025 – Licence en comptabilité et gestion – Université de Djibouti'),
  L('2021 – Baccalauréat série ES – Lycée d’État de Djibouti'),
  R('Compétences'),
  L('Comptabilité générale, TVA, rapprochement bancaire, Sage, Excel (tableaux croisés), Word'),
  R('Langues'),
  L('Français courant, anglais intermédiaire, somali et arabe'),
];

const LETTRE_AMINA = [
  L('Amina Djama · amina.djama@mail.dj · +253 77 00 00 00'),
  L('Djibouti, le 2 décembre 2026'),
  L('Objet : candidature au poste d’assistante comptable'),
  L('Madame, Monsieur,'),
  L('Je me permets de vous écrire pour vous proposer ma candidature au poste d’assistante comptable. Je suis très motivée et rigoureuse, et je pense avoir le profil que vous recherchez.'),
  L('Diplômée d’une licence en comptabilité et gestion, j’ai effectué un stage de six mois au cabinet Al-Baraka. J’y ai saisi environ 300 factures par mois dans Sage, préparé les déclarations de TVA et rapproché les relevés bancaires de quatre comptes. Cette expérience m’a appris à travailler avec méthode et à respecter les échéances.'),
  L('Votre entreprise accompagne de nombreuses PME de la place : je souhaite mettre ma rigueur au service de vos clients et continuer à progresser auprès de votre équipe comptable.'),
  L('Je serais heureuse de vous présenter mon parcours lors d’un entretien. Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.'),
  L('Amina Djama'),
];

const CV_OMAR = [
  N('Omar Bouh'),
  T('Agent logistique'),
  S('Balbala, Djibouti · omar.bouh@mail.dj · +253 77 12 34 56'),
  R('Expérience'),
  G('Responsable de rayon – Supermarché Al-Nour, Djibouti (2015 – 2025)'),
  P('- Gestion des stocks du rayon épicerie'),
  P('- Réception des livraisons et contrôle des marchandises'),
  P('- Encadré une équipe de 5 employés'),
  P('- Participation aux inventaires'),
  G('Vendeur – Boutique Horizon (2012 – 2015)'),
  P('- Vente et conseil aux clients'),
  R('Formation'),
  L('2024 – Formation « Gestion des stocks » – CFAT, Djibouti'),
  L('2012 – Baccalauréat professionnel commerce'),
  R('Compétences'),
  L('Gestion des stocks, inventaire, Excel, permis B'),
  R('Langues'),
  L('Français, somali, arabe'),
];

const OFFRE_OMAR = `Société de transit Horizon Logistique recrute un agent logistique (H/F) pour sa plateforme de Djibouti.
Missions : réception et contrôle des conteneurs, préparation des commandes, gestion des stocks dans le logiciel WMS, suivi des documents de transit, inventaires mensuels, chargement des camions.
Profil : expérience en entrepôt ou en gestion de stocks, maîtrise d'Excel, CACES apprécié, rigueur et sens de l'organisation. Permis B exigé.`;

const LETTRE_FATOUMA = [
  L('Fatouma Ali · fatouma.ali@mail.dj · +253 77 45 67 89'),
  L('Objet : candidature au poste de responsable de magasin'),
  L('Madame, Monsieur,'),
  L('Suite à votre annonce, je me permets de vous adresser ma candidature au poste de responsable de magasin. Je suis dynamique, sérieuse et polyvalente, et mes qualités font de moi la bonne personne pour ce poste.'),
  L('Depuis quatre ans, je suis vendeuse dans une boutique de prêt-à-porter du centre-ville. J’ouvre et je ferme le magasin, je tiens la caisse et je forme les nouvelles vendeuses. Lorsque la gérante est absente, je m’occupe des commandes auprès des fournisseurs.'),
  L('Je souhaite maintenant prendre plus de responsabilités et diriger une équipe dans votre enseigne, que j’apprécie pour la qualité de son accueil.'),
  L('Je serais ravie de vous rencontrer pour échanger sur ma candidature. Je vous prie d’agréer, Madame, Monsieur, mes sincères salutations.'),
];

const CV_IBRAHIM = [
  N('Ibrahim Moussa'),
  T('Technicien de maintenance industrielle'),
  S('Djibouti · ibrahim.moussa@mail.dj · +253 77 98 76 54'),
  R('Profil'),
  L('Technicien de maintenance, 5 ans d’expérience sur des installations portuaires et industrielles. Habilitations électriques à jour.'),
  R('Expérience professionnelle'),
  G('Technicien de maintenance – Terminal Vrac Sud (fictif), Djibouti (2021 – 2026)'),
  P('- Assuré la maintenance préventive de 12 convoyeurs et 3 grues mobiles'),
  P('- Réduit les arrêts non planifiés de 30 % en 2 ans grâce à un plan de graissage'),
  P('- Diagnostiqué et réparé 40 pannes électriques par an sur des armoires de commande'),
  P('- Saisie des interventions dans la GMAO'),
  G('Électricien – Entreprise Bâtir Plus (fictive), Djibouti (2019 – 2021)'),
  P('- Installé le câblage de 25 logements et de 2 locaux commerciaux'),
  R('Formation'),
  L('2019 – BTS Maintenance des systèmes – Lycée industriel et commercial de Djibouti'),
  L('2017 – Baccalauréat STI2D'),
  R('Compétences'),
  L('Électricité industrielle, automatismes, hydraulique, lecture de schémas, GMAO, multimètre, Excel, habilitation B2V-BR'),
  R('Langues'),
  L('Français courant, anglais technique, somali, afar'),
];

// Le CV d'Ilyas est un PDF : les corrections s'affichent, mais le fichier
// corrigé ne peut pas être produit automatiquement.
const CV_ILYAS_PDF = path.join(ICI, 'exemples', 'cv-ilyas-youssouf.pdf');

// ---------------------------------------------------------------------------
// Propositions préparées (ce qu'aurait proposé l'IA), par phrase d'origine
// ---------------------------------------------------------------------------
const REECRITURES = {
  // Amina v2
  '- Aide à la préparation des déclarations de TVA': ['- Préparé [nombre] déclarations de TVA mensuelles avec le comptable', 'acceptee', '- Préparé 6 déclarations de TVA mensuelles avec le comptable'],
  '- Classement des pièces comptables et archivage': ['- Classé et archivé les pièces comptables de [nombre] clients', 'refusee'],
  '- Responsable de la caisse et de l’accueil des clients': ['- Tenu la caisse et accueilli en moyenne [nombre] clients par jour', 'acceptee', '- Tenu la caisse et accueilli en moyenne 60 clients par jour'],
  'Je me permets de vous écrire pour vous proposer ma candidature au poste d’assistante comptable. Je suis très motivée et rigoureuse, et je pense avoir le profil que vous recherchez.':
    ['Je vous propose ma candidature au poste d’assistante comptable : mon stage au cabinet Al-Baraka m’a appris la rigueur qu’exige la saisie et la déclaration de TVA.', 'proposee'],
  // Omar
  '- Gestion des stocks du rayon épicerie': ['- Géré les stocks du rayon épicerie ([nombre] références)', 'proposee'],
  '- Réception des livraisons et contrôle des marchandises': ['- Réceptionné et contrôlé [nombre] livraisons par semaine', 'proposee'],
  '- Participation aux inventaires': ['- Réalisé les inventaires [mensuels] du rayon, avec un écart inférieur à [nombre] %', 'proposee'],
  '- Vente et conseil aux clients': ['- Conseillé et vendu auprès de [nombre] clients par jour', 'proposee'],
  // Fatouma
  'Suite à votre annonce, je me permets de vous adresser ma candidature au poste de responsable de magasin. Je suis dynamique, sérieuse et polyvalente, et mes qualités font de moi la bonne personne pour ce poste.':
    ['Je vous adresse ma candidature au poste de responsable de magasin. Depuis quatre ans, j’ouvre et je gère une boutique du centre-ville, et je forme les nouvelles vendeuses : je suis prête à diriger une équipe.', 'proposee'],
  // Ibrahim
  '- Saisie des interventions dans la GMAO': ['- Saisi et suivi [nombre] interventions par mois dans la GMAO', 'acceptee', '- Saisi et suivi 50 interventions par mois dans la GMAO'],
  // Ilyas (PDF)
  '- Installation des postes informatiques': ['- Installé et configuré [nombre] postes informatiques', 'proposee'],
  '- Assistance aux utilisateurs par téléphone': ['- Assisté [nombre] utilisateurs par jour par téléphone', 'proposee'],
  '- Gestion du parc informatique': ['- Tenu à jour l’inventaire du parc de [nombre] postes', 'proposee'],
  '- Configuré les comptes de messagerie des nouveaux employés': ['- Configuré les comptes de messagerie de [nombre] nouveaux employés', 'proposee'],
  "- Accueil des clients et aide à l'utilisation des ordinateurs": ['- Accueilli et aidé [nombre] clients par jour à utiliser les ordinateurs', 'proposee'],
};

// ---------------------------------------------------------------------------
async function ajouterAnalyse(db, { u, poste, cv, lettre, offre, jours, partage = 1, exemples = true }) {
  const docId = async (d, type) => d && (await db.run(
    'INSERT INTO document (utilisateur_id, type, nom_fichier, mime, taille, fichier, texte, partage, depose_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [u, type, d.nom, d.mime, d.buf.length, d.buf, d.texte, partage, il_y_a(jours)],
  )).insertId;
  const cvId = await docId(cv, 'cv');
  const lettreId = await docId(lettre, 'lettre');
  const r = analyser({ cv: cv?.texte || '', lettre: lettre?.texte || '', poste, offre: offre || '' });
  const { insertId } = await db.run(
    `INSERT INTO analyse (utilisateur_id, cv_id, lettre_id, poste_vise, score, score_cv, score_lettre, offre, detail, verdict, points_forts, a_corriger, cree_le)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [u, cvId || null, lettreId || null, poste, r.score, r.detail.cv?.score ?? null, r.detail.lettre?.score ?? null, offre || null,
      JSON.stringify(r.detail), r.verdict, JSON.stringify(r.pointsForts), JSON.stringify(r.aCorriger), il_y_a(jours)],
  );
  for (const x of r.recommandations) {
    await db.run('INSERT INTO recommandation (analyse_id, document, priorite, section, titre, detail) VALUES (?, ?, ?, ?, ?, ?)', [insertId, x.document, x.priorite, x.section, x.titre, x.detail]);
  }
  for (const c of r.candidates) {
    const re = exemples ? REECRITURES[c.avant] : null;
    const [apres, statut, final] = re || [null, 'a_proposer'];
    await db.run(
      'INSERT INTO proposition (analyse_id, document, ordre, avant, apres, raison, statut, texte_final, maj_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [insertId, c.document, c.ordre, c.avant, apres, c.raison, statut, statut === 'acceptee' ? final || apres : null, re ? il_y_a(Math.max(0, jours - 1)) : null],
    );
  }
  return insertId;
}

const fichierDocx = (nom, lignes) => {
  const buf = docxSimple(lignes);
  return { nom, mime: MIME_DOCX, buf, texte: extraireTexte(buf, 'x.docx') };
};

export async function migrationAnalyseHybride(db) {
  await db.exec(readFileSync(SQL, 'utf8'));

  // Les anciennes analyses gardent leur note globale comme note du CV.
  await db.run('UPDATE analyse SET score_cv = score WHERE cv_id IS NOT NULL');

  await exemplesAnalyses(db);
}

// Analyses et fichiers d'exemple des comptes de démonstration (remplacés à chaque appel).
export async function exemplesAnalyses(db) {
  const id = async (email) => (await db.get('SELECT id FROM utilisateur WHERE email = ?', [email]))?.id;
  const demo = {
    amina: await id('amina@exemple.com'),
    omar: await id('omar@exemple.com'),
    fatouma: await id('fatouma@exemple.com'),
    ibrahim: await id('ibrahim@exemple.com'),
    ilyas: await id('ilyas@exemple.com'),
  };
  const ids = Object.values(demo).filter(Boolean);
  if (!ids.length) return;
  const place = ids.map(() => '?').join(', ');
  const sous = `SELECT id FROM analyse WHERE utilisateur_id IN (${place})`;
  for (const table of ['recommandation', 'proposition', 'demande_ia']) {
    await db.run(`DELETE FROM ${table} WHERE analyse_id IN (${sous})`, ids);
  }
  await db.run(`DELETE FROM analyse WHERE utilisateur_id IN (${place})`, ids);
  await db.run(`DELETE FROM document WHERE utilisateur_id IN (${place})`, ids);

  if (demo.amina) {
    await ajouterAnalyse(db, { u: demo.amina, poste: 'Assistante comptable', jours: 11, exemples: false, cv: fichierDocx('CV_Amina_Djama_v1.docx', CV_AMINA_V1) });
    await ajouterAnalyse(db, {
      u: demo.amina, poste: 'Assistante comptable', jours: 7,
      cv: fichierDocx('CV_Amina_Djama.docx', CV_AMINA_V2),
      lettre: fichierDocx('Lettre_Amina_Djama.docx', LETTRE_AMINA),
    });
  }
  if (demo.omar) {
    await ajouterAnalyse(db, { u: demo.omar, poste: 'Agent logistique', jours: 5, offre: OFFRE_OMAR, cv: fichierDocx('CV_Omar_Bouh.docx', CV_OMAR) });
  }
  if (demo.fatouma) {
    await ajouterAnalyse(db, { u: demo.fatouma, poste: 'Responsable de magasin', jours: 4, lettre: fichierDocx('Lettre_Fatouma_Ali.docx', LETTRE_FATOUMA) });
  }
  if (demo.ibrahim) {
    await ajouterAnalyse(db, { u: demo.ibrahim, poste: 'Technicien de maintenance', jours: 6, cv: fichierDocx('CV_Ibrahim_Moussa.docx', CV_IBRAHIM) });
  }
  if (demo.ilyas) {
    const buf = readFileSync(CV_ILYAS_PDF);
    await ajouterAnalyse(db, { u: demo.ilyas, poste: 'Technicien support informatique', jours: 1, partage: 0, cv: { nom: 'CV_Ilyas_Youssouf.pdf', mime: 'application/pdf', buf, texte: extraireTexte(buf, 'x.pdf') } });
  }
}

// Pour vérifier les exemples à la main : node server/contenus/analyses-demo.js
export const EXEMPLES = { CV_AMINA_V1, CV_AMINA_V2, LETTRE_AMINA, CV_OMAR, OFFRE_OMAR, LETTRE_FATOUMA, CV_IBRAHIM, REECRITURES, CV_ILYAS_PDF, fichierDocx };
