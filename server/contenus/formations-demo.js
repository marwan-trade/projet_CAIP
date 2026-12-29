// Version 5 : tables des formations, rôle « centre » et données de démonstration.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maintenant } from '../db.js';
import { hacherMotDePasse } from '../securite.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SQL = path.join(ICI, '..', '..', 'database', 'mysql', '005_formations.sql');
const JOUR = 86400000;
const date = (jours) => new Date(Date.now() + jours * JOUR).toISOString().slice(0, 10);

// Les bases MySQL créées avant la version 5 n'acceptent pas encore le rôle « centre ».
async function autoriserRoleCentre(db) {
  if (db.client !== 'mysql') return;
  try {
    await remplacerCheckRole(db);
  } catch (e) {
    // Certaines bases compatibles MySQL (TiDB) ignorent les contraintes CHECK :
    // il n'y a alors rien à modifier.
    console.warn('[caip] Contrainte de rôle laissée telle quelle :', e.message);
  }
}

async function remplacerCheckRole(db) {
  const checks = await db.all(
    `SELECT cc.CONSTRAINT_NAME AS nom, cc.CHECK_CLAUSE AS clause
     FROM information_schema.CHECK_CONSTRAINTS cc
     JOIN information_schema.TABLE_CONSTRAINTS tc
       ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
     WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'utilisateur' AND tc.CONSTRAINT_TYPE = 'CHECK'`,
  );
  const role = checks.find((c) => String(c.clause).includes('candidat'));
  if (role && String(role.clause).includes('centre')) return;
  if (role) await db.run(`ALTER TABLE utilisateur DROP CHECK \`${role.nom}\``);
  await db.run("ALTER TABLE utilisateur ADD CONSTRAINT utilisateur_role CHECK (role IN ('candidat', 'conseiller', 'administrateur', 'centre'))");
}

export async function migrationFormations(db) {
  await autoriserRoleCentre(db);
  await db.exec(readFileSync(SQL, 'utf8'));
  if (db.client === 'mysql') {
    try {
      await db.run('ALTER TABLE utilisateur ADD CONSTRAINT utilisateur_centre FOREIGN KEY (centre_id) REFERENCES centre_partenaire (id) ON DELETE SET NULL');
    } catch (e) {
      console.warn('[caip] Clé étrangère utilisateur_centre non ajoutée :', e.message);
    }
  }

  // Les modules CAIP avec quiz sont retirés de la plateforme.
  await db.run('DELETE FROM progression_module');

  // ---------- Démonstration : le CFAT et ses formations ----------
  const cfat = await db.get("SELECT id FROM centre_partenaire WHERE nom LIKE '%CFAT%'");
  if (!cfat) return;
  const now = maintenant();
  if (!(await db.get('SELECT id FROM utilisateur WHERE email = ?', ['cfat@exemple.com']))) {
    await db.run(
      'INSERT INTO utilisateur (nom_complet, email, mot_de_passe_hash, role, centre_id, cgu_acceptees_le, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ['CFAT', 'cfat@exemple.com', await hacherMotDePasse(process.env.DEMO_PASSWORD || 'Caip2026!'), 'centre', cfat.id, now, now, now],
    );
  }

  const formation = async (f) =>
    (await db.run(
      `INSERT INTO formation (centre_id, titre, secteur, description, competences, prerequis, au_centre, en_ligne, statut, publiee_le, cree_le, modifie_le)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cfat.id, f.titre, f.secteur, f.description, JSON.stringify(f.competences), f.prerequis, f.auCentre ? 1 : 0, f.enLigne ? 1 : 0, f.statut, f.statut === 'publiee' ? now : null, now, now],
    )).insertId;
  const session = async (fid, debut, fin, horaires, places) =>
    (await db.run('INSERT INTO session_formation (formation_id, debut, fin, horaires, lieu, places, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)', [fid, date(debut), date(fin), horaires, 'CFAT, Djibouti-ville', places, now])).insertId;

  const excel = await formation({
    titre: 'Excel pour la gestion et la comptabilité',
    secteur: 'Finance · Administration',
    description: '[Description à compléter par le centre : objectifs, public visé, déroulé des séances.]',
    competences: ['Construire un tableau de suivi', 'Utiliser les formules de base', 'Présenter des chiffres dans un graphique'],
    prerequis: 'Savoir utiliser un ordinateur',
    auCentre: true,
    enLigne: true,
    statut: 'publiee',
  });
  const sExcel = await session(excel, 23, 27, '9 h – 12 h', 15);
  const lecons = [
    ['Découvrir l’interface d’Excel', 6],
    ['Saisir et mettre en forme des données', 9],
    ['Formules de base : SOMME, MOYENNE, SI', 12],
    ['Construire un tableau de suivi des factures', 14],
    ['Graphiques pour un rapport mensuel', 10],
  ];
  const lids = [];
  for (const [i, [titre, duree]] of lecons.entries()) {
    lids.push((await db.run('INSERT INTO lecon (formation_id, ordre, titre, resume, duree_min) VALUES (?, ?, ?, ?, ?)', [excel, i + 1, titre, '[Résumé de la leçon à compléter par le centre.]', duree])).insertId);
  }

  const maintenance = await formation({
    titre: 'Maintenance informatique et réseaux',
    secteur: 'Informatique',
    description: '[Description à compléter par le centre.]',
    competences: ['Installer et configurer un poste', 'Diagnostiquer une panne réseau', 'Assister les utilisateurs'],
    prerequis: 'Notions d’informatique',
    auCentre: true,
    enLigne: false,
    statut: 'publiee',
  });
  const sMaint = await session(maintenance, 9, 20, '8 h – 13 h', 12);

  const bureautique = await formation({
    titre: 'Bureautique pour débutants',
    secteur: 'Administration',
    description: '[Description à compléter par le centre.]',
    competences: ['Rédiger un courrier', 'Classer ses fichiers', 'Envoyer un e-mail professionnel'],
    prerequis: null,
    auCentre: true,
    enLigne: false,
    statut: 'en_attente',
  });
  await session(bureautique, 51, 55, '9 h – 12 h', 15);

  // Inscriptions et suivi en ligne des candidats de démonstration.
  const id = async (email) => (await db.get('SELECT id FROM utilisateur WHERE email = ?', [email]))?.id;
  const inscrire = async (sid, email, statut, message) => {
    const uid = await id(email);
    if (uid) await db.run('INSERT INTO inscription (session_id, candidat_id, statut, message, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?)', [sid, uid, statut, message, now, now]);
  };
  await inscrire(sExcel, 'amina@exemple.com', 'demandee', 'Je vise un poste d’assistante comptable.');
  await inscrire(sExcel, 'hassan@exemple.com', 'demandee', 'Je me reconvertis dans la logistique.');
  await inscrire(sMaint, 'abdi@exemple.com', 'confirmee', 'Technicien support, je veux me perfectionner.');
  await inscrire(sMaint, 'ibrahim@exemple.com', 'confirmee', null);
  const amina = await id('amina@exemple.com');
  if (amina) {
    await db.run('INSERT INTO suivi_en_ligne (candidat_id, formation_id, commence_le) VALUES (?, ?, ?)', [amina, excel, now]);
    for (const l of lids.slice(0, 2)) await db.run('INSERT INTO lecon_vue (candidat_id, lecon_id, vue_le) VALUES (?, ?, ?)', [amina, l, now]);
  }
}
