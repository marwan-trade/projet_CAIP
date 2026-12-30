// Rendu HTML d'une page composée (aperçu dans le navigateur, vignettes).
// Les textes saisis sont toujours échappés.
import { composerPage } from './mise-en-page.js';

export const POLICES = {
  sans: 'Helvetica, Arial, sans-serif',
  serif: '"Times New Roman", Times, serif',
};
const INTERLIGNE = 1.3;

const echap = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function texte(s, o) {
  const e = echap(s);
  return o.surligner ? e.replace(/\[[^\]]{1,80}\]/g, (m) => `<mark style="background:#FFE7A3;color:inherit;border-radius:2pt;padding:0 1pt">${m}</mark>`) : e;
}

function police(el, page) {
  if (el.police === 'serif' || page.police === 'serif') return POLICES.serif;
  if (el.police === 'titre' && page.police === 'serif-titres') return POLICES.serif;
  return POLICES.sans;
}
const ALIGN = { gauche: 'left', centre: 'center', droite: 'right', justifie: 'justify' };

function bloc(el, page, o) {
  const f = `font-family:${police(el, page)};`;
  switch (el.t) {
    case 'texte': {
      if (!String(el.texte).trim()) return '';
      return `<p style="margin:${el.avant || 0}pt 0 ${el.apres || 0}pt;${f}font-size:${el.taille}pt;line-height:${el.interligne || INTERLIGNE};color:${el.couleur};font-weight:${el.gras ? 700 : 400};font-style:${el.italique ? 'italic' : 'normal'};text-align:${ALIGN[el.align] || 'left'};white-space:pre-line;overflow-wrap:anywhere">${texte(el.texte, o)}</p>`;
    }
    case 'titre': {
      const base = `${f}font-size:${el.taille}pt;font-weight:700;letter-spacing:.08em;color:${el.couleur || '#1B2033'}`;
      const m = `margin:${el.avant || 0}pt 0 5pt`;
      if (el.style === 'ligne') return `<div style="${m};display:flex;align-items:center;gap:7pt"><span style="${base}">${texte(el.texte, o)}</span><span style="flex:1;height:0.8pt;background:${el.couleurLigne}"></span></div>`;
      if (el.style === 'souligne') return `<div style="${m};${base};border-bottom:1.4pt solid ${el.couleurLigne};padding-bottom:3pt;min-height:${el.texte ? 0 : 1}pt">${texte(el.texte, o)}</div>`;
      if (el.style === 'centre') return `<div style="${m};${base};text-align:center;border-top:0.8pt solid ${el.couleurLigne};border-bottom:0.8pt solid ${el.couleurLigne};padding:3pt 0">${texte(el.texte, o)}</div>`;
      if (el.style === 'barre') return `<div style="${m};display:flex;align-items:center;gap:6pt"><span style="width:14pt;height:3pt;border-radius:2pt;background:${el.couleurLigne}"></span><span style="${base}">${texte(el.texte, o)}</span></div>`;
      return `<div style="${m};${base}">${texte(el.texte, o)}</div>`;
    }
    case 'deux':
      return `<div style="margin:${el.avant || 0}pt 0 2pt;display:flex;justify-content:space-between;align-items:baseline;gap:8pt;${f}"><span style="font-size:${el.taille}pt;font-weight:700;color:#1B2033;line-height:${INTERLIGNE}">${texte(el.gauche, o)}</span><span style="font-size:${el.taille - 1.4}pt;color:${el.couleurD};white-space:nowrap">${texte(el.droite, o)}</span></div>`;
    case 'puces':
      return el.items.map((it) => `<div style="display:flex;gap:5pt;margin:0 0 2.5pt;${f}font-size:${el.taille}pt;line-height:${INTERLIGNE};color:${el.couleur}"><span style="color:${el.couleurPuce};flex:0 0 auto">${el.symbole}</span><span style="overflow-wrap:anywhere">${texte(it, o)}</span></div>`).join('');
    case 'frise':
      return `<div style="border-left:2pt solid ${el.couleurLigne};margin:2pt 0 0 5pt;padding-left:13pt">${el.items.map((it) => `<div style="position:relative;margin:0 0 9pt">
<span style="position:absolute;left:-20pt;top:2pt;width:8pt;height:8pt;border-radius:${el.carre ? '2pt' : '50%'};background:${el.carre ? el.couleur : '#FFFFFF'};border:2pt solid ${el.couleur}"></span>
<div style="${f}font-size:${el.taille + 0.6}pt;font-weight:700;line-height:${INTERLIGNE}">${texte(it.titre, o)}</div>
${it.sous ? `<div style="${f}font-size:${el.taille - 0.8}pt;color:${el.couleur};margin:1pt 0 2pt">${texte(it.sous, o)}</div>` : ''}
${(it.puces || []).filter((p) => String(p).trim()).map((p) => `<div style="display:flex;gap:5pt;margin:0 0 2pt;${f}font-size:${el.taille}pt;line-height:${INTERLIGNE}"><span style="color:${el.couleur}">•</span><span>${texte(p, o)}</span></div>`).join('')}</div>`).join('')}</div>`;
    case 'encadre':
      return `<div style="background:${el.fond};${el.bord ? `border:0.8pt solid ${el.bord};` : ''}border-radius:6pt;padding:${el.padding}pt;margin:0 0 ${el.apres || 0}pt">${el.elements.map((x) => bloc(x, page, o)).join('')}</div>`;
    case 'pastille':
      return `<div style="width:${el.taille}pt;height:${el.taille}pt;${el.align === 'centre' ? 'margin:0 auto 4pt;' : ''}border-radius:${el.forme === 'rond' ? '50%' : '12pt'};background:${el.fond};${el.bord ? `border:2.5pt solid ${el.bord};box-sizing:border-box;` : ''}display:flex;align-items:center;justify-content:center;color:${el.couleur};${f}font-weight:700;font-size:${(el.taille * 0.34).toFixed(1)}pt">${texte(el.texte, o)}</div>`;
    case 'niveaux':
      return el.items.map((it) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:6pt;margin:0 0 3pt;${f}font-size:${el.taille}pt"><span>${texte(it.label, o)}</span><span style="display:flex;gap:2.5pt">${[0, 1, 2, 3, 4].map((i) => `<span style="width:6pt;height:6pt;border-radius:50%;background:${i < it.n ? el.couleur : el.couleurVide}"></span>`).join('')}</span></div>`).join('');
    case 'espace':
      return `<div style="height:${el.h}pt"></div>`;
    default:
      return '';
  }
}

const pad = (p) => (Array.isArray(p) ? p.map((x) => `${x}pt`).join(' ') : `${p || 0}pt`);

function colonnes(cols, page, o, gouttiere = 0, separateur = null) {
  return `<div style="display:flex;align-items:stretch;gap:${gouttiere}pt;flex:1">${cols.map((c, i) => `<div style="flex:${c.part} 1 0;min-width:0;${c.fond ? `background:${c.fond};` : ''}padding:${pad(c.padding)};${separateur && i === 0 ? `border-right:0.8pt dashed ${separateur};padding-right:${gouttiere / 2}pt;margin-right:-${gouttiere / 2}pt;` : ''}box-sizing:border-box">${c.elements.map((x) => bloc(x, page, o)).join('')}</div>`).join('')}</div>`;
}

// Page complète en HTML. o.surligner : met les [crochets] en évidence.
export function pageHtml(page, o = {}) {
  const b = page.bandeau;
  return `<div class="cv-page" style="position:relative;width:${page.largeur}pt;min-height:${page.hauteur}pt;box-sizing:border-box;background:#FFFFFF;color:#1B2033;display:flex;flex-direction:column;font-family:${POLICES.sans};text-align:left">
${page.bordGauche ? `<div style="position:absolute;left:0;top:0;bottom:0;width:${page.bordGauche.largeur}pt;background:${page.bordGauche.couleur}"></div>` : ''}
${b ? `<div style="background:${b.fond};padding:${pad(b.padding)};${b.bordBas ? `border-bottom:${b.bordBas.epaisseur}pt solid ${b.bordBas.couleur};` : ''}">${colonnes(b.colonnes, page, o, 14)}</div>${b.filet ? `<div style="display:flex;height:5pt">${b.filet.map(([c, p]) => `<span style="flex:${p};background:${c}"></span>`).join('')}</div>` : ''}` : ''}
<div style="flex:1;display:flex;flex-direction:column;padding:${pad(page.corps.padding)}">
${page.intro ? `<div style="margin:0 0 8pt">${bloc(page.intro, page, o)}</div>` : ''}
${page.enTeteLettre ? `<div style="margin:0 0 18pt">${colonnes(page.enTeteLettre, page, o, 20)}</div>` : ''}
${colonnes(page.corps.colonnes, page, o, page.corps.gouttiere || 0, page.corps.separateur)}
</div>
${page.pied ? `<div style="background:${page.pied.fond};color:${page.pied.couleur};font-size:8.5pt;padding:6pt 32pt;display:flex;justify-content:space-between"><span>${texte(page.pied.texte, o)}</span><span>Page 1</span></div>` : ''}
</div>`;
}

export const documentHtml = (donnees, design, palette, o) => pageHtml(composerPage(donnees, design, palette), o);
