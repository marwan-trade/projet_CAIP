// Création d'une analyse (dépôt de fichiers ou document de l'éditeur).
import { maintenant } from './db.js';
import { analyser } from './analyse.js';

export const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };

// cv / lettre : { nom, buf, type: 'pdf' | 'docx', texte } ou null.
export async function creerAnalyse(db, u, { cv, lettre, poste, offre, partage }) {
  const resultat = analyser({ cv: cv?.texte || '', lettre: lettre?.texte || '', poste, offre });
  const id = await db.tx(async (t) => {
    const ajouter = async (d, type) =>
      (await t.run(
        'INSERT INTO document (utilisateur_id, type, nom_fichier, mime, taille, fichier, texte, partage, depose_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [u.id, type, d.nom, MIME[d.type], d.buf.length, d.buf, d.texte, partage ? 1 : 0, maintenant()],
      )).insertId;
    const cvId = cv ? await ajouter(cv, 'cv') : null;
    const lettreId = lettre ? await ajouter(lettre, 'lettre') : null;
    const { insertId } = await t.run(
      `INSERT INTO analyse (utilisateur_id, cv_id, lettre_id, poste_vise, score, score_cv, score_lettre, offre, detail, verdict, points_forts, a_corriger, cree_le)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.id, cvId, lettreId, poste, resultat.score, resultat.detail.cv?.score ?? null, resultat.detail.lettre?.score ?? null, offre || null,
        JSON.stringify(resultat.detail), resultat.verdict, JSON.stringify(resultat.pointsForts), JSON.stringify(resultat.aCorriger), maintenant()],
    );
    for (const x of resultat.recommandations) {
      await t.run('INSERT INTO recommandation (analyse_id, document, priorite, section, titre, detail) VALUES (?, ?, ?, ?, ?, ?)', [insertId, x.document, x.priorite, x.section, x.titre, x.detail]);
    }
    for (const c of resultat.candidates) {
      await t.run('INSERT INTO proposition (analyse_id, document, ordre, avant, raison) VALUES (?, ?, ?, ?, ?)', [insertId, c.document, c.ordre, c.avant, c.raison]);
    }
    await t.run('UPDATE utilisateur SET poste_vise = ?, consentement_analyse_le = COALESCE(consentement_analyse_le, ?), modifie_le = ? WHERE id = ?', [poste, maintenant(), maintenant(), u.id]);
    return insertId;
  });
  return { id, score: resultat.score };
}
