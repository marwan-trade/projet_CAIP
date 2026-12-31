// CV et lettres de l'éditeur : contrôle des données saisies, résumé des
// changements entre deux versions, exemples de démonstration.
import { MODELES_CV, LETTRES, MASQUABLES, designParId, nouveauCV, nouvelleLettre, compterCrochets, PALETTES } from '../../src/cv/catalogue.js';
import { maintenant } from '../db.js';

const MAX_TEXTE = 3000;
const ch = (v, max = MAX_TEXTE) => String(v ?? '').replace(/\r\n?/g, '\n').slice(0, max);
const liste = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f) : []);

// Données propres et complètes, quelle que soit la saisie reçue.
export function nettoyer(type, d = {}) {
  if (type === 'lettre') {
    return {
      nom: ch(d.nom, 120), tel: ch(d.tel, 60), email: ch(d.email, 160), ville: ch(d.ville, 160),
      destinataire: ch(d.destinataire, 160), entreprise: ch(d.entreprise, 160), adresse: ch(d.adresse, 240),
      lieuDate: ch(d.lieuDate, 120), objet: ch(d.objet, 240), appel: ch(d.appel, 120),
      paragraphes: liste(d.paragraphes, 8, (p) => ch(p)),
      politesse: ch(d.politesse, 600),
    };
  }
  return {
    nom: ch(d.nom, 120), poste: ch(d.poste, 150), tel: ch(d.tel, 60), email: ch(d.email, 160), ville: ch(d.ville, 160),
    profil: ch(d.profil, 1500),
    experiences: liste(d.experiences, 15, (e) => ({ titre: ch(e?.titre, 200), dates: ch(e?.dates, 60), missions: liste(e?.missions, 12, (m) => ch(m, 400)) })),
    formations: liste(d.formations, 10, (f) => ch(f, 300)),
    competences: ch(d.competences, 800), outils: ch(d.outils, 600), langues: ch(d.langues, 400),
    extra: { titre: ch(d.extra?.titre, 80), texte: ch(d.extra?.texte, 1000) },
    chiffres: ch(d.chiffres, 400),
    rubriques: liste(d.rubriques, 8, (r) => ({ titre: ch(r?.titre, 80), texte: ch(r?.texte, 1500) })),
    masquer: (Array.isArray(d.masquer) ? d.masquer : []).filter((k) => Object.prototype.hasOwnProperty.call(MASQUABLES, k)),
  };
}

const LIBELLES = {
  nom: 'Nom', poste: 'Poste', tel: 'Téléphone', email: 'E-mail', ville: 'Adresse', profil: 'Profil',
  competences: 'Compétences', outils: 'Outils', langues: 'Langues', chiffres: 'Chiffres clés',
  destinataire: 'Destinataire', entreprise: 'Entreprise', adresse: 'Adresse de l’entreprise', lieuDate: 'Lieu et date',
  objet: 'Objet', appel: 'Formule d’appel', politesse: 'Formule de politesse',
};
const nomDesign = (id) => designParId(id)?.nom || id;
const nomCouleur = (c) => (c && PALETTES[c] ? PALETTES[c].nom : 'couleurs du design');

// Résumé lisible de ce qui a changé, pour l'historique.
export function resumerChangements(avant, apres) {
  const out = [];
  if (avant.design !== apres.design) out.push(`Design changé : ${nomDesign(avant.design)} → ${nomDesign(apres.design)}`);
  if ((avant.couleur || null) !== (apres.couleur || null)) out.push(`Couleur changée : ${nomCouleur(avant.couleur)} → ${nomCouleur(apres.couleur)}`);
  const a = avant.donnees || {};
  const b = apres.donnees || {};
  for (const k of Object.keys(LIBELLES)) if (k in b && (a[k] ?? '') !== (b[k] ?? '')) out.push(`Texte modifié : ${LIBELLES[k]}`);
  const ea = a.experiences || [];
  const eb = b.experiences || [];
  if (eb.length > ea.length) out.push(`Expérience ajoutée${eb.at(-1)?.titre ? ` : ${eb.at(-1).titre}` : ''}`);
  if (eb.length < ea.length) out.push('Expérience supprimée');
  for (let i = 0; i < Math.min(ea.length, eb.length); i++) {
    if (ea[i].titre !== eb[i].titre || ea[i].dates !== eb[i].dates) out.push(`Texte modifié : Expérience ${i + 1}`);
    const ma = ea[i].missions || [];
    const mb = eb[i].missions || [];
    if (ma.length !== mb.length) out.push(`Missions de l’expérience ${i + 1} : ${mb.length > ma.length ? 'ajout' : 'suppression'}`);
    else for (let j = 0; j < mb.length; j++) if (ma[j] !== mb[j]) out.push(`Texte modifié : Expérience ${i + 1}, mission ${j + 1}`);
  }
  if (JSON.stringify(a.formations || []) !== JSON.stringify(b.formations || [])) out.push('Texte modifié : Formation');
  if (JSON.stringify(a.extra || {}) !== JSON.stringify(b.extra || {})) out.push(`Texte modifié : ${b.extra?.titre || 'rubrique du métier'}`);
  const ma = (a.masquer || []).join(',');
  const mb = (b.masquer || []).join(',');
  if (ma !== mb) out.push('Rubriques affichées modifiées');
  const ra = a.rubriques || [];
  const rb = b.rubriques || [];
  if (rb.length > ra.length) out.push(`Rubrique ajoutée : ${rb.at(-1)?.titre || 'sans titre'}`);
  else if (rb.length < ra.length) out.push('Rubrique supprimée');
  else if (JSON.stringify(ra) !== JSON.stringify(rb)) out.push('Texte modifié : rubriques personnelles');
  const pa = a.paragraphes || [];
  const pb = b.paragraphes || [];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if (pa[i] !== pb[i]) out.push(`Texte modifié : paragraphe ${i + 1}`);
  if (!out.length) return 'Aucun changement';
  return out.length > 3 ? `${out.slice(0, 3).join(' · ')} · et ${out.length - 3} autre(s)` : out.join(' · ');
}

export const designValide = (type, id) => (type === 'lettre' ? LETTRES : MODELES_CV).some((d) => d.id === id);
export const couleurValide = (c) => !c || Object.prototype.hasOwnProperty.call(PALETTES, c);

// Données de départ pré-remplies avec le profil du candidat.
export const profilDe = (u) => ({ nom: u.nom_complet, email: u.email, telephone: u.telephone, poste: u.poste_vise });
export const donneesDepart = (type, metier, u) => (type === 'lettre' ? nouvelleLettre(profilDe(u)) : nouveauCV(metier, profilDe(u)));

export async function ajouterVersion(t, documentId, { donnees, design, couleur, action, resume }) {
  const r = await t.get('SELECT MAX(numero) AS n FROM version_cv WHERE document_id = ?', [documentId]);
  const numero = Number(r?.n || 0) + 1;
  await t.run('INSERT INTO version_cv (document_id, numero, donnees, design, couleur, action, resume, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [documentId, numero, JSON.stringify(donnees), design, couleur || null, action, resume ? String(resume).slice(0, 400) : null, maintenant()]);
  return numero;
}

// Exemples pour la démonstration : Amina a déjà deux CV et une lettre, avec un historique.
export async function exemplesEditeur(db) {
  const amina = await db.get("SELECT * FROM utilisateur WHERE email = 'amina@exemple.com'");
  if (!amina) return;
  const jour = 24 * 3600 * 1000;
  const creer = async (type, titre, metier, design, donnees, etapes) => {
    const debut = maintenant(-etapes[0].il_y_a * jour);
    const { insertId } = await db.run('INSERT INTO document_cv (utilisateur_id, type, titre, metier, design, couleur, donnees, crochets, cree_le, maj_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [amina.id, type, titre, metier, design, null, JSON.stringify(donnees), compterCrochets(donnees), debut, debut]);
    let numero = 0;
    let dernier = { donnees, design, couleur: null };
    for (const e of etapes) {
      const d = e.modifier ? e.modifier(JSON.parse(JSON.stringify(dernier.donnees))) : dernier.donnees;
      const v = { donnees: d, design: e.design || dernier.design, couleur: e.couleur === undefined ? dernier.couleur : e.couleur };
      numero += 1;
      const quand = maintenant(-e.il_y_a * jour);
      await db.run('INSERT INTO version_cv (document_id, numero, donnees, design, couleur, action, resume, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [insertId, numero, JSON.stringify(v.donnees), v.design, v.couleur, e.action || 'enregistre', e.resume || resumerChangements(dernier, v), quand]);
      dernier = v;
      await db.run('UPDATE document_cv SET donnees = ?, design = ?, couleur = ?, crochets = ?, maj_le = ? WHERE id = ?',
        [JSON.stringify(v.donnees), v.design, v.couleur, compterCrochets(v.donnees), quand, insertId]);
    }
  };
  const profil = profilDe(amina);
  const base = nouveauCV('compta', profil);
  base.ville = 'Quartier 7, Djibouti';
  await creer('cv', 'CV Assistante comptable', 'compta', 'compta-bilan', base, [
    { il_y_a: 9, action: 'cree', resume: 'Créé à partir du modèle Bilan' },
    { il_y_a: 8, modifier: (d) => { d.profil = 'Diplômée d’une licence en comptabilité, à l’aise avec la saisie, les rapprochements et la TVA. Disponible immédiatement.'; return d; } },
    { il_y_a: 6, modifier: (d) => { d.experiences[0].titre = 'Assistante comptable — Cabinet Djibouti Audit'; d.experiences[0].dates = '2024 – 2025'; d.experiences[0].missions[0] = 'Saisi 300 factures fournisseurs par mois dans Sage'; return d; } },
    { il_y_a: 5, design: 'compta-grand-livre' },
    { il_y_a: 3, design: 'compta-bilan', couleur: 'vert' },
    { il_y_a: 3, action: 'telecharge', resume: 'Téléchargé en PDF' },
  ]);
  await creer('cv', 'CV Comptable — version courte', 'compta', 'compta-audit', { ...base, rubriques: [] }, [
    { il_y_a: 4, action: 'cree', resume: 'Créé à partir du modèle Audit' },
    { il_y_a: 2, modifier: (d) => { d.rubriques.push({ titre: 'Bénévolat', texte: 'Trésorière de l’association des étudiants — 2023' }); return d; } },
  ]);
  const lettre = nouvelleLettre(profil);
  await creer('lettre', 'Lettre — Cabinet Djibouti Audit', null, 'lettre-sobre', lettre, [
    { il_y_a: 3, action: 'cree', resume: 'Créée à partir du modèle Sobre' },
    { il_y_a: 1, modifier: (d) => { d.entreprise = 'Cabinet Djibouti Audit'; d.destinataire = 'Madame la Directrice'; return d; } },
  ]);
}
