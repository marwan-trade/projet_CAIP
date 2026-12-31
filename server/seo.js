// Référencement : ce que Google lit avant que React ne s'affiche.
// - pages publiques : titre, description, liens de partage et contenu en HTML ;
// - robots.txt et sitemap.xml générés ;
// - pages privées non indexées, adresses inconnues en vrai 404.
// L'adresse du site vient de SITE_URL : changer de nom de domaine = changer cette variable.
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import {
  PAGES_PUBLIQUES, PREFIXES_PRIVES, NOM_SITE, DESCRIPTION_SITE, MOTS_CLES, pageParChemin,
} from '../src/data/pages-publiques.js';

const SITE = () => String(process.env.SITE_URL || 'https://caip.onrender.com').replace(/\/+$/, '');

const ech = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON placé dans une balise <script> : on empêche toute fermeture de balise.
const jsonLd = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// ---------- Contenu HTML d'une page publique ----------
function contenuHtml(p) {
  const lien = ([libelle, chemin]) => `<a href="${ech(chemin)}">${ech(libelle)}</a>`;
  const item = (x) => (Array.isArray(x) ? `<li><strong>${ech(x[0])}</strong> — ${ech(x[1])}</li>` : `<li>${ech(x)}</li>`);
  const sections = p.sections.map((s) => [
    '<section>',
    `<h2>${ech(s.titre)}</h2>`,
    s.texte ? `<p>${ech(s.texte)}</p>` : '',
    s.liste ? `<ul>${s.liste.map(item).join('')}</ul>` : '',
    s.liens ? `<ul>${s.liens.map((l) => `<li>${lien(l)}</li>`).join('')}</ul>` : '',
    '</section>',
  ].join('')).join('');
  const fil = p.fil ? `<nav aria-label="Fil d’Ariane">${p.fil.map(lien).join(' › ')}</nav>` : '';
  return `<div class="seo-statique"><header><a href="/">${NOM_SITE}</a></header><main>${fil}<h1>${ech(p.h1)}</h1><p>${ech(p.intro)}</p>${sections}`
    + (p.cta ? `<p><a href="${ech(p.cta.chemin)}">${ech(p.cta.libelle)}</a></p>` : '')
    + `</main><footer><a href="/modeles-cv">Modèles de CV</a> · <a href="/connexion">Connexion</a></footer></div>`;
}

// ---------- Données structurées (schema.org) ----------
function donneesStructurees(p) {
  const site = SITE();
  const blocs = [];
  if (p.chemin === '/') {
    blocs.push({
      '@context': 'https://schema.org', '@type': 'Organization', name: NOM_SITE, url: site, logo: `${site}/logo.png`,
      description: DESCRIPTION_SITE, areaServed: { '@type': 'Country', name: 'Djibouti' },
    });
    blocs.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: NOM_SITE, url: site, inLanguage: 'fr' });
  }
  if (p.article) {
    blocs.push({
      '@context': 'https://schema.org', '@type': 'HowTo', name: p.h1, description: p.description, inLanguage: 'fr',
      step: (p.sections[0]?.liste || []).map((x, i) => ({ '@type': 'HowToStep', position: i + 1, name: Array.isArray(x) ? x[0] : x, text: Array.isArray(x) ? x[1] : x })),
    });
  }
  if (p.fil) {
    blocs.push({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: p.fil.map(([nom, chemin], i) => ({ '@type': 'ListItem', position: i + 1, name: nom, item: site + chemin })),
    });
  }
  return blocs.map((b) => `<script type="application/ld+json">${jsonLd(b)}</script>`).join('\n    ');
}

// ---------- En-tête <head> ----------
function balisesTete({ titre, description, chemin, indexable }) {
  const url = SITE() + (chemin === '/' ? '/' : chemin);
  return [
    `<title>${ech(titre)}</title>`,
    `<meta name="description" content="${ech(description)}" />`,
    `<meta name="keywords" content="${ech(MOTS_CLES)}" />`,
    `<meta name="robots" content="${indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'}" />`,
    indexable ? `<link rel="canonical" href="${ech(url)}" />` : '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${NOM_SITE}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:title" content="${ech(titre)}" />`,
    `<meta property="og:description" content="${ech(description)}" />`,
    `<meta property="og:url" content="${ech(url)}" />`,
    `<meta property="og:image" content="${ech(SITE())}/logo.png" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${ech(titre)}" />`,
    `<meta name="twitter:description" content="${ech(description)}" />`,
  ].filter(Boolean).join('\n    ');
}

// ---------- Page HTML complète ----------
let modele = null;
let modeleDate = 0;
function lireModele(dist) {
  const f = path.join(dist, 'index.html');
  if (!existsSync(f)) return null;
  const t = statSync(f).mtimeMs;
  if (!modele || t !== modeleDate) { modele = readFileSync(f, 'utf8'); modeleDate = t; }
  return modele;
}

const estPrive = (chemin) => PREFIXES_PRIVES.some((p) => chemin === p || chemin.startsWith(p + '/'));

// Renvoie { statut, html } pour une adresse de l'interface, ou null si l'interface n'est pas construite.
export function pageHtml(dist, cheminBrut) {
  const base = lireModele(dist);
  if (!base) return null;
  const chemin = cheminBrut.length > 1 ? cheminBrut.replace(/\/+$/, '') : '/';
  const p = pageParChemin(chemin);
  let tete; let contenu = ''; let statut = 200;
  if (p) {
    tete = balisesTete({ titre: p.titre, description: p.description, chemin: p.chemin, indexable: true }) + '\n    ' + donneesStructurees(p);
    contenu = contenuHtml(p);
  } else if (estPrive(chemin)) {
    tete = balisesTete({ titre: `${NOM_SITE} — Espace personnel`, description: DESCRIPTION_SITE, chemin, indexable: false });
  } else {
    statut = 404;
    tete = balisesTete({ titre: `Page introuvable | ${NOM_SITE}`, description: DESCRIPTION_SITE, chemin, indexable: false });
    contenu = '<div class="seo-statique"><main><h1>Page introuvable</h1><p>La page demandée n’existe pas ou a été déplacée.</p><p><a href="/">Revenir à l’accueil</a></p></main></div>';
  }
  const html = base
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `    ${tete}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${contenu}</div>`);
  return { statut, html };
}

// ---------- robots.txt et sitemap.xml ----------
export function robotsTxt() {
  return [
    'User-agent: *',
    'Allow: /',
    ...PREFIXES_PRIVES.map((p) => `Disallow: ${p}`),
    'Disallow: /api/',
    '',
    `Sitemap: ${SITE()}/sitemap.xml`,
    '',
  ].join('\n');
}

export function sitemapXml() {
  const jour = new Date().toISOString().slice(0, 10);
  const prio = (c) => (c === '/' ? '1.0' : c.startsWith('/modeles-cv') ? '0.9' : c === '/connexion' ? '0.5' : '0.7');
  const urls = PAGES_PUBLIQUES.map((p) => `  <url><loc>${ech(SITE() + p.chemin)}</loc><lastmod>${jour}</lastmod><changefreq>weekly</changefreq><priority>${prio(p.chemin)}</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
