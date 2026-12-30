// Accès à la base de données.
// En production : MySQL via le pilote mysql2 (variable MYSQL_URL ou DATABASE_URL).
// En test local : DB_CLIENT=sqlite utilise la base SQLite intégrée à Node 22,
// avec les mêmes requêtes. Le reste du serveur ne voit que l'interface ci-dessous :
//   all(sql, params) → lignes   get(sql, params) → 1re ligne ou null
//   run(sql, params) → { insertId, changes }   tx(async (db) => …) → transaction

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = path.join(ICI, '..', 'database', 'mysql', 'schema.sql');

// Date UTC au format DATETIME (« 2026-11-19 08:30:00 »).
export const maintenant = (decalageMs = 0) => new Date(Date.now() + decalageMs).toISOString().slice(0, 19).replace('T', ' ');

function instructions(script) {
  return script
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Traduction minimale du schéma MySQL pour SQLite (tests locaux uniquement).
function versSqlite(sql) {
  return sql
    .replace(/INT\s+AUTO_INCREMENT PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\)\s*ENGINE=InnoDB[^;]*$/g, ')');
}

async function mysqlDb() {
  const mysql = await import('mysql2/promise');
  const url = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const options = {
    waitForConnections: true,
    connectionLimit: 8,
    dateStrings: true,
    timezone: 'Z',
    charset: 'utf8mb4',
    supportBigNumbers: true,
  };
  // Paramètres de connexion, depuis MYSQL_URL ou les variables MYSQL*.
  let cible;
  if (url) {
    const u = new URL(url);
    cible = {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: decodeURIComponent(u.pathname.replace(/^\//, '')),
    };
  } else {
    cible = {
      host: process.env.MYSQLHOST || '127.0.0.1',
      port: Number(process.env.MYSQLPORT || 3306),
      user: process.env.MYSQLUSER || 'root',
      password: process.env.MYSQLPASSWORD || '',
      database: process.env.MYSQLDATABASE || 'caip',
    };
  }
  // Connexion chiffrée (TLS), exigée par les bases hébergées comme TiDB Cloud.
  // Activée avec DB_SSL=true, ou automatiquement pour une adresse TiDB Cloud.
  if (process.env.DB_SSL === 'true' || /tidbcloud\.com$/i.test(cible.host)) {
    options.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  }
  // Les bases système (sys, mysql…) sont en lecture seule : la plateforme crée
  // alors sa propre base, « caip » par défaut (ou DB_NAME).
  const SYSTEME = ['', 'sys', 'mysql', 'information_schema', 'performance_schema', 'metrics_schema'];
  if (process.env.DB_NAME || SYSTEME.includes(cible.database.toLowerCase())) {
    cible.database = process.env.DB_NAME || 'caip';
    const { database, ...sansBase } = cible;
    const { waitForConnections, connectionLimit, ...optionsConnexion } = options;
    const c = await mysql.createConnection({ ...sansBase, ...optionsConnexion });
    await c.query(`CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await c.end();
    console.log(`[caip] Base de données utilisée : ${database}`);
  }
  const pool = mysql.createPool({ ...cible, ...options });

  const sur = (conn) => ({
    async all(sql, params = []) {
      const [rows] = await conn.query(sql, params);
      return rows;
    },
    async get(sql, params = []) {
      const [rows] = await conn.query(sql, params);
      return rows[0] ?? null;
    },
    async run(sql, params = []) {
      const [r] = await conn.query(sql, params);
      return { insertId: r.insertId, changes: r.affectedRows };
    },
  });

  const db = sur(pool);
  db.client = 'mysql';
  db.exec = async (script) => {
    for (const s of instructions(script)) await pool.query(s);
  };
  db.tx = async (fn) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const res = await fn(sur(conn));
      await conn.commit();
      return res;
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  };
  db.close = () => pool.end();
  return db;
}

async function sqliteDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const fichier = process.env.SQLITE_FILE || ':memory:';
  const base = new DatabaseSync(fichier);
  base.exec('PRAGMA foreign_keys = ON');
  const norm = (p) => p.map((v) => (typeof v === 'boolean' ? Number(v) : v === undefined ? null : v));
  const clean = (row) => (row ? Object.fromEntries(Object.entries(row)) : null);
  const db = {
    client: 'sqlite',
    async all(sql, params = []) {
      return base.prepare(sql).all(...norm(params)).map(clean);
    },
    async get(sql, params = []) {
      return clean(base.prepare(sql).get(...norm(params)));
    },
    async run(sql, params = []) {
      const r = base.prepare(sql).run(...norm(params));
      return { insertId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async exec(script) {
      for (const s of instructions(script)) base.exec(versSqlite(s));
    },
    async tx(fn) {
      base.exec('BEGIN');
      try {
        const res = await fn(db);
        base.exec('COMMIT');
        return res;
      } catch (e) {
        base.exec('ROLLBACK');
        throw e;
      }
    },
    close() {
      base.close();
    },
  };
  return db;
}

// Version 2 (annulée) avait ajouté 50 CV et 50 lettres par métier.
// Version 3 les retire de la base : lettres « Lettre … · … » et CV listés ci-dessous.
const CV_RETIRES = ["CV Assistant(e) administratif(ve)", "CV Secrétaire de direction", "CV Agent d’accueil", "CV Assistant(e) ressources humaines", "CV Archiviste-documentaliste", "CV Agent administratif de la fonction publique", "CV Assistant(e) comptable", "CV Comptable", "CV Caissier(ère) de banque", "CV Chargé(e) de clientèle bancaire", "CV Contrôleur(se) de gestion junior", "CV Agent de recouvrement", "CV Vendeur(se) en magasin", "CV Commercial(e) terrain", "CV Responsable de boutique", "CV Caissier(ère)", "CV Conseiller(ère) client", "CV Chargé(e) de marketing digital", "CV Agent logistique", "CV Magasinier(ère)", "CV Déclarant(e) en douane", "CV Agent de transit", "CV Conducteur(trice) d’engins portuaires", "CV Chauffeur poids lourd", "CV Agent d’exploitation portuaire", "CV Électricien(ne) du bâtiment", "CV Technicien(ne) de maintenance industrielle", "CV Maçon(ne)", "CV Plombier(ère)", "CV Technicien(ne) froid et climatisation", "CV Soudeur(se)", "CV Conducteur(trice) de travaux junior", "CV Technicien(ne) support informatique", "CV Développeur(se) web", "CV Administrateur(trice) réseaux", "CV Technicien(ne) télécoms", "CV Analyste de données junior", "CV Infirmier(ère)", "CV Aide-soignant(e)", "CV Sage-femme", "CV Préparateur(trice) en pharmacie", "CV Agent de santé communautaire", "CV Réceptionniste d’hôtel", "CV Serveur(se)", "CV Cuisinier(ère)", "CV Guide touristique", "CV Valet ou femme de chambre", "CV Enseignant(e) du primaire", "CV Formateur(trice) pour adultes", "CV Animateur(trice) jeunesse"];

const MIGRATIONS = [
  [3, async (db) => {
    await db.run("DELETE FROM modele WHERE nom LIKE 'Lettre % · %'");
    for (const nom of CV_RETIRES) await db.run('DELETE FROM modele WHERE nom = ?', [nom]);
  }],
  // Version 4 : premier centre partenaire réel, affiché en tête de liste.
  [4, async (db) => {
    const nom = 'Centre Formation Arrey Technologie (CFAT)';
    if (await db.get('SELECT id FROM centre_partenaire WHERE nom = ?', [nom])) return;
    await db.run('INSERT INTO centre_partenaire (nom, logo_url, ordre, visible, cree_le) VALUES (?, ?, 0, 1, ?)', [nom, '/partenaires/cfat.png', maintenant()]);
  }],
  // Version 5 : formations des centres (au centre ou en ligne), rôle « centre ».
  [5, async (db) => {
    const { migrationFormations } = await import('./contenus/formations-demo.js');
    await migrationFormations(db);
  }],
  // Version 6 : analyse hybride (une note par document, propositions de réécriture) et CV d'exemple.
  [6, async (db) => {
    const { migrationAnalyseHybride } = await import('./contenus/analyses-demo.js');
    await migrationAnalyseHybride(db);
  }],
  // Version 7 : super administrateur (seul à pouvoir supprimer ou modifier les administrateurs).
  [7, async (db) => {
    await db.exec('ALTER TABLE utilisateur ADD COLUMN super_admin TINYINT(1) NOT NULL DEFAULT 0;');
    const principal =
      (await db.get("SELECT id FROM utilisateur WHERE email = 'admin@caip.dj' AND role = 'administrateur'")) ||
      (await db.get("SELECT id FROM utilisateur WHERE role = 'administrateur' AND actif = 1 ORDER BY cree_le, id LIMIT 1"));
    if (principal) await db.run('UPDATE utilisateur SET super_admin = 1 WHERE id = ?', [principal.id]);
  }],
  // Version 8 : éditeur de CV et de lettres (documents, versions) et exemples pour Amina.
  [8, async (db) => {
    await db.exec(readFileSync(path.join(ICI, '..', 'database', 'mysql', '008_cv_editeur.sql'), 'utf8'));
    const { exemplesEditeur } = await import('./cv/documents.js');
    await exemplesEditeur(db);
  }],
  // Version 9 : nouveaux noms fictifs pour les comptes de démonstration,
  // et leurs fichiers d'exemple refaits avec ces noms.
  [9, async (db) => {
    const renommer = async (ancien, nouveau, nom) => {
      const u = await db.get('SELECT id FROM utilisateur WHERE email = ?', [ancien]);
      const pris = ancien !== nouveau && await db.get('SELECT id FROM utilisateur WHERE email = ?', [nouveau]);
      if (u && !pris) await db.run('UPDATE utilisateur SET email = ?, nom_complet = ? WHERE id = ?', [nouveau, nom, u.id]);
    };
    await renommer('amina@exemple.com', 'amina@exemple.com', 'Amina Djama');
    await renommer('hassan@exemple.com', 'omar@exemple.com', 'Omar Bouh');
    await renommer('abdi@exemple.com', 'ilyas@exemple.com', 'Ilyas Youssouf');
    const { exemplesAnalyses } = await import('./contenus/analyses-demo.js');
    await exemplesAnalyses(db);
    const amina = await db.get("SELECT id FROM utilisateur WHERE email = 'amina@exemple.com'");
    if (amina) {
      await db.run('DELETE FROM version_cv WHERE document_id IN (SELECT id FROM document_cv WHERE utilisateur_id = ?)', [amina.id]);
      await db.run('DELETE FROM document_cv WHERE utilisateur_id = ?', [amina.id]);
      const { exemplesEditeur } = await import('./cv/documents.js');
      await exemplesEditeur(db);
    }
  }],
];

export async function ouvrirBase() {
  const db = process.env.DB_CLIENT === 'sqlite' ? await sqliteDb() : await mysqlDb();
  // Première mise en route : crée les tables si la base est vide.
  let version = 0;
  try {
    const r = await db.get('SELECT MAX(version) AS v FROM schema_version');
    version = Number(r?.v || 0);
  } catch {
    version = 0;
  }
  if (version < 1) {
    await db.exec(readFileSync(SCHEMA, 'utf8'));
    const { remplir } = await import('./seed.js');
    await remplir(db);
    console.log('[caip] Base créée et données de démonstration ajoutées.');
    version = 1;
  }
  // Évolutions suivantes, appliquées une seule fois chacune.
  for (const [v, appliquer] of MIGRATIONS) {
    if (version >= v) continue;
    await appliquer(db);
    await db.run('INSERT INTO schema_version (version) VALUES (?)', [v]);
    console.log(`[caip] Migration ${v} appliquée.`);
  }
  return db;
}
