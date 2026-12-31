// Serveur CAIP : API JSON sous /api et interface React (dossier dist/).
// Démarrage : `npm start` (après `npm run build`). Variables : voir .env.example.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { pageHtml, robotsTxt, sitemapXml } from './seo.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirBase, maintenant } from './db.js';
import { assurerSuperAdmin } from './comptes.js';
import { hacherMotDePasse } from './securite.js';
import { creerRouteur, ErreurHttp, json, lireCorps } from './http.js';
import { cookie, empreinte, lireCookies } from './securite.js';
import { adresseIp } from './limites.js';
import routesAuth from './routes/auth.js';
import routesCandidat from './routes/candidat.js';
import routesEquipe from './routes/equipe.js';
import routesFormation from './routes/formation.js';
import routesCv from './routes/cv.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ICI, '..', 'dist');
const PORT = Number(process.env.PORT || 3000);
const PROD = process.env.NODE_ENV === 'production';
export const COOKIE = 'caip_session';
export const DUREE_SESSION = 7 * 24 * 3600; // 7 jours

const db = await ouvrirBase();
await assurerSuperAdmin(db, { hacherMotDePasse, maintenant });
const routeur = creerRouteur();

const ctx = {
  db,
  secure: PROD,
  async journal(utilisateurId, action, detail = null) {
    await db.run('INSERT INTO journal_audit (utilisateur_id, action, detail, cree_le) VALUES (?, ?, ?, ?)', [utilisateurId, action, detail ? String(detail).slice(0, 500) : null, maintenant()]);
  },
  cookieSession: (valeur, maxAge) => cookie(COOKIE, valeur, { maxAge, secure: PROD }),
};

routesAuth(routeur, ctx);
routesCandidat(routeur, ctx);
routesEquipe(routeur, ctx);
routesFormation(routeur, ctx);
routesCv(routeur, ctx);

// Utilisateur connecté, d'après le cookie de session.
async function utilisateurCourant(req) {
  const valeur = lireCookies(req)[COOKIE];
  if (!valeur) return null;
  const u = await db.get(
    `SELECT u.* FROM session_utilisateur s JOIN utilisateur u ON u.id = s.utilisateur_id
     WHERE s.jeton_hash = ? AND s.expire_le > ? AND u.actif = 1`,
    [empreinte(valeur), maintenant()],
  );
  return u;
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function servirFichier(req, res, chemin) {
  // Fichiers référencement générés
  if (chemin === '/robots.txt' || chemin === '/sitemap.xml') {
    const xml = chemin === '/sitemap.xml';
    res.writeHead(200, { 'Content-Type': xml ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(req.method === 'HEAD' ? undefined : xml ? sitemapXml() : robotsTxt());
  }
  let fichier = path.normalize(path.join(DIST, chemin));
  const estFichier = chemin !== '/index.html' && fichier.startsWith(DIST + path.sep) && existsSync(fichier) && !statSync(fichier).isDirectory();
  if (!estFichier && chemin.startsWith('/assets/')) {
    // Fichier d'une ancienne version : vraie erreur 404 (l'interface se recharge d'elle-même).
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('Fichier introuvable.');
  }
  if (!estFichier) {
    // Page de l'interface : titre, description et contenu lisibles par Google
    const page = pageHtml(DIST, chemin === '/index.html' ? '/' : chemin);
    if (!page) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end("L'interface n'est pas encore construite : lancez « npm run build ».");
    }
    res.writeHead(page.statut, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : page.html);
  }
  const ext = path.extname(fichier);
  // /assets/ : noms versionnés, gardés un an. Images (logo, partenaires) : une semaine.
  const cache = chemin.startsWith('/assets/') ? 'public, max-age=31536000, immutable'
    : ['.png', '.jpg', '.webp', '.svg', '.ico', '.woff2'].includes(ext) ? 'public, max-age=604800' : 'no-cache';
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': cache });
  if (req.method === 'HEAD') return res.end();
  createReadStream(fichier).pipe(res);
}

// Politique de contenu : le navigateur n'exécute que les scripts du site et
// ne charge les polices que chez Google Fonts.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' https: blob:",
  "connect-src 'self'",
  "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const serveur = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  if (PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  let url;
  let chemin;
  try {
    url = new URL(req.url, 'http://local');
    chemin = decodeURIComponent(url.pathname);
  } catch {
    // Adresse mal formée : on répond proprement au lieu de faire tomber le serveur.
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Adresse invalide.');
  }

  if (!url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erreur: 'Méthode non autorisée.' });
    try {
      return servirFichier(req, res, chemin);
    } catch (e) {
      console.error('[caip]', e);
      if (!res.headersSent) res.writeHead(500);
      return res.end();
    }
  }

  try {
    const trouve = routeur.trouver(req.method, url.pathname);
    if (!trouve) return json(res, 404, { erreur: 'Adresse inconnue.' });
    if (trouve === 'methode') return json(res, 405, { erreur: 'Méthode non autorisée.' });

    // Protection CSRF : les écritures doivent être du JSON envoyé par notre interface.
    if (req.method !== 'GET' && !String(req.headers['content-type'] || '').includes('application/json')) {
      return json(res, 415, { erreur: 'Format de requête non accepté.' });
    }

    const r = {
      req,
      res,
      params: trouve.params,
      query: Object.fromEntries(url.searchParams),
      corps: req.method === 'GET' ? {} : await lireCorps(req),
      utilisateur: await utilisateurCourant(req),
      ip: adresseIp(req),
    };
    for (const h of trouve.handlers) {
      const resultat = await h(r);
      if (res.writableEnded) return;
      if (resultat !== undefined) return json(res, 200, resultat);
    }
    if (!res.writableEnded) json(res, 204, {});
  } catch (e) {
    if (e instanceof ErreurHttp) return json(res, e.status, { erreur: e.message, champs: e.champs });
    console.error('[caip]', e);
    json(res, 500, { erreur: 'Une erreur est survenue. Réessayez dans un instant.' });
  }
});

// Dernier filet : une erreur oubliée est écrite dans les journaux sans arrêter le site.
process.on('unhandledRejection', (e) => console.error('[caip] erreur non gérée', e));

serveur.listen(PORT, () => console.log(`[caip] Serveur prêt sur le port ${PORT} (base : ${db.client}).`));

const arreter = () => serveur.close(() => Promise.resolve(db.close()).finally(() => process.exit(0)));
process.on('SIGTERM', arreter);
process.on('SIGINT', arreter);
