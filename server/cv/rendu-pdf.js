// Rendu PDF vectoriel d'une page composée (src/cv/mise-en-page.js), avec pdf-lib.
// Le texte reste du vrai texte (sélectionnable, lisible par les logiciels de
// recrutement). Si le contenu dépasse une page, il continue sur la suivante.
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { composerPage } from '../../src/cv/mise-en-page.js';

const INTERLIGNE = 1.3;
const hex = (h) => {
  const s = String(h || '#000000').replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const P = (p) => (Array.isArray(p) ? p : [p || 0, p || 0, p || 0, p || 0]);

export async function pagePdf(page, meta = {}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(meta.titre || 'CV');
  pdf.setAuthor(meta.auteur || '');
  pdf.setCreator('CAIP — plateforme d’accompagnement vers l’emploi');
  pdf.setProducer('CAIP');
  const F = {
    sans: { r: await pdf.embedFont(StandardFonts.Helvetica), b: await pdf.embedFont(StandardFonts.HelveticaBold), i: await pdf.embedFont(StandardFonts.HelveticaOblique), bi: await pdf.embedFont(StandardFonts.HelveticaBoldOblique) },
    serif: { r: await pdf.embedFont(StandardFonts.TimesRoman), b: await pdf.embedFont(StandardFonts.TimesRomanBold), i: await pdf.embedFont(StandardFonts.TimesRomanItalic), bi: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic) },
  };
  const permis = new Set(F.sans.r.getCharacterSet());
  // Les polices standard ne couvrent que l'alphabet latin : le reste est remplacé.
  const propre = (s) => Array.from(String(s ?? '').replace(/[▪■●◆♥]/g, '•').replace(/▸/g, '›').replace(/[\u2010\u2011]/g, '-').replace(/\u00A0|\u202F/g, ' ')).map((c) => (c === '\n' || permis.has(c.codePointAt(0)) ? c : '?')).join('');

  const L = page.largeur;
  const H = page.hauteur;
  const pages = [];  // pages[p] = [[fonds], [encadrés], [contenu]]
  const ops = (p, couche) => {
    while (pages.length <= p) pages.push([[], [], []]);
    return pages[p][couche];
  };
  const fontDe = (el, gras = el.gras, ital = el.italique) => {
    const famille = el.police === 'serif' || page.police === 'serif' || (el.police === 'titre' && page.police === 'serif-titres') ? F.serif : F.sans;
    return famille[gras && ital ? 'bi' : gras ? 'b' : ital ? 'i' : 'r'];
  };

  // Découpe un texte en lignes qui tiennent dans la largeur w.
  function couper(texte, font, taille, w) {
    const out = [];
    for (const para of propre(texte).split('\n')) {
      const mots = para.split(/ +/).filter((m) => m !== '');
      if (!mots.length) { out.push(''); continue; }
      let ligne = '';
      for (let mot of mots) {
        while (font.widthOfTextAtSize(mot, taille) > w && mot.length > 1) {
          // Mot plus long que la colonne : on le coupe.
          let k = mot.length - 1;
          while (k > 1 && font.widthOfTextAtSize(mot.slice(0, k), taille) > w) k--;
          if (ligne) { out.push(ligne); ligne = ''; }
          out.push(mot.slice(0, k));
          mot = mot.slice(k);
        }
        const essai = ligne ? ligne + ' ' + mot : mot;
        if (!ligne || font.widthOfTextAtSize(essai, taille) <= w) ligne = essai;
        else { out.push(ligne); ligne = mot; }
      }
      out.push(ligne);
    }
    return out;
  }

  // Curseur : { p (page), y (depuis le haut), bas, hautSuite, sec (mesure seule) }
  function besoin(cur, h) {
    if (cur.sec || cur.y + h <= cur.bas) return;
    cur.p += 1;
    cur.y = cur.hautSuite;
  }
  const dessinerTexte = (cur, s, x, yHaut, font, taille, couleur) => {
    if (cur.sec || !s) return;
    const p = cur.p;
    ops(p, 2).push((pg) => pg.drawText(s, { x, y: H - yHaut - taille * 0.78, size: taille, font, color: hex(couleur) }));
  };
  const rect = (cur, couche, x, yHaut, w, h, couleur, rayon = 0) => {
    if (cur.sec || w <= 0 || h <= 0) return;
    const p = cur.p;
    if (!rayon) ops(p, couche).push((pg) => pg.drawRectangle({ x, y: H - yHaut - h, width: w, height: h, color: hex(couleur) }));
    else {
      const r = Math.min(rayon, w / 2, h / 2);
      const d = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
      ops(p, couche).push((pg) => pg.drawSvgPath(d, { x, y: H - yHaut, color: hex(couleur) }));
    }
  };
  const trait = (cur, x1, y1, x2, y2, ep, couleur, couche = 2) => {
    if (cur.sec) return;
    const p = cur.p;
    ops(p, couche).push((pg) => pg.drawLine({ start: { x: x1, y: H - y1 }, end: { x: x2, y: H - y2 }, thickness: ep, color: hex(couleur) }));
  };

  // Paragraphe : lignes coupées, alignées, avec saut de page ligne par ligne.
  function paragraphe(cur, texte, x, w, o) {
    const font = o.font;
    const t = o.taille;
    if (o.espacement) {
      // Texte espacé (une ligne courte) : lettre par lettre.
      const lh0 = t * (o.interligne || INTERLIGNE);
      besoin(cur, lh0);
      const s0 = propre(texte);
      const larg = font.widthOfTextAtSize(s0, t) + o.espacement * (s0.length - 1);
      let xx = o.align === 'centre' ? x + (w - larg) / 2 : o.align === 'droite' ? x + w - larg : x;
      for (const ch of s0) { dessinerTexte(cur, ch, xx, cur.y, font, t, o.couleur); xx += font.widthOfTextAtSize(ch, t) + o.espacement; }
      cur.y += lh0;
      return;
    }
    const lh = t * (o.interligne || INTERLIGNE);
    const lignes = couper(texte, font, t, w);
    lignes.forEach((l, i) => {
      besoin(cur, lh);
      const lw = font.widthOfTextAtSize(l, t);
      if (o.align === 'justifie' && i < lignes.length - 1 && l.includes(' ') && !cur.sec) {
        const mots = l.split(' ');
        const libre = (w - mots.reduce((s, m) => s + font.widthOfTextAtSize(m, t), 0)) / (mots.length - 1);
        let xx = x;
        for (const m of mots) { dessinerTexte(cur, m, xx, cur.y, font, t, o.couleur); xx += font.widthOfTextAtSize(m, t) + libre; }
      } else {
        const xx = o.align === 'centre' ? x + (w - lw) / 2 : o.align === 'droite' ? x + w - lw : x;
        dessinerTexte(cur, l, xx, cur.y, font, t, o.couleur);
      }
      cur.y += lh;
    });
  }

  function placer(el, x, w, cur) {
    switch (el.t) {
      case 'texte': {
        if (!String(el.texte).trim()) return;
        cur.y += el.avant || 0;
        paragraphe(cur, el.texte, x, w, { font: fontDe(el), taille: el.taille, couleur: el.couleur, align: el.align, interligne: el.interligne, espacement: el.espacement });
        cur.y += el.apres || 0;
        return;
      }
      case 'titre': {
        const font = fontDe(el, true);
        const t = el.taille;
        const s = propre(el.texte);
        cur.y += el.avant || 0;
        const h = t * INTERLIGNE + 5;
        besoin(cur, h + 14);  // un titre n'est jamais seul en bas de page
        const tw = font.widthOfTextAtSize(s, t);
        const milieu = cur.y + t * 0.45;
        if (el.style === 'ligne') {
          dessinerTexte(cur, s, x, cur.y, font, t, el.couleur);
          trait(cur, x + tw + 7, milieu, x + w, milieu, 0.8, el.couleurLigne);
        } else if (el.style === 'souligne') {
          dessinerTexte(cur, s, x, cur.y, font, t, el.couleur);
          trait(cur, x, cur.y + t * INTERLIGNE + 1.5, x + w, cur.y + t * INTERLIGNE + 1.5, 1.4, el.couleurLigne);
          cur.y += 3;
        } else if (el.style === 'centre') {
          trait(cur, x, cur.y, x + w, cur.y, 0.8, el.couleurLigne);
          dessinerTexte(cur, s, x + (w - tw) / 2, cur.y + 3, font, t, el.couleur);
          trait(cur, x, cur.y + t * INTERLIGNE + 6, x + w, cur.y + t * INTERLIGNE + 6, 0.8, el.couleurLigne);
          cur.y += 6;
        } else if (el.style === 'bloc') {
          rect(cur, 2, x, cur.y - 2, w, t * INTERLIGNE + 6, el.couleurLigne, 2);
          dessinerTexte(cur, s, x + 8, cur.y + 1.5, font, t, '#FFFFFF');
          cur.y += 3;
        } else if (el.style === 'double') {
          trait(cur, x, cur.y - 1, x + w, cur.y - 1, 0.6, el.couleurLigne);
          dessinerTexte(cur, s, x, cur.y + 2, font, t, el.couleur);
          trait(cur, x, cur.y + t * INTERLIGNE + 4, x + w, cur.y + t * INTERLIGNE + 4, 2, el.couleurLigne);
          cur.y += 5;
        } else if (el.style === 'pilule') {
          rect(cur, 2, x, cur.y - 2, tw + 20, t * INTERLIGNE + 5, el.couleurLigne, 9);
          dessinerTexte(cur, s, x + 10, cur.y + 1, font, t, el.couleur);
          cur.y += 2;
        } else if (el.style === 'barre') {
          rect(cur, 2, x, milieu - 1.5, 14, 3, el.couleurLigne, 1.5);
          dessinerTexte(cur, s, x + 20, cur.y, font, t, el.couleur);
        } else {
          dessinerTexte(cur, s, x, cur.y, font, t, el.couleur || '#1B2033');
        }
        cur.y += h;
        return;
      }
      case 'deux': {
        cur.y += el.avant || 0;
        const fd = fontDe(el, false);
        const td = el.taille - 1.4;
        const droite = propre(el.droite);
        const dw = droite ? fd.widthOfTextAtSize(droite, td) : 0;
        besoin(cur, el.taille * INTERLIGNE * 2);
        dessinerTexte(cur, droite, x + w - dw, cur.y + 1.2, fd, td, el.couleurD || '#4A5578');
        paragraphe(cur, el.gauche, x, Math.max(60, w - dw - 8), { font: fontDe(el, true), taille: el.taille, couleur: '#1B2033' });
        cur.y += 2;
        return;
      }
      case 'puces': {
        const font = fontDe(el, false);
        const carre = el.symbole === '■';
        for (const it of el.items) {
          besoin(cur, el.taille * INTERLIGNE);
          if (carre) rect(cur, 2, x, cur.y + el.taille * 0.32, 3.6, 3.6, el.couleurPuce);
          else if (el.symbole === '◆' && !cur.sec) { const p = cur.p; const cy = cur.y + el.taille * 0.5; ops(p, 2).push((pg) => pg.drawSvgPath('M 3 0 L 6 3 L 3 6 L 0 3 Z', { x, y: H - cy + 3, color: hex(el.couleurPuce) })); }
          else dessinerTexte(cur, propre(el.symbole), x, cur.y, font, el.taille, el.couleurPuce);
          paragraphe(cur, it, x + 10, w - 10, { font, taille: el.taille, couleur: el.couleur });
          cur.y += 2.5;
        }
        return;
      }
      case 'frise': {
        const font = fontDe(el, false);
        const fb = fontDe(el, true);
        for (const it of el.items) {
          besoin(cur, (el.taille + 0.6) * INTERLIGNE * 2);
          const debut = { p: cur.p, y: cur.y };
          // Pastille de l'étape.
          if (!cur.sec) {
            const p = cur.p;
            const cy = cur.y + 6;
            ops(p, 2).push((pg) => (el.carre
              ? pg.drawRectangle({ x: x + 1, y: H - cy - 5, width: 10, height: 10, color: hex(el.couleur) })
              : pg.drawCircle({ x: x + 6, y: H - cy, size: 4.5, color: rgb(1, 1, 1), borderColor: hex(el.couleur), borderWidth: 2 })));
          }
          paragraphe(cur, it.titre, x + 20, w - 20, { font: fb, taille: el.taille + 0.6, couleur: '#1B2033' });
          if (it.sous) { cur.y += 1; paragraphe(cur, it.sous, x + 20, w - 20, { font, taille: el.taille - 0.8, couleur: el.couleur }); cur.y += 2; }
          for (const m of (it.puces || []).filter((q) => String(q).trim())) {
            besoin(cur, el.taille * INTERLIGNE);
            dessinerTexte(cur, '•', x + 20, cur.y, font, el.taille, el.couleur);
            paragraphe(cur, m, x + 29, w - 29, { font, taille: el.taille, couleur: '#1B2033' });
            cur.y += 2;
          }
          cur.y += 9;
          // Ligne verticale de la frise, sur chaque page traversée.
          if (!cur.sec) {
            for (let p = debut.p; p <= cur.p; p++) {
              const y1 = p === debut.p ? debut.y + 6 : cur.hautSuite;
              const y2 = p === cur.p ? cur.y : cur.bas;
              ops(p, 1).push((pg) => pg.drawRectangle({ x: x + 5, y: H - y2, width: 2, height: y2 - y1, color: hex(el.couleurLigne) }));
            }
          }
        }
        return;
      }
      case 'encadre': {
        const pad = el.padding || 0;
        const mesure = { p: 0, y: 0, bas: Infinity, hautSuite: 0, sec: true };
        for (const e of el.elements) placer(e, x + pad, w - 2 * pad, mesure);
        const h = mesure.y + 2 * pad;
        cur.y += el.avant || 0;
        if (!cur.sec && h <= cur.bas - cur.hautSuite) besoin(cur, h);
        const p0 = cur.p;
        const y0 = cur.y;
        cur.y += pad;
        for (const e of el.elements) placer(e, x + pad, w - 2 * pad, cur);
        cur.y += pad;
        if (!cur.sec) {
          // Fond (et bordure) sous le contenu, morceau par morceau si l'encadré change de page.
          for (let p = p0; p <= cur.p; p++) {
            const y1 = p === p0 ? y0 : cur.hautSuite - pad;
            const y2 = p === cur.p ? cur.y : cur.bas + pad;
            const c = { ...cur, p };
            if (el.bord) rect(c, 1, x - 0.8, y1 - 0.8, w + 1.6, y2 - y1 + 1.6, el.bord, 6);
            rect(c, 1, x, y1, w, y2 - y1, el.fond, 6);
            if (el.bordGauche) rect(c, 1, x, y1, 3, y2 - y1, el.bordGauche);
          }
        }
        cur.y += el.apres || 0;
        return;
      }
      case 'pastille': {
        const t = el.taille;
        besoin(cur, t + 4);
        const xx = el.align === 'centre' ? x + (w - t) / 2 : x;
        if (!cur.sec) {
          const p = cur.p;
          const y = cur.y;
          if (el.forme === 'rond') {
            ops(p, 2).push((pg) => pg.drawCircle({ x: xx + t / 2, y: H - y - t / 2, size: t / 2, color: hex(el.fond), ...(el.bord ? { borderColor: hex(el.bord), borderWidth: 2.5 } : {}) }));
          } else rect(cur, 2, xx, y, t, t, el.fond, 12);
          const font = fontDe(el, true);
          const ts = t * 0.34;
          const s = propre(el.texte);
          const sw = font.widthOfTextAtSize(s, ts);
          ops(p, 2).push((pg) => pg.drawText(s, { x: xx + (t - sw) / 2, y: H - y - t / 2 - ts * 0.35, size: ts, font, color: hex(el.couleur) }));
        }
        cur.y += t + 4;
        return;
      }
      case 'niveaux': {
        const font = fontDe(el, false);
        for (const it of el.items) {
          besoin(cur, el.taille * INTERLIGNE + 3);
          if (!cur.sec) {
            const p = cur.p;
            const y = cur.y + el.taille * 0.45;
            for (let i = 0; i < 5; i++) {
              const cx = x + w - 3 - (4 - i) * 8.5;
              ops(p, 2).push((pg) => pg.drawCircle({ x: cx, y: H - y, size: 3, color: hex(i < it.n ? el.couleur : el.couleurVide) }));
            }
          }
          paragraphe(cur, it.label, x, w - 48, { font, taille: el.taille, couleur: el.couleurTexte || '#1B2033' });
          cur.y += 3;
        }
        return;
      }
      case 'espace':
        cur.y += el.h || 0;
        return;
      case 'tags': {
        const font = fontDe(el, false);
        const t = el.taille;
        const h = t * 1.2 + 5;
        let xx = x;
        besoin(cur, h + 4);
        for (const it of el.items) {
          const s = propre(it);
          const lw = font.widthOfTextAtSize(s, t) + 14;
          if (xx > x && xx + lw > x + w) { xx = x; cur.y += h + 4; besoin(cur, h + 4); }
          if (!cur.sec) {
            const c = { ...cur };
            if (el.bord) rect(c, 2, xx - 0.7, cur.y - 0.7, lw + 1.4, h + 1.4, el.bord, el.carre ? 2 : 9);
            rect(c, 2, xx, cur.y, lw, h, el.fond, el.carre ? 2 : 9);
            dessinerTexte(cur, s, xx + 7, cur.y + 2.6, font, t, el.couleur);
          }
          xx += lw + 4;
        }
        cur.y += h + 6;
        return;
      }
      case 'chiffres': {
        const fv = fontDe(el, true);
        const fl = fontDe(el, false);
        const gap = el.gap ?? 5;
        const n = Math.max(1, el.cols);
        const tw = (w - gap * (n - 1)) / n;
        const lhL = el.tailleLabel * 1.25;
        cur.y += el.avant || 0;
        for (let r = 0; r < el.items.length; r += n) {
          const rang = el.items.slice(r, r + n);
          const coupes = rang.map((it) => couper(it.label, fl, el.tailleLabel, tw - 12));
          const h = 14 + el.taille * 1.05 + 2 + Math.max(1, ...coupes.map((c) => c.length)) * lhL;
          besoin(cur, h + gap);
          rang.forEach((it, j) => {
            const xx = x + j * (tw + gap);
            const fond = el.fonds ? el.fonds[(r + j) % el.fonds.length] : el.fond;
            if (el.bord) rect(cur, 2, xx - 0.8, cur.y - 0.8, tw + 1.6, h + 1.6, el.bord, el.carre ? 2 : 6);
            if (fond) rect(cur, 2, xx, cur.y, tw, h, fond, el.carre ? 2 : 6);
            const centre = el.align !== 'gauche';
            const pos = (s, font, t) => (centre ? xx + (tw - font.widthOfTextAtSize(s, t)) / 2 : xx + 6);
            const v = propre(it.valeur);
            dessinerTexte(cur, v, pos(v, fv, el.taille), cur.y + 7, fv, el.taille, el.couleurValeur);
            coupes[j].forEach((l, k) => dessinerTexte(cur, l, pos(l, fl, el.tailleLabel), cur.y + 7 + el.taille * 1.05 + 2 + k * lhL, fl, el.tailleLabel, el.couleurLabel));
          });
          cur.y += h + gap;
        }
        cur.y += (el.apres ?? 6) - gap;
        return;
      }
      case 'filet':
        cur.y += el.avant || 0;
        rect(cur, 2, x, cur.y, el.largeur, el.epaisseur, el.couleur);
        cur.y += el.epaisseur + (el.apres || 0);
        return;
      case 'barres': {
        const font = fontDe(el, false);
        for (const it of el.items) {
          besoin(cur, el.taille * INTERLIGNE + 11);
          paragraphe(cur, it.label, x, w, { font, taille: el.taille, couleur: el.couleurTexte || '#1B2033' });
          cur.y += 1;
          rect(cur, 2, x, cur.y, w, 4, el.couleurVide, 2);
          rect(cur, 2, x, cur.y, (w * it.n) / 100, 4, el.couleur, 2);
          cur.y += 9;
        }
        return;
      }
      default:
    }
  }

  // Colonnes côte à côte à partir de yHaut ; renvoie la position la plus basse atteinte.
  function colonnes(cols, x, w, yHaut, gouttiere, o) {
    const total = cols.reduce((s, c) => s + c.part, 0);
    const libre = w - gouttiere * (cols.length - 1);
    let xx = x;
    const fins = [];
    const places = [];
    for (const c of cols) {
      const cw = (libre * c.part) / total;
      const [pt, pd, pb, pg] = P(c.padding);
      const cur = { p: 0, y: yHaut + pt, bas: o.bas - pb, hautSuite: o.hautSuite + pt, sec: !!o.sec };
      for (const el of c.elements) placer(el, xx + pg, cw - pg - pd, cur);
      cur.y += pb;
      fins.push(cur);
      places.push({ x: xx, w: cw, fond: c.fond, bordGauche: c.bordGauche, bordDroit: c.bordDroit });
      xx += cw + gouttiere;
    }
    const fin = fins.reduce((a, b) => (b.p > a.p || (b.p === a.p && b.y > a.y) ? b : a), fins[0]);
    return { fin, places };
  }

  // ---------- Page 1 : bandeau, en-têtes ----------
  const [ct, cd, cb, cg] = P(page.corps.padding);
  const pied = page.pied ? 20 : 0;
  let y = 0;
  const cur0 = { p: 0, y: 0, bas: H, hautSuite: 0 };
  if (page.bandeau) {
    const b = page.bandeau;
    const [bt, bd, bb, bg] = P(b.padding);
    const m = colonnes(b.colonnes, bg, L - bg - bd, bt, 14, { bas: Infinity, hautSuite: 0, sec: true });
    const hb = m.fin.y + bb;
    if (b.fond && b.forme === 'biseau') {
      const bz = b.biseau || 24;
      ops(0, 0).push((pg) => pg.drawSvgPath(`M 0 0 H ${L} V ${hb - bz} L 0 ${hb} Z`, { x: 0, y: H, color: hex(b.fond) }));
    } else if (b.fond) rect(cur0, 0, 0, 0, L, hb, b.fond);
    colonnes(b.colonnes, bg, L - bg - bd, bt, 14, { bas: Infinity, hautSuite: 0 });
    y = hb;
    if (b.bordBas) { rect(cur0, 0, 0, y, L, b.bordBas.epaisseur, b.bordBas.couleur); y += b.bordBas.epaisseur; }
    if (b.filet) {
      let fx = 0;
      for (const [c, part] of b.filet) { rect(cur0, 0, fx, y, L * part, 5, c); fx += L * part; }
      y += 5;
    }
  }
  const largeurCorps = L - cg - cd;
  y += ct;
  const yCorps = y;
  if (page.intro) {
    const c = { p: 0, y, bas: H, hautSuite: 0 };
    placer(page.intro, cg, largeurCorps, c);
    y = c.y + 8;
  }
  if (page.enTeteLettre) {
    const r = colonnes(page.enTeteLettre, cg, largeurCorps, y, 20, { bas: H, hautSuite: 0 });
    y = r.fin.y + 18;
  }

  // ---------- Corps ----------
  const hautSuite = Math.max(ct, 34);
  const bas = H - Math.max(cb, 30) - pied;
  const { fin, places } = colonnes(page.corps.colonnes, cg, largeurCorps, y, page.corps.gouttiere || 0, { bas, hautSuite });
  const nbPages = Math.max(1, fin.p + 1, pages.length);
  ops(nbPages - 1, 0);

  // Fonds de colonne et bord gauche, sur toutes les pages.
  for (let p = 0; p < nbPages; p++) {
    const c = { p, y: 0 };
    const haut = p === 0 ? (page.lateralPleinePage ? 0 : yCorps - ct) : 0;
    for (const pl of places) {
      if (pl.fond) rect(c, 0, pl.x, haut, pl.w, H - haut - pied, pl.fond);
      if (pl.bordDroit) rect(c, 0, pl.x + pl.w - pl.bordDroit.epaisseur, haut, pl.bordDroit.epaisseur, H - haut - pied, pl.bordDroit.couleur);
      if (pl.bordGauche) rect(c, 0, pl.x, p === 0 ? y : hautSuite, pl.bordGauche.epaisseur, (p === 0 ? bas - y : bas - hautSuite), pl.bordGauche.couleur);
    }
    if (page.corps.separateur && places.length > 1) {
      const sx = places[0].x + places[0].w + (page.corps.gouttiere || 0) / 2;
      ops(p, 1).push((pg) => pg.drawLine({ start: { x: sx, y: H - (p === 0 ? y : hautSuite) }, end: { x: sx, y: H - bas }, thickness: 0.8, color: hex(page.corps.separateur), dashArray: [3, 3] }));
    }
    if (page.bordGauche) rect(c, 0, 0, 0, page.bordGauche.largeur, H, page.bordGauche.couleur);
    if (page.pied) {
      rect(c, 0, 0, H - pied, L, pied, page.pied.fond);
      const s = propre(page.pied.texte);
      const n = `Page ${p + 1} / ${nbPages}`;
      ops(p, 2).push((pg) => {
        if (page.pied.sansNumero) {
          pg.drawText(s, { x: (L - F.sans.r.widthOfTextAtSize(s, 8.5)) / 2, y: 7, size: 8.5, font: F.sans.r, color: hex(page.pied.couleur) });
          return;
        }
        pg.drawText(s, { x: 32, y: 7, size: 8.5, font: F.sans.r, color: hex(page.pied.couleur) });
        pg.drawText(n, { x: L - 32 - F.sans.r.widthOfTextAtSize(n, 8.5), y: 7, size: 8.5, font: F.sans.r, color: hex(page.pied.couleur) });
      });
    }
  }

  // Fond de page, formes décoratives, bandes verticales et filigrane, sur chaque page.
  const forme = (x) => (pg) => {
    const op = x.opacite ?? 1;
    if (x.forme === 'rect') pg.drawRectangle({ x: x.x, y: H - x.y - x.h, width: x.w, height: x.h, color: hex(x.couleur), opacity: op });
    else if (x.forme === 'anneau') pg.drawCircle({ x: x.cx, y: H - x.cy, size: x.r - x.epaisseur / 2, borderColor: hex(x.couleur), borderWidth: x.epaisseur, borderOpacity: op });
    else pg.drawCircle({ x: x.cx, y: H - x.cy, size: x.r, color: hex(x.couleur), opacity: op });
  };
  pages.forEach((couches, p) => {
    const derriere = (page.decor || []).filter((x) => !x.dessus && (p === 0 || x.forme === 'rect')).map(forme);
    couches[0].unshift(...(page.fond ? [(pg) => pg.drawRectangle({ x: 0, y: 0, width: L, height: H, color: hex(page.fond) })] : []), ...derriere);
    if (p === 0) couches[2].push(...(page.decor || []).filter((x) => x.dessus).map(forme));
    for (const bd of page.bandes || []) couches[2].push((pg) => pg.drawRectangle({ x: bd.x, y: 0, width: bd.largeur, height: H, color: hex(bd.couleur) }));
    const fg = page.filigrane;
    if (fg) {
      couches[2].push((pg) => {
        const font = fg.police === 'serif' ? F.serif.b : F.sans.b;
        const s = propre(fg.texte);
        const tw = font.widthOfTextAtSize(s, fg.taille);
        const a = ((fg.angle || 0) * Math.PI) / 180;
        const cx = (fg.cx ?? 0.5) * L;
        const cy = H - (fg.cy ?? 0.5) * H;
        const hh = fg.taille * 0.35;
        pg.drawText(s, { x: cx - (tw / 2) * Math.cos(a) + hh * Math.sin(a), y: cy - (tw / 2) * Math.sin(a) - hh * Math.cos(a), size: fg.taille, font, color: hex(fg.couleur), opacity: fg.opacite, rotate: degrees(fg.angle || 0) });
      });
    }
  });

  for (const couches of pages) {
    const pg = pdf.addPage([L, H]);
    for (const couche of couches) for (const f of couche) f(pg);
  }
  return Buffer.from(await pdf.save());
}

export const documentPdf = (donnees, design, palette, meta) => pagePdf(composerPage(donnees, design, palette), meta);
