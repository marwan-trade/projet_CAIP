// Formations des centres partenaires : une formation se suit au centre (sessions),
// en ligne (leçons), ou les deux. Routes candidat, centre partenaire et administrateur.
import { maintenant } from '../db.js';
import { bool, echec, iso, texte } from '../http.js';
import { emailValide, hacherMotDePasse, jeton } from '../securite.js';
import { initiales, role } from '../gardes.js';

const candidat = role('candidat');
const centre = role('centre');
const admin = role('administrateur');

const aujourdhui = () => maintenant().slice(0, 10);
const jsonListe = (v) => {
  try {
    const l = JSON.parse(v || '[]');
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
};
const ligne = (s) => texte(s, 200);

export default function routesFormation(routeur, ctx) {
  const { db } = ctx;

  // ---------- Données communes ----------
  async function sessionsDe(formationId, futuresSeulement = true) {
    const rows = await db.all(
      `SELECT s.*,
              (SELECT COUNT(*) FROM inscription i WHERE i.session_id = s.id AND i.statut = 'confirmee') AS confirmes,
              (SELECT COUNT(*) FROM inscription i WHERE i.session_id = s.id AND i.statut = 'demandee') AS demandes
       FROM session_formation s WHERE s.formation_id = ? ${futuresSeulement ? 'AND s.fin >= ?' : ''} ORDER BY s.debut`,
      futuresSeulement ? [formationId, aujourdhui()] : [formationId],
    );
    return rows.map((s) => ({
      id: s.id,
      debut: String(s.debut).slice(0, 10),
      fin: String(s.fin).slice(0, 10),
      horaires: s.horaires,
      lieu: s.lieu,
      places: Number(s.places),
      confirmes: Number(s.confirmes),
      demandes: Number(s.demandes),
      restantes: Math.max(0, Number(s.places) - Number(s.confirmes)),
    }));
  }

  async function leconsDe(formationId, uid = null) {
    const rows = await db.all(
      `SELECT l.*${uid ? ', (SELECT v.vue_le FROM lecon_vue v WHERE v.lecon_id = l.id AND v.candidat_id = ?) AS vue_le' : ''}
       FROM lecon l WHERE l.formation_id = ? ORDER BY l.ordre, l.id`,
      uid ? [uid, formationId] : [formationId],
    );
    return rows.map((l) => ({
      id: l.id,
      ordre: Number(l.ordre),
      titre: l.titre,
      resume: l.resume,
      duree: l.duree_min ? Number(l.duree_min) : null,
      video: l.video_url || null,
      vue: !!l.vue_le,
    }));
  }

  const fiche = (f) => ({
    id: f.id,
    titre: f.titre,
    secteur: f.secteur,
    description: f.description,
    competences: jsonListe(f.competences),
    prerequis: f.prerequis,
    site: f.site_url || f.centre_site || null,
    auCentre: bool(f.au_centre),
    enLigne: bool(f.en_ligne),
    statut: f.statut,
    motif: f.motif_correction,
    centre: { id: f.centre_id, nom: f.centre_nom, logo: f.centre_logo || null },
  });

  const SELECT_FORMATION = `SELECT f.*, c.nom AS centre_nom, c.logo_url AS centre_logo, c.site_url AS centre_site
    FROM formation f JOIN centre_partenaire c ON c.id = f.centre_id`;

  // Attestations d'un candidat : session terminée au centre, ou toutes les leçons suivies en ligne.
  async function attestationsDe(uid) {
    const auCentre = await db.all(
      `SELECT f.titre, i.terminee_le AS le FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id
       WHERE i.candidat_id = ? AND i.terminee_le IS NOT NULL`,
      [uid],
    );
    const enLigne = await db.all('SELECT f.titre, t.termine_le AS le FROM suivi_en_ligne t JOIN formation f ON f.id = t.formation_id WHERE t.candidat_id = ? AND t.termine_le IS NOT NULL', [uid]);
    return [...auCentre.map((a) => ({ ...a, mode: 'centre' })), ...enLigne.map((a) => ({ ...a, mode: 'en_ligne' }))].map((a) => ({ titre: a.titre, mode: a.mode, le: iso(a.le) }));
  }
  ctx.attestationsDe = attestationsDe;

  // =====================================================================
  // Candidat
  // =====================================================================
  routeur.get('/api/formations', candidat, async (r) => {
    const u = r.utilisateur;
    const rows = await db.all(`${SELECT_FORMATION} WHERE f.statut = 'publiee' AND c.visible = 1 ORDER BY f.publiee_le DESC, f.id DESC`);
    const liste = [];
    for (const f of rows) {
      const sessions = f.au_centre ? await sessionsDe(f.id) : [];
      const nbLecons = Number((await db.get('SELECT COUNT(*) AS n FROM lecon WHERE formation_id = ?', [f.id])).n);
      liste.push({ ...fiche(f), prochaineSession: sessions[0] || null, nbSessions: sessions.length, nbLecons });
    }
    // Recommandation simple : le secteur ou le poste visé du candidat dans le titre ou le secteur.
    const mots = `${u.secteur || ''} ${u.poste_vise || ''}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).filter((m) => m.length > 3);
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const recommandee = liste.find((f) => mots.some((m) => norm(`${f.titre} ${f.secteur}`).includes(m))) || null;
    return { formations: liste, recommandee: recommandee ? { id: recommandee.id, titre: recommandee.titre, centre: recommandee.centre.nom } : null, secteurs: [...new Set(liste.flatMap((f) => f.secteur.split('·').map((s) => s.trim())))] };
  });

  routeur.get('/api/candidat/inscriptions', candidat, async (r) => {
    const uid = r.utilisateur.id;
    const auCentre = await db.all(
      `SELECT i.id, i.statut, i.terminee_le, s.debut, s.fin, f.id AS formation_id, f.titre, c.nom AS centre
       FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id JOIN centre_partenaire c ON c.id = f.centre_id
       WHERE i.candidat_id = ? AND i.statut <> 'annulee' ORDER BY s.debut DESC`,
      [uid],
    );
    const enLigne = await db.all(
      `SELECT t.formation_id, t.termine_le, f.titre, c.nom AS centre,
              (SELECT COUNT(*) FROM lecon l WHERE l.formation_id = f.id) AS total,
              (SELECT COUNT(*) FROM lecon_vue v JOIN lecon l ON l.id = v.lecon_id WHERE l.formation_id = f.id AND v.candidat_id = t.candidat_id) AS vues
       FROM suivi_en_ligne t JOIN formation f ON f.id = t.formation_id JOIN centre_partenaire c ON c.id = f.centre_id
       WHERE t.candidat_id = ? ORDER BY t.commence_le DESC`,
      [uid],
    );
    return [
      ...enLigne.map((t) => ({ mode: 'en_ligne', formationId: t.formation_id, titre: t.titre, centre: t.centre, vues: Number(t.vues), total: Number(t.total), termine: !!t.termine_le })),
      ...auCentre.map((i) => ({ mode: 'centre', id: i.id, formationId: i.formation_id, titre: i.titre, centre: i.centre, debut: String(i.debut).slice(0, 10), fin: String(i.fin).slice(0, 10), statut: i.statut, termine: !!i.terminee_le })),
    ];
  });

  async function formationPubliee(id) {
    const f = await db.get(`${SELECT_FORMATION} WHERE f.id = ? AND f.statut = 'publiee'`, [Number(id)]);
    if (!f) echec(404, 'Formation introuvable.');
    return f;
  }

  routeur.get('/api/formations/:id', candidat, async (r) => {
    const uid = r.utilisateur.id;
    const f = await formationPubliee(r.params.id);
    const inscription = await db.get(
      `SELECT i.id, i.statut, i.session_id, i.terminee_le FROM inscription i JOIN session_formation s ON s.id = i.session_id
       WHERE s.formation_id = ? AND i.candidat_id = ? AND i.statut IN ('demandee', 'confirmee') ORDER BY i.id DESC LIMIT 1`,
      [f.id, uid],
    );
    const suivi = await db.get('SELECT * FROM suivi_en_ligne WHERE formation_id = ? AND candidat_id = ?', [f.id, uid]);
    return {
      ...fiche(f),
      sessions: f.au_centre ? await sessionsDe(f.id) : [],
      lecons: f.en_ligne ? await leconsDe(f.id, uid) : [],
      inscription: inscription ? { id: inscription.id, statut: inscription.statut, sessionId: inscription.session_id, termine: !!inscription.terminee_le } : null,
      enLigne_commence: !!suivi,
      enLigne_termine: !!suivi?.termine_le,
    };
  });

  routeur.post('/api/formations/:id/inscription', candidat, async (r) => {
    const uid = r.utilisateur.id;
    const f = await formationPubliee(r.params.id);
    if (!bool(f.au_centre)) echec(400, 'Cette formation ne se suit pas au centre.');
    if (!r.corps.partage) echec(400, 'Votre accord est nécessaire pour transmettre vos coordonnées au centre.');
    const s = (await sessionsDe(f.id)).find((x) => x.id === Number(r.corps.sessionId));
    if (!s) echec(400, 'Choisissez une session.');
    if (s.restantes <= 0) echec(409, 'Cette session est complète.');
    const deja = await db.get('SELECT id, statut FROM inscription WHERE session_id = ? AND candidat_id = ?', [s.id, uid]);
    if (deja && ['demandee', 'confirmee'].includes(deja.statut)) echec(409, 'Vous êtes déjà inscrit(e) à cette session.');
    if (deja) {
      await db.run("UPDATE inscription SET statut = 'demandee', message = ?, modifie_le = ? WHERE id = ?", [texte(r.corps.message, 500) || null, maintenant(), deja.id]);
    } else {
      await db.run('INSERT INTO inscription (session_id, candidat_id, statut, message, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?)', [s.id, uid, 'demandee', texte(r.corps.message, 500) || null, maintenant(), maintenant()]);
    }
    return { ok: true };
  });

  routeur.delete('/api/inscriptions/:id', candidat, async (r) => {
    const { changes } = await db.run("UPDATE inscription SET statut = 'annulee', modifie_le = ? WHERE id = ? AND candidat_id = ? AND statut IN ('demandee', 'confirmee')", [maintenant(), Number(r.params.id), r.utilisateur.id]);
    if (!changes) echec(404, 'Inscription introuvable.');
    return { ok: true };
  });

  routeur.post('/api/formations/:id/en-ligne', candidat, async (r) => {
    const f = await formationPubliee(r.params.id);
    if (!bool(f.en_ligne)) echec(400, 'Cette formation ne se suit pas en ligne.');
    if (!(await db.get('SELECT 1 AS ok FROM suivi_en_ligne WHERE formation_id = ? AND candidat_id = ?', [f.id, r.utilisateur.id]))) {
      await db.run('INSERT INTO suivi_en_ligne (candidat_id, formation_id, commence_le) VALUES (?, ?, ?)', [r.utilisateur.id, f.id, maintenant()]);
    }
    return { ok: true };
  });

  routeur.post('/api/lecons/:id/vue', candidat, async (r) => {
    const uid = r.utilisateur.id;
    const l = await db.get(`SELECT l.* FROM lecon l JOIN formation f ON f.id = l.formation_id WHERE l.id = ? AND f.statut = 'publiee' AND f.en_ligne = 1`, [Number(r.params.id)]);
    if (!l) echec(404, 'Leçon introuvable.');
    if (!(await db.get('SELECT 1 AS ok FROM suivi_en_ligne WHERE formation_id = ? AND candidat_id = ?', [l.formation_id, uid]))) {
      await db.run('INSERT INTO suivi_en_ligne (candidat_id, formation_id, commence_le) VALUES (?, ?, ?)', [uid, l.formation_id, maintenant()]);
    }
    if (!(await db.get('SELECT 1 AS ok FROM lecon_vue WHERE lecon_id = ? AND candidat_id = ?', [l.id, uid]))) {
      await db.run('INSERT INTO lecon_vue (candidat_id, lecon_id, vue_le) VALUES (?, ?, ?)', [uid, l.id, maintenant()]);
    }
    // Toutes les leçons suivies : formation terminée, attestation au parcours.
    const reste = await db.get('SELECT COUNT(*) AS n FROM lecon l WHERE l.formation_id = ? AND NOT EXISTS (SELECT 1 FROM lecon_vue v WHERE v.lecon_id = l.id AND v.candidat_id = ?)', [l.formation_id, uid]);
    const termine = Number(reste.n) === 0;
    if (termine) await db.run('UPDATE suivi_en_ligne SET termine_le = COALESCE(termine_le, ?) WHERE formation_id = ? AND candidat_id = ?', [maintenant(), l.formation_id, uid]);
    return { ok: true, termine };
  });

  // =====================================================================
  // Centre partenaire
  // =====================================================================
  const monCentre = (r) => {
    if (!r.utilisateur.centre_id) echec(403, 'Ce compte n’est relié à aucun centre.');
    return r.utilisateur.centre_id;
  };
  async function maFormation(r) {
    const f = await db.get(`${SELECT_FORMATION} WHERE f.id = ? AND f.centre_id = ?`, [Number(r.params.id), monCentre(r)]);
    if (!f) echec(404, 'Formation introuvable.');
    return f;
  }

  routeur.get('/api/centre/tableau-de-bord', centre, async (r) => {
    const cid = monCentre(r);
    const c = await db.get('SELECT nom, logo_url, site_url FROM centre_partenaire WHERE id = ?', [cid]);
    const formations = [];
    for (const f of await db.all(`${SELECT_FORMATION} WHERE f.centre_id = ? ORDER BY f.cree_le DESC, f.id DESC`, [cid])) {
      const sessions = await sessionsDe(f.id);
      const nbLecons = Number((await db.get('SELECT COUNT(*) AS n FROM lecon WHERE formation_id = ?', [f.id])).n);
      const apprenants = Number((await db.get('SELECT COUNT(*) AS n FROM suivi_en_ligne WHERE formation_id = ?', [f.id])).n);
      formations.push({ ...fiche(f), prochaineSession: sessions[0] || null, nbLecons, apprenants });
    }
    const demandes = await db.all(
      `SELECT i.id, i.message, i.cree_le, u.nom_complet, f.titre, s.debut, s.fin,
              (SELECT COUNT(*) FROM lecon_vue v JOIN lecon l ON l.id = v.lecon_id WHERE l.formation_id = f.id AND v.candidat_id = u.id) AS lecons_vues
       FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id JOIN utilisateur u ON u.id = i.candidat_id
       WHERE f.centre_id = ? AND i.statut = 'demandee' ORDER BY i.cree_le`,
      [cid],
    );
    const n = async (sql) => Number((await db.get(sql, [cid])).n);
    return {
      centre: { nom: c?.nom, logo: c?.logo_url },
      kpis: {
        publiees: formations.filter((f) => f.statut === 'publiee').length,
        enAttente: formations.filter((f) => f.statut === 'en_attente').length,
        demandes: demandes.length,
        stagiaires: await n("SELECT COUNT(*) AS n FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id WHERE f.centre_id = ? AND i.statut = 'confirmee' AND i.terminee_le IS NULL"),
        apprenants: await n('SELECT COUNT(*) AS n FROM suivi_en_ligne t JOIN formation f ON f.id = t.formation_id WHERE f.centre_id = ?'),
        attestations: (await n("SELECT COUNT(*) AS n FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id WHERE f.centre_id = ? AND i.terminee_le IS NOT NULL"))
          + (await n('SELECT COUNT(*) AS n FROM suivi_en_ligne t JOIN formation f ON f.id = t.formation_id WHERE f.centre_id = ? AND t.termine_le IS NOT NULL')),
      },
      formations,
      demandes: demandes.map((d) => ({ id: d.id, nom: d.nom_complet, initiales: initiales(d.nom_complet), formation: d.titre, debut: String(d.debut).slice(0, 10), fin: String(d.fin).slice(0, 10), message: d.message, date: iso(d.cree_le), leconsVues: Number(d.lecons_vues) })),
    };
  });

  function lireFiche(c) {
    const champs = {};
    const titre = ligne(c.titre);
    if (!titre) champs.titre = 'Indiquez l’intitulé.';
    const auCentre = !!c.auCentre;
    const enLigne = !!c.enLigne;
    if (!auCentre && !enLigne) champs.modes = 'Choisissez au moins une façon de suivre la formation.';
    const site = texte(c.site, 500);
    if (site && !/^https?:\/\//.test(site)) champs.site = 'L’adresse doit commencer par https://';
    if (Object.keys(champs).length) echec(400, 'Vérifiez le formulaire.', champs);
    const competences = (Array.isArray(c.competences) ? c.competences : String(c.competences || '').split('\n')).map((x) => texte(x, 200)).filter(Boolean).slice(0, 12);
    return [titre, texte(c.secteur, 120) || 'Tous secteurs', texte(c.description, 5000) || '', JSON.stringify(competences), texte(c.prerequis, 500) || null, site || null, auCentre ? 1 : 0, enLigne ? 1 : 0];
  }

  routeur.post('/api/centre/formations', centre, async (r) => {
    const cid = monCentre(r);
    const v = lireFiche(r.corps);
    const statut = r.corps.envoyer ? 'en_attente' : 'brouillon';
    const { insertId } = await db.run(
      'INSERT INTO formation (centre_id, titre, secteur, description, competences, prerequis, site_url, au_centre, en_ligne, statut, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [cid, ...v, statut, maintenant(), maintenant()],
    );
    await ctx.journal(r.utilisateur.id, 'formation.creee', `${v[0]} (${statut === 'en_attente' ? 'envoyée pour validation' : 'brouillon'})`);
    return { id: insertId };
  });

  routeur.get('/api/centre/formations/:id', centre, async (r) => {
    const f = await maFormation(r);
    const sessions = await sessionsDe(f.id, false);
    const inscrits = await db.all(
      `SELECT i.id, i.session_id, i.statut, i.presence, i.terminee_le, i.message, u.nom_complet, u.email, u.telephone
       FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN utilisateur u ON u.id = i.candidat_id
       WHERE s.formation_id = ? AND i.statut IN ('demandee', 'confirmee') ORDER BY u.nom_complet`,
      [f.id],
    );
    const enLigne = await db.get('SELECT COUNT(*) AS commences, SUM(CASE WHEN termine_le IS NOT NULL THEN 1 ELSE 0 END) AS termines FROM suivi_en_ligne WHERE formation_id = ?', [f.id]);
    return {
      ...fiche(f),
      sessions,
      inscrits: inscrits.map((i) => ({ id: i.id, sessionId: i.session_id, statut: i.statut, presence: i.presence, termine: !!i.terminee_le, message: i.message, nom: i.nom_complet, email: i.email, telephone: i.telephone })),
      lecons: await leconsDe(f.id),
      enLigneStats: { commences: Number(enLigne?.commences || 0), termines: Number(enLigne?.termines || 0) },
    };
  });

  routeur.patch('/api/centre/formations/:id', centre, async (r) => {
    const f = await maFormation(r);
    const v = lireFiche({ ...fiche(f), site: f.site_url, ...r.corps });
    // Une formation déjà publiée reste visible ; les autres repassent en validation si le centre l'envoie.
    const statut = f.statut === 'publiee' ? 'publiee' : r.corps.envoyer ? 'en_attente' : f.statut === 'a_corriger' ? 'a_corriger' : 'brouillon';
    await db.run('UPDATE formation SET titre = ?, secteur = ?, description = ?, competences = ?, prerequis = ?, site_url = ?, au_centre = ?, en_ligne = ?, statut = ?, modifie_le = ? WHERE id = ?', [...v, statut, maintenant(), f.id]);
    await ctx.journal(r.utilisateur.id, 'formation.modifiee', `${v[0]}${statut === 'en_attente' && f.statut !== 'en_attente' ? ' (envoyée pour validation)' : ''}`);
    return { ok: true, statut };
  });

  function lireSession(c) {
    const debut = String(c.debut || '').slice(0, 10);
    const fin = String(c.fin || '').slice(0, 10);
    const places = Number(c.places);
    const champs = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(debut)) champs.debut = 'Date de début invalide.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fin) || fin < debut) champs.fin = 'La fin doit suivre le début.';
    if (!ligne(c.lieu)) champs.lieu = 'Indiquez le lieu.';
    if (!(places > 0 && places <= 500)) champs.places = 'Entre 1 et 500 places.';
    if (Object.keys(champs).length) echec(400, 'Vérifiez la session.', champs);
    return [debut, fin, texte(c.horaires, 80) || null, ligne(c.lieu), Math.round(places)];
  }

  routeur.post('/api/centre/formations/:id/sessions', centre, async (r) => {
    const f = await maFormation(r);
    const v = lireSession(r.corps);
    const { insertId } = await db.run('INSERT INTO session_formation (formation_id, debut, fin, horaires, lieu, places, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)', [f.id, ...v, maintenant()]);
    return { id: insertId };
  });

  async function maSession(r) {
    const s = await db.get('SELECT s.* FROM session_formation s JOIN formation f ON f.id = s.formation_id WHERE s.id = ? AND f.centre_id = ?', [Number(r.params.id), monCentre(r)]);
    if (!s) echec(404, 'Session introuvable.');
    return s;
  }

  routeur.patch('/api/centre/sessions/:id', centre, async (r) => {
    const s = await maSession(r);
    const v = lireSession({ debut: String(s.debut).slice(0, 10), fin: String(s.fin).slice(0, 10), horaires: s.horaires, lieu: s.lieu, places: s.places, ...r.corps });
    await db.run('UPDATE session_formation SET debut = ?, fin = ?, horaires = ?, lieu = ?, places = ? WHERE id = ?', [...v, s.id]);
    return { ok: true };
  });

  routeur.delete('/api/centre/sessions/:id', centre, async (r) => {
    const s = await maSession(r);
    const n = await db.get("SELECT COUNT(*) AS n FROM inscription WHERE session_id = ? AND statut = 'confirmee'", [s.id]);
    if (Number(n.n) > 0) echec(409, 'Cette session a des inscrits confirmés : prévenez-les avant de la supprimer.');
    await db.run('DELETE FROM session_formation WHERE id = ?', [s.id]);
    return { ok: true };
  });

  routeur.patch('/api/centre/inscriptions/:id', centre, async (r) => {
    const i = await db.get(
      'SELECT i.* FROM inscription i JOIN session_formation s ON s.id = i.session_id JOIN formation f ON f.id = s.formation_id WHERE i.id = ? AND f.centre_id = ?',
      [Number(r.params.id), monCentre(r)],
    );
    if (!i) echec(404, 'Inscription introuvable.');
    const c = r.corps;
    if (c.statut) {
      if (!['confirmee', 'refusee'].includes(c.statut) || i.statut !== 'demandee') echec(400, 'Changement impossible.');
      if (c.statut === 'confirmee') {
        const s = await db.get("SELECT s.places, (SELECT COUNT(*) FROM inscription x WHERE x.session_id = s.id AND x.statut = 'confirmee') AS n FROM session_formation s WHERE s.id = ?", [i.session_id]);
        if (Number(s.n) >= Number(s.places)) echec(409, 'La session est complète.');
      }
      await db.run('UPDATE inscription SET statut = ?, modifie_le = ? WHERE id = ?', [c.statut, maintenant(), i.id]);
    }
    if ('presence' in c) await db.run('UPDATE inscription SET presence = ?, modifie_le = ? WHERE id = ?', [texte(c.presence, 40) || null, maintenant(), i.id]);
    if ('termine' in c) {
      if (i.statut !== 'confirmee' && c.termine) echec(400, 'Confirmez d’abord l’inscription.');
      await db.run('UPDATE inscription SET terminee_le = ?, modifie_le = ? WHERE id = ?', [c.termine ? maintenant() : null, maintenant(), i.id]);
    }
    return { ok: true };
  });

  // Leçons de la version en ligne (la vidéo sera ajoutée plus tard).
  routeur.post('/api/centre/formations/:id/lecons', centre, async (r) => {
    const f = await maFormation(r);
    const titre = ligne(r.corps.titre);
    if (!titre) echec(400, 'Vérifiez la leçon.', { titre: 'Indiquez le titre de la leçon.' });
    const ordre = Number((await db.get('SELECT COALESCE(MAX(ordre), 0) AS n FROM lecon WHERE formation_id = ?', [f.id])).n) + 1;
    const duree = Number(r.corps.duree);
    const { insertId } = await db.run('INSERT INTO lecon (formation_id, ordre, titre, resume, duree_min) VALUES (?, ?, ?, ?, ?)', [f.id, ordre, titre, texte(r.corps.resume, 3000) || null, duree > 0 ? Math.round(duree) : null]);
    return { id: insertId };
  });

  async function maLecon(r) {
    const l = await db.get('SELECT l.* FROM lecon l JOIN formation f ON f.id = l.formation_id WHERE l.id = ? AND f.centre_id = ?', [Number(r.params.id), monCentre(r)]);
    if (!l) echec(404, 'Leçon introuvable.');
    return l;
  }

  routeur.patch('/api/centre/lecons/:id', centre, async (r) => {
    const l = await maLecon(r);
    if (r.corps.deplacer === 'haut' || r.corps.deplacer === 'bas') {
      const voisine = await db.get(
        `SELECT id, ordre FROM lecon WHERE formation_id = ? AND ordre ${r.corps.deplacer === 'haut' ? '<' : '>'} ? ORDER BY ordre ${r.corps.deplacer === 'haut' ? 'DESC' : 'ASC'} LIMIT 1`,
        [l.formation_id, l.ordre],
      );
      if (voisine) {
        await db.run('UPDATE lecon SET ordre = ? WHERE id = ?', [voisine.ordre, l.id]);
        await db.run('UPDATE lecon SET ordre = ? WHERE id = ?', [l.ordre, voisine.id]);
      }
      return { ok: true };
    }
    const titre = ligne(r.corps.titre ?? l.titre);
    if (!titre) echec(400, 'Indiquez le titre de la leçon.');
    const duree = Number(r.corps.duree ?? l.duree_min);
    await db.run('UPDATE lecon SET titre = ?, resume = ?, duree_min = ? WHERE id = ?', [titre, texte(r.corps.resume ?? l.resume, 3000) || null, duree > 0 ? Math.round(duree) : null, l.id]);
    return { ok: true };
  });

  routeur.delete('/api/centre/lecons/:id', centre, async (r) => {
    const l = await maLecon(r);
    await db.run('DELETE FROM lecon WHERE id = ?', [l.id]);
    return { ok: true };
  });

  // =====================================================================
  // Administrateur
  // =====================================================================
  routeur.get('/api/admin/formations', admin, async () => {
    const rows = await db.all(`${SELECT_FORMATION} ORDER BY f.modifie_le DESC, f.id DESC`);
    const formations = [];
    for (const f of rows) {
      const sessions = await sessionsDe(f.id);
      const nbLecons = Number((await db.get('SELECT COUNT(*) AS n FROM lecon WHERE formation_id = ?', [f.id])).n);
      const apprenants = Number((await db.get('SELECT COUNT(*) AS n FROM suivi_en_ligne WHERE formation_id = ?', [f.id])).n);
      formations.push({ ...fiche(f), prochaineSession: sessions[0] || null, nbSessions: sessions.length, nbLecons, apprenants, modifieLe: iso(f.modifie_le) });
    }
    const centres = await db.all(
      `SELECT c.id, c.nom, c.site_url, c.visible,
              (SELECT u.email FROM utilisateur u WHERE u.centre_id = c.id AND u.role = 'centre' ORDER BY u.id LIMIT 1) AS email,
              (SELECT u.actif FROM utilisateur u WHERE u.centre_id = c.id AND u.role = 'centre' ORDER BY u.id LIMIT 1) AS actif
       FROM centre_partenaire c ORDER BY c.ordre, c.nom`,
    );
    const n = async (sql, p = []) => Number((await db.get(sql, p)).n);
    const debutMois = `${maintenant().slice(0, 7)}-01 00:00:00`;
    return {
      kpis: {
        aValider: formations.filter((f) => f.statut === 'en_attente').length,
        publiees: formations.filter((f) => f.statut === 'publiee').length,
        inscriptionsMois: await n('SELECT COUNT(*) AS n FROM inscription WHERE cree_le >= ?', [debutMois]),
        apprenantsMois: await n('SELECT COUNT(*) AS n FROM suivi_en_ligne WHERE commence_le >= ?', [debutMois]),
      },
      formations,
      centres: centres.map((c) => ({ id: c.id, nom: c.nom, site: c.site_url, visible: bool(c.visible), email: c.email, compte: c.email ? (bool(c.actif) ? 'actif' : 'desactive') : null, formations: formations.filter((f) => f.centre.id === c.id).length })),
    };
  });

  routeur.post('/api/admin/formations/:id/decision', admin, async (r) => {
    const f = await db.get('SELECT * FROM formation WHERE id = ?', [Number(r.params.id)]);
    if (!f) echec(404, 'Formation introuvable.');
    const now = maintenant();
    if (r.corps.decision === 'publier') {
      await db.run("UPDATE formation SET statut = 'publiee', motif_correction = NULL, publiee_le = COALESCE(publiee_le, ?), modifie_le = ? WHERE id = ?", [now, now, f.id]);
      await ctx.journal(r.utilisateur.id, 'formation.publiee', f.titre);
    } else if (r.corps.decision === 'corriger') {
      const motif = texte(r.corps.motif, 500);
      if (!motif) echec(400, 'Indiquez ce qu’il faut corriger.', { motif: 'Indiquez ce qu’il faut corriger.' });
      await db.run("UPDATE formation SET statut = 'a_corriger', motif_correction = ?, modifie_le = ? WHERE id = ?", [motif, now, f.id]);
      await ctx.journal(r.utilisateur.id, 'formation.a_corriger', `${f.titre} : ${motif}`);
    } else if (r.corps.decision === 'retirer') {
      await db.run("UPDATE formation SET statut = 'a_corriger', motif_correction = ?, modifie_le = ? WHERE id = ?", [texte(r.corps.motif, 500) || 'Retirée par l’administrateur.', now, f.id]);
      await ctx.journal(r.utilisateur.id, 'formation.retiree', f.titre);
    } else {
      echec(400, 'Décision inconnue.');
    }
    return { ok: true };
  });

  // Compte d'un centre partenaire : crée (ou retrouve) sa fiche partenaire et son accès.
  routeur.post('/api/admin/centres', admin, async (r) => {
    const nom = texte(r.corps.nom, 150);
    const email = texte(r.corps.email, 255).toLowerCase();
    const site = texte(r.corps.site, 500);
    const champs = {};
    if (!nom) champs.nom = 'Indiquez le nom du centre.';
    if (!emailValide(email)) champs.email = 'Adresse e-mail invalide.';
    if (site && !/^https?:\/\//.test(site)) champs.site = 'L’adresse doit commencer par https://';
    if (!champs.email && (await db.get('SELECT id FROM utilisateur WHERE email = ?', [email]))) champs.email = 'Un compte existe déjà avec cette adresse.';
    if (Object.keys(champs).length) echec(400, 'Vérifiez le formulaire.', champs);
    let c = await db.get('SELECT id FROM centre_partenaire WHERE LOWER(nom) = ?', [nom.toLowerCase()]);
    if (!c) {
      const ordre = Number((await db.get('SELECT COALESCE(MAX(ordre), 0) AS n FROM centre_partenaire')).n) + 1;
      c = { id: (await db.run('INSERT INTO centre_partenaire (nom, site_url, ordre, cree_le) VALUES (?, ?, ?, ?)', [nom, site || null, ordre, maintenant()])).insertId };
    } else if (site) {
      await db.run('UPDATE centre_partenaire SET site_url = ? WHERE id = ?', [site, c.id]);
    }
    const provisoire = `Caip-${jeton().slice(0, 10)}`;
    await db.run(
      'INSERT INTO utilisateur (nom_complet, email, mot_de_passe_hash, role, centre_id, cgu_acceptees_le, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nom, email, await hacherMotDePasse(provisoire), 'centre', c.id, maintenant(), maintenant(), maintenant()],
    );
    await ctx.journal(r.utilisateur.id, 'compte.cree', `centre : ${email} (${nom})`);
    return { motDePasseProvisoire: provisoire };
  });
}
