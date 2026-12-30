// CV et lettres créés dans la plateforme : galerie, éditeur, versions, téléchargements.
import { maintenant } from '../db.js';
import { echec, iso, texte } from '../http.js';
import { role } from '../gardes.js';
import { MODELES_CV, LETTRES, METIERS, PALETTES, designParId, compterCrochets } from '../../src/cv/catalogue.js';
import { documentPdf } from '../cv/rendu-pdf.js';
import { documentDocx } from '../cv/rendu-docx.js';
import { nettoyer, resumerChangements, designValide, couleurValide, donneesDepart, ajouterVersion } from '../cv/documents.js';
import { creerAnalyse } from '../creation-analyse.js';
import { extraireTexte } from '../extraction.js';

const candidat = role('candidat');
const TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const ACTIONS = { cree: 'Création', enregistre: 'Enregistrement', restaure: 'Restauration', telecharge: 'Téléchargement', analyse: 'Envoi à l’analyse', duplique: 'Copie' };
const fichierNom = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'document';
const lire = (row) => { try { return JSON.parse(row.donnees); } catch { return {}; } };

export default function routesCv(routeur, ctx) {
  const { db } = ctx;

  const publicDoc = (d, versions) => {
    const design = designParId(d.design);
    return {
      id: d.id, type: d.type, titre: d.titre, metier: d.metier, design: d.design, designNom: design?.nom || d.design,
      couleur: d.couleur, crochets: Number(d.crochets), creeLe: iso(d.cree_le), majLe: iso(d.maj_le),
      ...(versions !== undefined ? { nbVersions: versions } : {}),
    };
  };
  async function monDocument(r) {
    const d = await db.get('SELECT * FROM document_cv WHERE id = ? AND utilisateur_id = ?', [Number(r.params.id), r.utilisateur.id]);
    if (!d) echec(404, 'Document introuvable.');
    return d;
  }
  async function versions(id) {
    const rows = await db.all('SELECT id, numero, design, couleur, action, resume, cree_le FROM version_cv WHERE document_id = ? ORDER BY numero DESC', [id]);
    return rows.map((v) => ({ numero: v.numero, design: v.design, designNom: designParId(v.design)?.nom || v.design, couleur: v.couleur, action: v.action, actionNom: ACTIONS[v.action] || v.action, resume: v.resume, date: iso(v.cree_le) }));
  }
  function envoyer(r, buf, format, nom) {
    r.res.writeHead(200, {
      'Content-Type': TYPES[format],
      'Content-Disposition': `attachment; filename="${fichierNom(nom)}.${format}"`,
      'Content-Length': buf.length,
      'Cache-Control': 'private, no-store',
    });
    r.res.end(buf);
  }
  const fabriquer = (donnees, design, couleur, format, titre) => (format === 'docx' ? documentDocx(donnees, design, couleur) : documentPdf(donnees, design, couleur, { titre }));
  const formatDe = (r) => {
    const f = String(r.query.format || 'pdf');
    if (!TYPES[f]) echec(400, 'Format inconnu : choisissez PDF ou Word.');
    return f;
  };

  // Catalogue (les mêmes données que dans le navigateur, pour vérification côté client).
  routeur.get('/api/cv/catalogue', candidat, () => ({
    metiers: Object.entries(METIERS).map(([id, m]) => ({ id, nom: m.nom, poste: m.poste })),
    designs: MODELES_CV.map(({ id, nom, metier, mise }) => ({ id, nom, metier, mise })),
    lettres: LETTRES.map(({ id, nom, detail }) => ({ id, nom, detail })),
    palettes: Object.entries(PALETTES).map(([id, p]) => ({ id, nom: p.nom })),
  }));

  // Mes CV et lettres, et les fichiers déposés pour analyse.
  routeur.get('/api/cv/documents', candidat, async (r) => {
    const uid = r.utilisateur.id;
    const docs = await db.all(
      `SELECT d.*, (SELECT COUNT(*) FROM version_cv v WHERE v.document_id = d.id) AS nb
       FROM document_cv d WHERE d.utilisateur_id = ? ORDER BY d.maj_le DESC, d.id DESC`, [uid]);
    const fichiers = await db.all(
      `SELECT d.id, d.type, d.nom_fichier, d.depose_le,
              (SELECT MAX(a.id) FROM analyse a WHERE a.cv_id = d.id OR a.lettre_id = d.id) AS analyse_id
       FROM document d WHERE d.utilisateur_id = ? ORDER BY d.depose_le DESC, d.id DESC`, [uid]);
    return {
      documents: docs.map((d) => ({ ...publicDoc(d, Number(d.nb)), donnees: lire(d) })),
      fichiers: fichiers.map((f) => ({ id: f.id, type: f.type, nom: f.nom_fichier, date: iso(f.depose_le), analyseId: f.analyse_id || null })),
    };
  });

  // Nouveau document à partir d'un modèle, pré-rempli avec le profil.
  routeur.post('/api/cv/documents', candidat, async (r) => {
    const u = r.utilisateur;
    const type = r.corps.type === 'lettre' ? 'lettre' : 'cv';
    const design = String(r.corps.design || '');
    if (!designValide(type, design)) echec(400, 'Modèle inconnu.');
    const d = designParId(design);
    const metier = type === 'cv' ? d.metier : null;
    const n = await db.get('SELECT COUNT(*) AS n FROM document_cv WHERE utilisateur_id = ?', [u.id]);
    if (Number(n.n) >= 50) echec(400, 'Vous avez déjà 50 documents : supprimez-en un pour en créer un nouveau.');
    const donnees = nettoyer(type, donneesDepart(type, metier, u));
    const titre = texte(r.corps.titre, 150) || (type === 'lettre' ? `Lettre — ${d.nom}` : `CV ${METIERS[metier].poste}`);
    const id = await db.tx(async (t) => {
      const { insertId } = await t.run('INSERT INTO document_cv (utilisateur_id, type, titre, metier, design, couleur, donnees, crochets, cree_le, maj_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [u.id, type, titre, metier, design, null, JSON.stringify(donnees), compterCrochets(donnees), maintenant(), maintenant()]);
      await ajouterVersion(t, insertId, { donnees, design, couleur: null, action: 'cree', resume: `Créé${type === 'lettre' ? 'e' : ''} à partir du modèle ${d.nom}` });
      return insertId;
    });
    return { id };
  });

  routeur.get('/api/cv/documents/:id', candidat, async (r) => {
    const d = await monDocument(r);
    return { ...publicDoc(d), donnees: lire(d), versions: await versions(d.id) };
  });

  // Enregistrement : automatique (sans version) ou explicite (crée une version).
  routeur.put('/api/cv/documents/:id', candidat, async (r) => {
    const d = await monDocument(r);
    const design = r.corps.design ? String(r.corps.design) : d.design;
    if (!designValide(d.type, design)) echec(400, 'Design inconnu.');
    const couleur = r.corps.couleur === undefined ? d.couleur : r.corps.couleur || null;
    if (!couleurValide(couleur)) echec(400, 'Couleur inconnue.');
    const donnees = r.corps.donnees ? nettoyer(d.type, r.corps.donnees) : lire(d);
    const titre = r.corps.titre !== undefined ? texte(r.corps.titre, 150) || d.titre : d.titre;
    const json = JSON.stringify(donnees);
    if (json.length > 200000) echec(400, 'Le document est trop long.');
    let numero = null;
    await db.tx(async (t) => {
      await t.run('UPDATE document_cv SET donnees = ?, design = ?, couleur = ?, titre = ?, crochets = ?, maj_le = ? WHERE id = ?',
        [json, design, couleur, titre, compterCrochets(donnees), maintenant(), d.id]);
      if (r.corps.version) {
        // Résumé par rapport à la dernière version enregistrée.
        const prec = await t.get('SELECT donnees, design, couleur FROM version_cv WHERE document_id = ? ORDER BY numero DESC LIMIT 1', [d.id]);
        const resume = prec ? resumerChangements({ donnees: lire(prec), design: prec.design, couleur: prec.couleur }, { donnees, design, couleur }) : 'Enregistré';
        numero = await ajouterVersion(t, d.id, { donnees, design, couleur, action: 'enregistre', resume });
      }
    });
    const maj = await db.get('SELECT * FROM document_cv WHERE id = ?', [d.id]);
    return { ...publicDoc(maj), numero, ...(numero ? { versions: await versions(d.id) } : {}) };
  });

  routeur.post('/api/cv/documents/:id/dupliquer', candidat, async (r) => {
    const d = await monDocument(r);
    const n = await db.get('SELECT COUNT(*) AS n FROM document_cv WHERE utilisateur_id = ?', [r.utilisateur.id]);
    if (Number(n.n) >= 50) echec(400, 'Vous avez déjà 50 documents : supprimez-en un pour en créer un nouveau.');
    const titre = `${d.titre} (copie)`.slice(0, 150);
    const id = await db.tx(async (t) => {
      const { insertId } = await t.run('INSERT INTO document_cv (utilisateur_id, type, titre, metier, design, couleur, donnees, crochets, cree_le, maj_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [d.utilisateur_id, d.type, titre, d.metier, d.design, d.couleur, d.donnees, d.crochets, maintenant(), maintenant()]);
      await ajouterVersion(t, insertId, { donnees: lire(d), design: d.design, couleur: d.couleur, action: 'duplique', resume: `Copie de « ${d.titre} »` });
      return insertId;
    });
    return { id };
  });

  routeur.delete('/api/cv/documents/:id', candidat, async (r) => {
    const d = await monDocument(r);
    if (String(r.corps?.confirmation || '') !== 'SUPPRIMER') echec(400, 'Confirmation manquante.');
    await db.tx(async (t) => {
      await t.run('DELETE FROM version_cv WHERE document_id = ?', [d.id]);
      await t.run('DELETE FROM document_cv WHERE id = ?', [d.id]);
    });
    return { ok: true };
  });

  // Restaurer une version : rien n'est effacé, une nouvelle version est créée.
  routeur.post('/api/cv/documents/:id/restaurer/:numero', candidat, async (r) => {
    const d = await monDocument(r);
    const v = await db.get('SELECT * FROM version_cv WHERE document_id = ? AND numero = ?', [d.id, Number(r.params.numero)]);
    if (!v) echec(404, 'Version introuvable.');
    const donnees = lire(v);
    await db.tx(async (t) => {
      await t.run('UPDATE document_cv SET donnees = ?, design = ?, couleur = ?, crochets = ?, maj_le = ? WHERE id = ?',
        [v.donnees, v.design, v.couleur, compterCrochets(donnees), maintenant(), d.id]);
      await ajouterVersion(t, d.id, { donnees, design: v.design, couleur: v.couleur, action: 'restaure', resume: `Version ${v.numero} restaurée` });
    });
    const maj = await db.get('SELECT * FROM document_cv WHERE id = ?', [d.id]);
    return { ...publicDoc(maj), donnees, versions: await versions(d.id) };
  });

  // Aperçu PDF d'une version de l'historique.
  routeur.get('/api/cv/documents/:id/versions/:numero/telecharger', candidat, async (r) => {
    const d = await monDocument(r);
    const v = await db.get('SELECT * FROM version_cv WHERE document_id = ? AND numero = ?', [d.id, Number(r.params.numero)]);
    if (!v) echec(404, 'Version introuvable.');
    const format = formatDe(r);
    const buf = await fabriquer(lire(v), designParId(v.design), v.couleur, format, d.titre);
    envoyer(r, buf, format, `${d.titre}_v${v.numero}`);
  });

  routeur.get('/api/cv/documents/:id/telecharger', candidat, async (r) => {
    const d = await monDocument(r);
    const format = formatDe(r);
    const donnees = lire(d);
    const buf = await fabriquer(donnees, designParId(d.design), d.couleur, format, d.titre);
    await ajouterVersion(db, d.id, { donnees, design: d.design, couleur: d.couleur, action: 'telecharge', resume: `Téléchargé en ${format === 'pdf' ? 'PDF' : 'Word'}` });
    envoyer(r, buf, format, `${donnees.nom || ''} ${d.titre}`);
  });

  // Modèle téléchargé tel quel, avec le nom et les coordonnées du profil.
  routeur.get('/api/cv/modeles/:design/telecharger', candidat, async (r) => {
    const d = designParId(String(r.params.design));
    if (!d) echec(404, 'Modèle introuvable.');
    const format = formatDe(r);
    const type = d.metier ? 'cv' : 'lettre';
    const donnees = nettoyer(type, donneesDepart(type, d.metier, r.utilisateur));
    const buf = await fabriquer(donnees, d, null, format, d.nom);
    envoyer(r, buf, format, `${type === 'cv' ? 'CV' : 'Lettre'}_${d.nom}`);
  });

  // Envoyer le document à l'analyse (même analyse qu'un fichier déposé).
  routeur.post('/api/cv/documents/:id/analyser', candidat, async (r) => {
    const d = await monDocument(r);
    if (!r.corps.consentement) echec(400, 'Votre accord est nécessaire pour analyser ce document.');
    const donnees = lire(d);
    const poste = texte(r.corps.poste, 150) || (d.type === 'cv' ? donnees.poste : String(donnees.objet || '').replace(/^Candidature (au poste )?(de |d’)?/i, '')) || r.utilisateur.poste_vise;
    if (!String(poste || '').trim()) echec(400, 'Indiquez le poste visé.', { poste: 'Indiquez le poste visé.' });
    const buf = documentDocx(donnees, designParId(d.design), d.couleur);
    const fichier = { nom: `${fichierNom(d.titre)}.docx`, buf, type: 'docx', texte: extraireTexte(buf, 'x.docx') };
    const res = await creerAnalyse(db, r.utilisateur, {
      cv: d.type === 'cv' ? fichier : null,
      lettre: d.type === 'lettre' ? fichier : null,
      poste: String(poste).slice(0, 150),
      offre: texte(r.corps.offre, 6000),
      partage: false,
    });
    await ajouterVersion(db, d.id, { donnees, design: d.design, couleur: d.couleur, action: 'analyse', resume: `Envoyé à l’analyse (note ${res.score}/100)` });
    return res;
  });
}
