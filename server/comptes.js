// Suppression complète d'un compte et de toutes ses données.
//
// Les suppressions sont faites une par une, sans compter sur les « ON DELETE
// CASCADE » de la base : certaines bases compatibles MySQL (TiDB) peuvent ne
// pas les appliquer.
export async function supprimerUtilisateur(db, uid) {
  await db.tx(async (t) => {
    const demandes = 'SELECT id FROM demande_accompagnement WHERE candidat_id = ?';
    const analyses = 'SELECT id FROM analyse WHERE utilisateur_id = ?';
    await t.run(`DELETE FROM message WHERE auteur_id = ? OR demande_id IN (${demandes})`, [uid, uid]);
    await t.run('DELETE FROM demande_accompagnement WHERE candidat_id = ?', [uid]);
    await t.run(`DELETE FROM recommandation WHERE analyse_id IN (${analyses})`, [uid]);
    await t.run(`DELETE FROM proposition WHERE analyse_id IN (${analyses})`, [uid]);
    await t.run('DELETE FROM version_cv WHERE document_id IN (SELECT id FROM document_cv WHERE utilisateur_id = ?)', [uid]);
    for (const [table, colonne] of [
      ['document_cv', 'utilisateur_id'],
      ['analyse', 'utilisateur_id'],
      ['document', 'utilisateur_id'],
      ['demande_ia', 'utilisateur_id'],
      ['utilisation_modele', 'utilisateur_id'],
      ['progression_module', 'utilisateur_id'],
      ['inscription', 'candidat_id'],
      ['suivi_en_ligne', 'candidat_id'],
      ['lecon_vue', 'candidat_id'],
      ['session_utilisateur', 'utilisateur_id'],
      ['reinitialisation_mot_de_passe', 'utilisateur_id'],
    ]) {
      await t.run(`DELETE FROM ${table} WHERE ${colonne} = ?`, [uid]);
    }
    // Le journal d'audit garde la trace des actions, sans l'auteur supprimé.
    await t.run('UPDATE journal_audit SET utilisateur_id = NULL WHERE utilisateur_id = ?', [uid]);
    await t.run('DELETE FROM utilisateur WHERE id = ?', [uid]);
  });
}

// Qui peut agir sur quel compte (désactiver, changer le rôle, supprimer) :
// - personne sur son propre compte ni sur le super administrateur ;
// - seul le super administrateur sur les autres administrateurs ;
// - tout administrateur sur les autres comptes.
export function peutGerer(acteur, cible) {
  if (!acteur || !cible || acteur.id === cible.id) return false;
  if (Number(cible.super_admin) === 1) return false;
  if (cible.role === 'administrateur') return Number(acteur.super_admin) === 1;
  return acteur.role === 'administrateur';
}

// Le super administrateur peut être rattaché à une adresse personnelle, gardée
// hors du code : SUPER_ADMIN_EMAIL (et, pour créer le compte s'il n'existe pas,
// SUPER_ADMIN_PASSWORD, 10 caractères minimum, et SUPER_ADMIN_NOM).
// Ce compte devient alors le seul super administrateur.
export async function assurerSuperAdmin(db, { hacherMotDePasse, maintenant }) {
  const email = String(process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  if (!email) return;
  let u = await db.get('SELECT id, role, super_admin FROM utilisateur WHERE LOWER(email) = ?', [email]);
  if (!u) {
    const mdp = String(process.env.SUPER_ADMIN_PASSWORD || '');
    if (mdp.length < 10) {
      console.warn('[caip] SUPER_ADMIN_EMAIL : aucun compte avec cette adresse. Créez-le, ou indiquez SUPER_ADMIN_PASSWORD (10 caractères minimum).');
      return;
    }
    const now = maintenant();
    const { insertId } = await db.run(
      'INSERT INTO utilisateur (nom_complet, email, mot_de_passe_hash, role, cgu_acceptees_le, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [String(process.env.SUPER_ADMIN_NOM || 'Administrateur').slice(0, 120), email, await hacherMotDePasse(mdp), 'administrateur', now, now, now],
    );
    u = { id: insertId, role: 'administrateur', super_admin: 0 };
  }
  await db.run("UPDATE utilisateur SET role = 'administrateur', actif = 1, super_admin = 1 WHERE id = ?", [u.id]);
  await db.run('UPDATE utilisateur SET super_admin = 0 WHERE id <> ? AND super_admin = 1', [u.id]);
  if (Number(u.super_admin) !== 1) console.log('[caip] Super administrateur rattaché à l’adresse définie dans SUPER_ADMIN_EMAIL.');
}
