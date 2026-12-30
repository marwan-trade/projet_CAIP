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
    for (const [table, colonne] of [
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
