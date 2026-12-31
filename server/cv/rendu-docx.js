// Rendu Word (.docx) d'une page composée (src/cv/mise-en-page.js).
// Les zones deviennent des tableaux sans bordure (bandeau coloré, colonnes,
// encadrés) : le candidat peut tout modifier ensuite dans Word.
import { ecrireZip } from '../docx.js';
import { composerPage } from '../../src/cv/mise-en-page.js';

const TW = 20;                    // 1 pt = 20 twips
const LARGEUR = 11906;            // A4 en twips
const HAUTEUR = 16838;
const enc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const col = (h) => String(h || '#000000').replace('#', '').toUpperCase();
const tw = (pt) => Math.round((pt || 0) * TW);
const P = (p) => (Array.isArray(p) ? p : [p || 0, p || 0, p || 0, p || 0]);
const JC = { centre: 'center', droite: 'right', justifie: 'both', gauche: 'left' };

export function pageDocx(page) {
  const serif = (el) => el.police === 'serif' || page.police === 'serif' || (el.police === 'titre' && page.police === 'serif-titres');
  const police = (el) => (serif(el) ? 'Times New Roman' : 'Arial');

  const run = (t, o = {}) => {
    const rPr = [
      `<w:rFonts w:ascii="${o.font || 'Arial'}" w:hAnsi="${o.font || 'Arial'}" w:cs="${o.font || 'Arial'}"/>`,
      o.gras ? '<w:b/>' : '', o.ital ? '<w:i/>' : '',
      o.couleur ? `<w:color w:val="${col(o.couleur)}"/>` : '',
      o.taille ? `<w:sz w:val="${Math.round(o.taille * 2)}"/><w:szCs w:val="${Math.round(o.taille * 2)}"/>` : '',
      o.espace ? `<w:spacing w:val="${o.espace}"/>` : '',
      o.fondTexte ? `<w:shd w:val="clear" w:color="auto" w:fill="${col(o.fondTexte)}"/>` : '',
    ].join('');
    // Retours à la ligne saisis : <w:br/>.
    const morceaux = String(t ?? '').split('\n').map((m) => `<w:t xml:space="preserve">${enc(m)}</w:t>`).join('<w:br/>');
    return `<w:r><w:rPr>${rPr}</w:rPr>${morceaux}</w:r>`;
  };
  const tab = '<w:r><w:tab/></w:r>';
  const para = (contenu, o = {}) => {
    const pPr = [
      o.style || '',
      o.tabs ? `<w:tabs>${o.tabs}</w:tabs>` : '',
      o.bordure ? `<w:pBdr>${o.bordure}</w:pBdr>` : '',
      o.fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${col(o.fond)}"/>` : '',
      `<w:spacing w:before="${tw(o.avant)}" w:after="${tw(o.apres)}" w:line="${Math.round((o.interligne || 1.15) * 240)}" w:lineRule="auto"/>`,
      o.ind ? `<w:ind ${o.ind}/>` : '',
      `<w:jc w:val="${JC[o.align] || 'left'}"/>`,
    ].join('');
    return `<w:p><w:pPr>${pPr}</w:pPr>${contenu}</w:p>`;
  };
  const petitPara = () => '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr></w:r></w:p>';

  const sansBord = '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
  // Tableau d'une ligne : cellules { w (twips), fond, marges [h,d,b,g] pt, contenu xml }.
  function tableau(cellules, o = {}) {
    const total = cellules.reduce((s, c) => s + c.w, 0);
    const cells = cellules.map((c) => {
      const [h, d, b, g] = P(c.marges);
      const contenu = c.contenu && c.contenu.trim() ? c.contenu : '';
      // Une cellule Word doit finir par un paragraphe.
      const fin = !contenu || contenu.endsWith('</w:tbl>') ? petitPara() : '';
      return `<w:tc><w:tcPr><w:tcW w:w="${c.w}" w:type="dxa"/>${c.fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${col(c.fond)}"/>` : ''}${!c.bord && (c.bordG || c.bordD) ? `<w:tcBorders>${c.bordG ? `<w:left w:val="single" w:sz="${c.bordG.sz}" w:color="${col(c.bordG.couleur)}"/>` : ''}${c.bordD ? `<w:right w:val="single" w:sz="${c.bordD.sz}" w:color="${col(c.bordD.couleur)}"/>` : ''}</w:tcBorders>` : ''}${c.bord ? `<w:tcBorders><w:top w:val="single" w:sz="6" w:color="${col(c.bord)}"/><w:left w:val="single" w:sz="6" w:color="${col(c.bord)}"/><w:bottom w:val="single" w:sz="6" w:color="${col(c.bord)}"/><w:right w:val="single" w:sz="6" w:color="${col(c.bord)}"/></w:tcBorders>` : ''}<w:tcMar><w:top w:w="${tw(h)}" w:type="dxa"/><w:left w:w="${tw(g)}" w:type="dxa"/><w:bottom w:w="${tw(b)}" w:type="dxa"/><w:right w:w="${tw(d)}" w:type="dxa"/></w:tcMar>${o.vAlign ? `<w:vAlign w:val="${o.vAlign}"/>` : ''}</w:tcPr>${contenu}${fin}</w:tc>`;
    }).join('');
    const hauteur = o.hauteur ? `<w:trPr><w:trHeight w:val="${Math.round(o.hauteur)}" w:hRule="atLeast"/><w:cantSplit w:val="0"/></w:trPr>` : '';
    return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/>${o.centre ? '<w:jc w:val="center"/>' : ''}${sansBord}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cellules.map((c) => `<w:gridCol w:w="${c.w}"/>`).join('')}</w:tblGrid><w:tr>${hauteur}${cells}</w:tr></w:tbl>`;
  }

  // Un bloc de la mise en page → XML Word, dans une largeur w (twips).
  function bloc(el, w) {
    const font = police(el);
    switch (el.t) {
      case 'texte':
        if (!String(el.texte).trim()) return '';
        return para(run(el.texte, { font, gras: el.gras, ital: el.italique, couleur: el.couleur, taille: el.taille, espace: el.espacement ? tw(el.espacement) : 0 }), { avant: el.avant, apres: el.apres, align: el.align, interligne: el.interligne || 1.15 });
      case 'titre': {
        const r = run(el.texte, { font, gras: true, couleur: el.couleur || '#1B2033', taille: el.taille, espace: 16 });
        const ligne = (cote, ep) => `<w:${cote} w:val="single" w:sz="${ep}" w:space="3" w:color="${col(el.couleurLigne)}"/>`;
        const o = { avant: el.avant, apres: 5 };
        if (el.style === 'ligne') return para(r, { ...o, bordure: ligne('bottom', 4) });
        if (el.style === 'souligne') return para(r || run(' '), { ...o, bordure: ligne('bottom', 12) });
        if (el.style === 'centre') return para(r, { ...o, align: 'centre', bordure: ligne('top', 4) + ligne('bottom', 4) });
        if (el.style === 'bloc') return para(run(el.texte, { font, gras: true, couleur: '#FFFFFF', taille: el.taille, espace: 16 }), { ...o, fond: el.couleurLigne });
        if (el.style === 'double') return para(r, { ...o, bordure: ligne('top', 4) + ligne('bottom', 16) });
        if (el.style === 'pilule') return para(run(`  ${el.texte}  `, { font, gras: true, couleur: el.couleur, taille: el.taille, fondTexte: el.couleurLigne }), o);
        if (el.style === 'barre') return para(run('▬ ', { couleur: el.couleurLigne, taille: el.taille, gras: true }) + r, o);
        return para(r, o);
      }
      case 'deux':
        return para(run(el.gauche, { font, gras: true, taille: el.taille }) + (el.droite ? tab + run(el.droite, { font, couleur: el.couleurD, taille: el.taille - 1.4 }) : ''),
          { avant: el.avant, apres: 2, tabs: `<w:tab w:val="right" w:pos="${Math.max(400, w - 40)}"/>` });
      case 'puces':
        return el.items.map((it) => para(run(el.symbole === '■' ? '■' : el.symbole, { couleur: el.couleurPuce, taille: el.taille }) + tab + run(it, { font, taille: el.taille, couleur: el.couleur }),
          { apres: 2.5, ind: 'w:left="220" w:hanging="220"', tabs: '<w:tab w:val="left" w:pos="220"/>' })).join('');
      case 'frise': {
        const bord = `<w:left w:val="single" w:sz="16" w:space="10" w:color="${col(el.couleurLigne)}"/>`;
        const o = { bordure: bord, ind: 'w:left="300"' };
        return el.items.map((it) => [
          para(run(el.carre ? '■ ' : '● ', { couleur: el.couleur, taille: el.taille }) + run(it.titre, { font, gras: true, taille: el.taille + 0.6 }), { ...o, avant: 4, apres: 1 }),
          it.sous ? para(run(it.sous, { font, couleur: el.couleur, taille: el.taille - 0.8 }), { ...o, apres: 2 }) : '',
          ...(it.puces || []).filter((p) => String(p).trim()).map((p) => para(run('•', { couleur: el.couleur, taille: el.taille }) + tab + run(p, { font, taille: el.taille }), { ...o, apres: 2, ind: 'w:left="520" w:hanging="220"', tabs: '<w:tab w:val="left" w:pos="520"/>' })),
        ].join('')).join('') + para('', { apres: 4, interligne: 0.5 });
      }
      case 'encadre': {
        const pad = el.padding || 0;
        const interieur = w - tw(pad) * 2;
        return (el.avant ? para('', { apres: el.avant, interligne: 0.3 }) : '') + tableau([{ w, fond: el.fond, bord: el.bord, bordG: el.bordGauche ? { couleur: el.bordGauche, sz: 24 } : null, marges: [pad, pad, pad, pad], contenu: el.elements.map((e) => bloc(e, interieur)).join('') }]) + para('', { apres: el.apres || 0, interligne: 0.3 });
      }
      case 'pastille': {
        const t = tw(el.taille);
        const p = para(run(el.texte, { font, gras: true, couleur: el.couleur, taille: el.taille * 0.34 }), { align: 'centre', avant: el.taille * 0.22 });
        return tableau([{ w: t, fond: el.fond, marges: [0, 0, 0, 0], contenu: p }], { hauteur: t, centre: el.align === 'centre', vAlign: 'center' }) + para('', { apres: 4, interligne: 0.3 });
      }
      case 'niveaux':
        return el.items.map((it) => para(run(it.label, { font, taille: el.taille, couleur: el.couleurTexte }) + tab + [0, 1, 2, 3, 4].map((i) => run('●', { couleur: i < it.n ? el.couleur : el.couleurVide, taille: el.taille })).join(''),
          { apres: 3, tabs: `<w:tab w:val="right" w:pos="${Math.max(400, w - 40)}"/>` })).join('');
      case 'espace':
        return para('', { apres: el.h });
      case 'tags':
        return para(el.items.map((it) => run(` ${it} `, { font, taille: el.taille, couleur: el.couleur, fondTexte: el.fond })).join(run('  ', { taille: el.taille })), { apres: 4, interligne: 1.6 });
      case 'chiffres': {
        const n = Math.max(1, el.cols);
        const g = tw(el.gap ?? 5);
        const cw = Math.floor((w - g * (n - 1)) / n);
        const align = el.align === 'gauche' ? 'gauche' : 'centre';
        let xml = el.avant ? para('', { apres: el.avant, interligne: 0.3 }) : '';
        for (let r = 0; r < el.items.length; r += n) {
          const cells = [];
          el.items.slice(r, r + n).forEach((it, j) => {
            if (j) cells.push({ w: g, marges: [0, 0, 0, 0], contenu: '' });
            const fond = el.fonds ? el.fonds[(r + j) % el.fonds.length] : el.fond;
            cells.push({ w: cw, fond, bord: el.bord, marges: [6, 5, 6, 5], contenu:
              para(run(it.valeur, { font, gras: true, taille: el.taille, couleur: el.couleurValeur }), { align, apres: 1, interligne: 1 })
              + para(run(it.label, { font, taille: el.tailleLabel, couleur: el.couleurLabel }), { align, interligne: 1.1 }) });
          });
          xml += tableau(cells) + para('', { apres: el.gap ?? 5, interligne: 0.3 });
        }
        return xml;
      }
      case 'filet':
        return para('', { apres: el.avant || 0, interligne: 0.3 }) + tableau([{ w: tw(el.largeur), fond: el.couleur, marges: [0, 0, 0, 0], contenu: '' }], { hauteur: Math.max(20, tw(el.epaisseur)) }) + para('', { apres: el.apres || 0, interligne: 0.3 });
      case 'barres':
        return el.items.map((it) => {
          const plein = Math.max(1, Math.round((w * it.n) / 100));
          return para(run(it.label, { font, taille: el.taille, couleur: el.couleurTexte }), { apres: 1.5 })
            + tableau([{ w: plein, fond: el.couleur, marges: [0, 0, 0, 0], contenu: '' }, { w: Math.max(1, w - plein), fond: el.couleurVide, marges: [0, 0, 0, 0], contenu: '' }], { hauteur: 80 })
            + para('', { apres: 4, interligne: 0.3 });
        }).join('');
      default:
        return '';
    }
  }

  // Colonnes → tableau d'une ligne.
  function colonnes(cols, largeur, gouttiere = 0, o = {}) {
    const total = cols.reduce((s, c) => s + c.part, 0);
    const g = tw(gouttiere);
    const libre = largeur - g * (cols.length - 1);
    const cellules = [];
    cols.forEach((c, i) => {
      const w = Math.round((libre * c.part) / total);
      const [h, d, b, gg] = P(c.padding);
      cellules.push({ w, fond: c.fond, marges: [h, d, b, gg], contenu: c.elements.map((e) => bloc(e, w - tw(d) - tw(gg))).join('') });
      if (i < cols.length - 1 && g) cellules.push({ w: g, marges: [0, 0, 0, 0], contenu: '' });
    });
    return tableau(cellules, o);
  }

  const morceaux = [];
  let hautUtilise = 0;
  if (page.bandeau) {
    const b = page.bandeau;
    const [bt, bd, bb, bg] = P(b.padding);
    const total = b.colonnes.reduce((s, c) => s + c.part, 0);
    const libre = LARGEUR - tw(bg) - tw(bd) - tw(14) * (b.colonnes.length - 1);
    const cellules = [];
    b.colonnes.forEach((c, i) => {
      const w = Math.round((libre * c.part) / total);
      cellules.push({ w, fond: b.fond, marges: [i === 0 || true ? bt : 0, 0, bb, 0], contenu: c.elements.map((e) => bloc(e, w)).join('') });
      if (i < b.colonnes.length - 1) cellules.push({ w: tw(14), fond: b.fond, marges: [0, 0, 0, 0], contenu: '' });
    });
    cellules.unshift({ w: tw(bg), fond: b.fond, marges: [0, 0, 0, 0], contenu: '' });
    cellules.push({ w: tw(bd), fond: b.fond, marges: [0, 0, 0, 0], contenu: '' });
    morceaux.push(tableau(cellules, { vAlign: 'center' }));
    // Hauteur du bandeau, estimée, pour que la page tienne en une seule.
    const haut = (els) => els.reduce((t, e) => t + (e.t === 'pastille' ? e.taille + 4 : e.t === 'texte' ? (e.avant || 0) + (e.apres || 0) + e.taille * (e.interligne || 1.3) * Math.max(1, Math.ceil((String(e.texte).length * e.taille * 0.55) / 330)) : 14), 0);
    hautUtilise += tw(bt + bb + Math.max(...b.colonnes.map((c) => haut(c.elements)))) + 300;
    if (b.bordBas) morceaux.push(tableau([{ w: LARGEUR, fond: b.bordBas.couleur, marges: [0, 0, 0, 0], contenu: '' }], { hauteur: tw(b.bordBas.epaisseur) }));
    if (b.filet) morceaux.push(tableau(b.filet.map(([c, part]) => ({ w: Math.round(LARGEUR * part), fond: c, marges: [0, 0, 0, 0], contenu: '' })), { hauteur: 100 }));
  }

  const [ct, cd, cb, cg] = P(page.corps.padding);
  const largeurCorps = LARGEUR - tw(cg) - tw(cd);
  const enCellule = (xml, marges) => tableau([{ w: LARGEUR, marges, contenu: xml }]);
  let premier = true;
  if (page.intro) { morceaux.push(enCellule(bloc(page.intro, largeurCorps), [ct, cd, 0, cg])); premier = false; hautUtilise += 900; }
  if (page.enTeteLettre) {
    morceaux.push(tableau([{ w: tw(cg), marges: [0, 0, 0, 0], contenu: '' }, { w: largeurCorps, marges: [ct, 0, 12, 0], contenu: colonnes(page.enTeteLettre, largeurCorps, 20) }, { w: tw(cd), marges: [0, 0, 0, 0], contenu: '' }]));
    premier = false;
    hautUtilise += 2600;
  }

  // Corps : marges de page simulées par des colonnes vides ; une colonne colorée
  // descend jusqu'en bas de la page (hauteur de ligne minimale).
  const avecFond = page.corps.colonnes.some((c) => c.fond) || page.bordGauche;
  const cols = page.corps.colonnes.map((c) => ({ ...c }));
  if (cg) cols.unshift({ part: 0, largeurFixe: tw(cg), elements: [] });
  const total = page.corps.colonnes.reduce((s, c) => s + c.part, 0);
  const g = tw(page.corps.gouttiere || 0);
  const libre = largeurCorps - g * (page.corps.colonnes.length - 1);
  const cellules = [];
  if (page.bordGauche) cellules.push({ w: tw(page.bordGauche.largeur), fond: page.bordGauche.couleur, marges: [0, 0, 0, 0], contenu: '' });
  if (cg) cellules.push({ w: tw(cg) - (page.bordGauche ? tw(page.bordGauche.largeur) : 0), marges: [0, 0, 0, 0], contenu: '' });
  page.corps.colonnes.forEach((c, i) => {
    const w = Math.round((libre * c.part) / total);
    const [h, d, b, gg] = P(c.padding);
    cellules.push({ w, fond: c.fond, bordG: c.bordGauche ? { couleur: c.bordGauche.couleur, sz: Math.round(c.bordGauche.epaisseur * 8) } : null, bordD: c.bordDroit ? { couleur: c.bordDroit.couleur, sz: Math.round(c.bordDroit.epaisseur * 8) } : null, marges: [h + (premier ? ct : 0), d, b + cb, gg], contenu: c.elements.map((e) => bloc(e, w - tw(d) - tw(gg))).join('') });
    if (i < page.corps.colonnes.length - 1 && g) cellules.push({ w: g, marges: [0, 0, 0, 0], contenu: '' });
  });
  if (cd) cellules.push({ w: tw(cd), marges: [0, 0, 0, 0], contenu: '' });
  morceaux.push(tableau(cellules, avecFond ? { hauteur: HAUTEUR - hautUtilise - 700 - (page.pied ? 500 : 0) } : {}));
  if (page.pied) morceaux.push(tableau([{ w: LARGEUR, fond: page.pied.fond, marges: [5, 32, 5, 32], contenu: para(run(page.pied.texte, { couleur: page.pied.couleur, taille: 8.5 })) }]));

  const corps = morceaux.join('') + petitPara();

  // Formes, bandes verticales et filigrane : dessinés dans l'en-tête de page
  // (comme le filigrane de Word), placés par rapport à la page.
  const pos = (x, y, w, h, z, extra = '') => `position:absolute;margin-left:${x.toFixed(1)}pt;margin-top:${y.toFixed(1)}pt;width:${w.toFixed(1)}pt;height:${h.toFixed(1)}pt;z-index:${z};mso-position-horizontal-relative:page;mso-position-vertical-relative:page${extra}`;
  let n = 0;
  const formes = [];
  for (const x of page.decor || []) {
    n += 1;
    const z = x.dessus ? 251660000 + n : -251660000 + n;
    const op = x.opacite ?? 1;
    if (x.forme === 'rect') {
      formes.push(`<v:rect id="d${n}" style="${pos(x.x, x.y, x.w, x.h, z)}" fillcolor="#${col(x.couleur)}" stroked="f"><v:fill opacity="${op}"/></v:rect>`);
    } else if (x.forme === 'anneau') {
      formes.push(`<v:oval id="d${n}" style="${pos(x.cx - x.r, x.cy - x.r, 2 * x.r, 2 * x.r, z)}" filled="f" strokecolor="#${col(x.couleur)}" strokeweight="${x.epaisseur}pt"><v:stroke opacity="${op}"/></v:oval>`);
    } else {
      formes.push(`<v:oval id="d${n}" style="${pos(x.cx - x.r, x.cy - x.r, 2 * x.r, 2 * x.r, z)}" fillcolor="#${col(x.couleur)}" stroked="f"><v:fill opacity="${op}"/></v:oval>`);
    }
  }
  for (const bd of page.bandes || []) {
    n += 1;
    formes.push(`<v:rect id="d${n}" style="${pos(bd.x, 0, bd.largeur, HAUTEUR / TW, 251660000 + n)}" fillcolor="#${col(bd.couleur)}" stroked="f"/>`);
  }
  const fg = page.filigrane;
  if (fg) {
    const l = fg.taille * 0.68 * String(fg.texte).length;
    const h = fg.taille;
    const cx = (fg.cx ?? 0.5) * (LARGEUR / TW);
    const cy = (fg.cy ?? 0.5) * (HAUTEUR / TW);
    const rot = ((-(fg.angle || 0)) % 360 + 360) % 360;
    formes.push(`<v:shape id="filigrane" type="#_x0000_t136" style="${pos(cx - l / 2, cy - h / 2, l, h, 251661000, rot ? `;rotation:${rot}` : '')}" fillcolor="#${col(fg.couleur)}" stroked="f"><v:fill opacity="${fg.opacite}"/><v:textpath style="font-family:&quot;${fg.police === 'serif' ? 'Times New Roman' : 'Arial'}&quot;;font-size:1pt;font-weight:bold" string="${enc(fg.texte)}"/></v:shape>`);
  }
  const avecEntete = false;
  const typeTexte = '<v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e"><v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/><v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/><v:f eqn="if @0 @4 21600"/><v:f eqn="mid @5 @6"/><v:f eqn="mid @8 @5"/><v:f eqn="mid @7 @8"/><v:f eqn="mid @6 @7"/><v:f eqn="sum @6 0 @5"/></v:formulas><v:path textpathok="t" o:connecttype="custom" o:connectlocs="@9,0;@10,10800;@11,21600;@12,10800" o:connectangles="270,180,90,0"/><v:textpath on="t" fitshape="t"/><o:lock v:ext="edit" text="t" shapetype="t"/></v:shapetype>';
  const formesCorps = formes.length ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${(fg ? [typeTexte + formes.pop()] : []).concat(formes).map((f) => `<w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:pict>${f}</w:pict></w:r>`).join('')}</w:p>` : '';
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w10="urn:schemas-microsoft-com:office:word"';
  const entete = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${(fg ? [typeTexte + formes.pop()] : []).concat(formes).map((f) => `<w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:pict>${f}</w:pict></w:r>`).join('')}</w:p></w:hdr>`;

  const fondPage = page.fond ? `<w:background w:color="${col(page.fond)}"/>` : '';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${NS}>${fondPage}<w:body>${formesCorps}${corps}<w:sectPr>${avecEntete ? '<w:headerReference w:type="default" r:id="rId3"/>' : ''}<w:pgSz w:w="${LARGEUR}" w:h="${HAUTEUR}"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:color w:val="1B2033"/><w:sz w:val="20"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`;
  // Le fond de page n'est affiché par Word que si ce réglage est présent.
  const reglages = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${page.fond ? '<w:displayBackgroundShape/>' : ''}<w:defaultTabStop w:val="708"/></w:settings>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>${avecEntete ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : ''}</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>${avecEntete ? '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ''}</Relationships>`;
  return ecrireZip([
    { nom: '[Content_Types].xml', data: Buffer.from(types) },
    { nom: '_rels/.rels', data: Buffer.from(rels) },
    { nom: 'word/document.xml', data: Buffer.from(document) },
    { nom: 'word/_rels/document.xml.rels', data: Buffer.from(docRels) },
    { nom: 'word/styles.xml', data: Buffer.from(styles) },
    { nom: 'word/settings.xml', data: Buffer.from(reglages) },
    ...(avecEntete ? [{ nom: 'word/header1.xml', data: Buffer.from(entete) }] : []),
  ]);
}

export const documentDocx = (donnees, design, palette) => pageDocx(composerPage(donnees, design, palette));
