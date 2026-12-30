// Moteur de mise en page : transforme les données d'un CV ou d'une lettre et un
// design en une « page » décrite par des zones et des blocs. Trois rendus
// dessinent ensuite cette page : l'aperçu (HTML), le PDF et le fichier Word.
//
// Unités : points typographiques (1 pt = 1/72 de pouce). Page A4 : 595 × 842 pt.
//
// Blocs disponibles :
//   texte    { texte, taille, couleur, gras, italique, align, police, maj, avant, apres }
//   titre    { texte, style: ligne|souligne|centre|barre|simple, couleur, couleurLigne, taille, avant }
//   deux     { gauche, droite, taille, couleurG, couleurD } (intitulé à gauche, dates à droite)
//   puces    { items, taille, couleur, couleurPuce, symbole }
//   frise    { items: [{ titre, sous, puces }], couleur, couleurLigne, taille }
//   encadre  { fond, padding, elements, apres }
//   pastille { texte, fond, couleur, taille, forme: rond|carre, align }
//   niveaux  { items: [{ label, n }], couleur, couleurVide, taille }
//   espace   { h }
import { couleursDe, lignes } from './catalogue.js';

export const A4 = { largeur: 595.28, hauteur: 841.89 };
const GRIS = '#4A5578';
const ENCRE = '#1B2033';

const T = (texte, o = {}) => ({ t: 'texte', texte: String(texte ?? ''), taille: 10, couleur: ENCRE, ...o });
const titre = (texte, o) => ({ t: 'titre', texte, taille: 10.5, ...o });
const puces = (items, o) => ({ t: 'puces', items: items.filter((x) => String(x).trim()), taille: 9.8, couleur: ENCRE, symbole: '•', ...o });
const vide = (x) => !String(x ?? '').trim();
const decouper = (t) => String(t || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

// ---------------------------------------------------------------------------
// Rubriques communes, mises en forme selon le design
// ---------------------------------------------------------------------------
function experiences(d, k, o = {}) {
  const out = [];
  for (const e of d.experiences || []) {
    if (vide(e.titre) && !(e.missions || []).some((m) => !vide(m))) continue;
    if (o.datesDessous) {
      out.push(T(e.titre, { taille: 10.6, gras: true, avant: 6 }));
      if (!vide(e.dates)) out.push(T(e.dates, { taille: 9, couleur: k.accent, apres: 2 }));
    } else {
      out.push({ t: 'deux', gauche: e.titre, droite: e.dates || '', taille: 10.6, couleurD: GRIS, avant: 6 });
    }
    out.push(puces(e.missions || [], { couleurPuce: k.accent, symbole: o.symbole || '•' }));
  }
  return out;
}
const formations = (d, o = {}) => (d.formations || []).filter((f) => !vide(f)).map((f, i) => T(f, { taille: 10.2, gras: true, avant: i ? 3 : 2, ...o }));
const rubriquesPerso = (d, k, titreDe) => (d.rubriques || []).filter((r) => !vide(r.titre) || !vide(r.texte)).flatMap((r) => [titreDe(r.titre || 'Rubrique'), puces(lignes(r.texte), { couleurPuce: k.accent })]);
const extra = (d, k, titreDe) => (d.extra && !vide(d.extra.texte) ? [titreDe(d.extra.titre || 'Informations'), puces(lignes(d.extra.texte), { couleurPuce: k.accent })] : []);
const coord = (d) => [d.tel, d.email, d.ville].filter((x) => !vide(x));

// ---------------------------------------------------------------------------
// Mises en page des CV
// ---------------------------------------------------------------------------
const MISES = {
  classique(d, k) {
    const t = (x) => titre(x.toUpperCase(), { style: 'ligne', couleur: k.accent, couleurLigne: k.doux, avant: 12 });
    const el = [
      T(d.nom, { taille: 26, gras: true, couleur: k.fonce, align: 'centre', police: 'titre' }),
      T(d.poste, { taille: 13, gras: true, couleur: k.accent, align: 'centre', avant: 3 }),
      T(coord(d).join('  ·  '), { taille: 9.5, couleur: GRIS, align: 'centre', avant: 4, apres: 2 }),
    ];
    if (!vide(d.profil)) el.push(t('Profil'), T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.45 }));
    el.push(t('Expérience professionnelle'), ...experiences(d, k));
    el.push(t('Formation'), ...formations(d));
    el.push(t('Compétences et outils'), T([d.competences, d.outils].filter((x) => !vide(x)).join(' · '), { taille: 10, interligne: 1.5 }));
    el.push(...extra(d, k, t), ...rubriquesPerso(d, k, t));
    if (!vide(d.langues)) el.push(t('Langues'), T(d.langues, { taille: 10 }));
    return { corps: { padding: [44, 46, 40, 46], colonnes: [{ part: 1, elements: el }] } };
  },

  lateral(d, k) {
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.clair, taille: 9.5, avant: 14 });
    const tm = (x) => titre(x.toUpperCase(), { style: 'souligne', couleur: k.fonce, couleurLigne: k.clair, avant: 12 });
    const initiales = String(d.nom || '').split(/\s+/).filter(Boolean).map((m) => m[0]).slice(0, 2).join('').toUpperCase() || '?';
    const blanc = { couleur: '#FFFFFF', taille: 9.4, interligne: 1.5 };
    const cote = [
      { t: 'pastille', texte: initiales, fond: k.doux, couleur: '#FFFFFF', taille: 70, forme: 'rond', align: 'centre', bord: k.clair },
      ts('Contact'), ...coord(d).map((x) => T(x, blanc)),
      ts('Compétences'), ...decouper(d.competences).map((x) => T(x, blanc)),
    ];
    if (!vide(d.outils)) cote.push(ts('Outils'), T(d.outils, blanc));
    if (!vide(d.langues)) cote.push(ts('Langues'), ...decouper(d.langues).map((x) => T(x, blanc)));
    const main = [
      T(d.nom, { taille: 26, gras: true, couleur: k.fonce, police: 'titre' }),
      T(d.poste, { taille: 13, gras: true, couleur: k.accent, avant: 2 }),
    ];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10, couleur: GRIS, avant: 8, interligne: 1.45 }));
    main.push(tm('Expérience'), ...experiences(d, k, { datesDessous: true }));
    main.push(tm('Formation'), ...formations(d));
    main.push(...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    return {
      lateralPleinePage: true,
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.34, fond: k.fonce, padding: [36, 20, 30, 22], elements: cote },
        { part: 0.66, padding: [40, 32, 30, 26], elements: main },
      ] },
    };
  },

  elegant(d, k) {
    const t = (x) => titre(x.toUpperCase(), { style: 'centre', couleur: k.accent, couleurLigne: k.doux, avant: 12 });
    const el = [
      T(d.nom, { taille: 28, gras: true, couleur: k.fonce, align: 'centre', police: 'serif' }),
      T(d.poste, { taille: 13, italique: true, couleur: k.accent, align: 'centre', police: 'serif', avant: 3 }),
      T(coord(d).join('  |  '), { taille: 9.5, couleur: GRIS, align: 'centre', avant: 4 }),
    ];
    if (!vide(d.profil)) el.push(t('Profil'), T(d.profil, { taille: 10, couleur: GRIS, align: 'centre', interligne: 1.45 }));
    el.push(t('Expérience'), ...experiences(d, k, { symbole: '–' }));
    el.push(t('Formation'), ...formations(d, { align: 'centre' }));
    el.push(t('Compétences'), T([d.competences, d.outils].filter((x) => !vide(x)).join(' · '), { taille: 10, align: 'centre', interligne: 1.5 }));
    el.push(...extra(d, k, t), ...rubriquesPerso(d, k, t));
    if (!vide(d.langues)) el.push(t('Langues'), T(d.langues, { taille: 10, align: 'centre' }));
    return { police: 'serif-titres', corps: { padding: [44, 48, 40, 48], colonnes: [{ part: 1, elements: el }] } };
  },

  technique(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'barre', couleur: k.fonce, couleurLigne: k.accent, avant: 12 });
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.fonce, taille: 9.5, avant: 12 });
    const main = [];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.45 }));
    main.push(tm('Expérience'), ...experiences(d, k, { datesDessous: true, symbole: '■' }));
    main.push(tm('Formation'), ...formations(d));
    main.push(...rubriquesPerso(d, k, tm));
    const cote = [ts('Outils'), T(d.outils, { taille: 9.6, interligne: 1.5 })];
    cote.push(...extra(d, k, ts));
    cote.push(ts('Compétences'), ...decouper(d.competences).map((x) => T('▪ ' + x, { taille: 9.6, interligne: 1.45 })));
    if (!vide(d.langues)) cote.push(ts('Langues'), T(d.langues, { taille: 9.6, interligne: 1.45 }));
    return {
      bandeau: { fond: '#FFFFFF', padding: [36, 40, 14, 40], bordBas: { couleur: k.accent, epaisseur: 4 }, colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 26, gras: true, couleur: k.fonce, police: 'titre' }),
        T(d.poste, { taille: 13, gras: true, couleur: k.accent, avant: 2 }),
        T(coord(d).join('  ·  '), { taille: 9.5, couleur: GRIS, avant: 4 }),
      ] }] },
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.63, padding: [16, 18, 24, 40], elements: main },
        { part: 0.37, fond: k.clair, padding: [16, 22, 24, 18], elements: cote },
      ] },
    };
  },

  frise(d, k) {
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9.5 });
    const items = [
      ...(d.experiences || []).filter((e) => !vide(e.titre)).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] })),
      ...(d.formations || []).filter((f) => !vide(f)).map((f) => ({ titre: f, sous: '', puces: [] })),
    ];
    const boite = (titreB, contenu) => ({ t: 'encadre', fond: k.clair, padding: 10, apres: 10, elements: [ts(titreB), ...contenu] });
    const cote = [boite('Compétences', decouper(d.competences).map((x) => T('• ' + x, { taille: 9.4, interligne: 1.4 })))];
    if (!vide(d.outils)) cote.push(boite('Outils', [T(d.outils, { taille: 9.4, interligne: 1.4 })]));
    if (d.extra && !vide(d.extra.texte)) cote.push(boite(d.extra.titre || 'Informations', lignes(d.extra.texte).map((x) => T('• ' + x, { taille: 9.4, interligne: 1.4 }))));
    if (!vide(d.langues)) cote.push(boite('Langues', [T(d.langues, { taille: 9.4, interligne: 1.4 })]));
    for (const r of d.rubriques || []) if (!vide(r.texte)) cote.push(boite(r.titre || 'Rubrique', lignes(r.texte).map((x) => T('• ' + x, { taille: 9.4, interligne: 1.4 }))));
    const main = [];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.45, apres: 6 }));
    main.push(titre('PARCOURS', { style: 'simple', couleur: k.accent, avant: 4 }), { t: 'frise', items, couleur: k.accent, couleurLigne: k.doux, taille: 9.8 });
    return {
      bandeau: { fond: k.fonce, padding: [30, 36, 22, 36], colonnes: [
        { part: 0.62, elements: [T(d.nom, { taille: 25, gras: true, couleur: '#FFFFFF', police: 'titre' }), T(d.poste, { taille: 12.5, couleur: '#FFFFFF', avant: 3 })] },
        { part: 0.38, elements: coord(d).map((x) => T(x, { taille: 9.4, couleur: '#FFFFFF', align: 'droite', interligne: 1.5 })) },
      ] },
      corps: { padding: [18, 36, 30, 36], gouttiere: 20, colonnes: [{ part: 0.6, elements: main }, { part: 0.4, elements: cote }] },
    };
  },

  accroche(d, k) {
    const t = (x) => titre(x.toUpperCase(), { style: 'barre', couleur: k.accent, couleurLigne: k.accent, avant: 12 });
    const initiales = String(d.nom || '').split(/\s+/).filter(Boolean).map((m) => m[0]).slice(0, 2).join('').toUpperCase() || '?';
    const el = [];
    if (!vide(d.profil)) el.push({ t: 'encadre', fond: '#FFFFFF', bord: k.doux, padding: 10, apres: 4, elements: [T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.45 })] });
    el.push(t('Expérience'), ...experiences(d, k));
    el.push(t('Formation'), ...formations(d));
    el.push(t('Compétences'), puces([...decouper(d.competences), ...decouper(d.outils).slice(0, 3)], { couleurPuce: k.accent }));
    el.push(...extra(d, k, t), ...rubriquesPerso(d, k, t));
    if (!vide(d.langues)) el.push(t('Langues'), T(d.langues, { taille: 10 }));
    return {
      bandeau: { fond: k.clair, padding: [32, 40, 18, 40], colonnes: [
        { part: 0.18, elements: [{ t: 'pastille', texte: initiales, fond: k.accent, couleur: '#FFFFFF', taille: 64, forme: 'carre' }] },
        { part: 0.82, elements: [T(d.nom, { taille: 24, gras: true, couleur: k.fonce, police: 'titre' }), T(d.poste, { taille: 12.5, gras: true, couleur: k.accent, avant: 2 }), T(coord(d).join('  ·  '), { taille: 9.4, couleur: GRIS, avant: 4 })] },
      ] },
      corps: { padding: [14, 40, 30, 40], colonnes: [{ part: 1, elements: el }] },
    };
  },

  mosaique(d, k) {
    const initiales = String(d.nom || '').split(/\s+/).filter(Boolean).map((m) => m[0]).slice(0, 2).join('').toUpperCase() || '?';
    const tuile = (t, contenu) => ({ t: 'encadre', fond: k.clair, padding: 10, apres: 9, elements: [titre(t.toUpperCase(), { style: 'simple', couleur: k.fonce, taille: 9.2 }), ...contenu] });
    const items = (d.experiences || []).filter((e) => !vide(e.titre)).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] }));
    const main = [titre('PARCOURS', { style: 'simple', couleur: k.fonce, avant: 2 }), { t: 'frise', items, couleur: k.accent, couleurLigne: k.doux, taille: 9.8, carre: true },
      titre('FORMATION', { style: 'simple', couleur: k.fonce, avant: 10 }), ...formations(d)];
    for (const r of d.rubriques || []) if (!vide(r.texte)) main.push(titre(String(r.titre || 'Rubrique').toUpperCase(), { style: 'simple', couleur: k.fonce, avant: 10 }), puces(lignes(r.texte), { couleurPuce: k.accent }));
    const comps = decouper(d.competences);
    const cote = [tuile('Compétences', [{ t: 'niveaux', items: comps.slice(0, 5).map((c, i) => ({ label: c, n: Math.max(2, 5 - i) })), couleur: k.accent, couleurVide: k.doux, taille: 9 }])];
    if (!vide(d.outils)) cote.push(tuile('Outils', [T(d.outils, { taille: 9.4, interligne: 1.45 })]));
    if (d.extra && !vide(d.extra.texte)) cote.push(tuile(d.extra.titre || 'Informations', lignes(d.extra.texte).map((x) => T('• ' + x, { taille: 9.4, interligne: 1.4 }))));
    if (!vide(d.langues)) cote.push(tuile('Langues', [T(d.langues, { taille: 9.4, interligne: 1.45 })]));
    return {
      bandeau: { fond: k.fonce, padding: [26, 32, 22, 32], filet: [[k.accent, 0.4], [k.clair, 0.3], [k.doux, 0.3]], colonnes: [
        { part: 0.16, elements: [{ t: 'pastille', texte: initiales, fond: k.accent, couleur: '#FFFFFF', taille: 60, forme: 'carre' }] },
        { part: 0.5, elements: [T(d.nom, { taille: 23, gras: true, couleur: '#FFFFFF', police: 'titre', avant: 6 }), T(d.poste, { taille: 11.5, couleur: '#FFFFFF', avant: 3 })] },
        { part: 0.34, elements: coord(d).map((x) => T(x, { taille: 9.2, couleur: '#FFFFFF', align: 'droite', interligne: 1.55 })) },
      ] },
      intro: vide(d.profil) ? null : T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.45 }),
      corps: { padding: [12, 32, 34, 32], gouttiere: 18, separateur: k.doux, colonnes: [{ part: 0.6, elements: main }, { part: 0.4, elements: cote }] },
      pied: { fond: k.clair, couleur: k.fonce, texte: [d.nom, d.poste].filter((x) => !vide(x)).join(' · ') },
    };
  },
};

// ---------------------------------------------------------------------------
// Mises en page des lettres
// ---------------------------------------------------------------------------
function corpsLettre(d, k, o = {}) {
  const el = [];
  if (!vide(d.objet)) el.push(T((o.prefixeObjet ?? 'Objet : ') + d.objet, { taille: 10.6, gras: true, couleur: o.couleurObjet || ENCRE, italique: !!o.italique, police: o.police, avant: 6, apres: 10 }));
  if (!vide(d.appel)) el.push(T(d.appel, { taille: 10.4, apres: 8, police: o.police }));
  for (const p of d.paragraphes || []) if (!vide(p)) el.push(T(p, { taille: 10.4, interligne: 1.55, apres: 9, police: o.police, align: 'justifie' }));
  if (!vide(d.politesse)) el.push(T(d.politesse, { taille: 10.4, interligne: 1.5, avant: 2, police: o.police }));
  el.push(T(d.nom, { taille: 11, gras: true, couleur: o.couleurSignature || ENCRE, align: o.alignSignature || 'droite', avant: 18, police: o.police }));
  return el;
}
const destinataire = (d, align = 'droite') => [d.destinataire, d.entreprise, d.adresse].filter((x) => !vide(x)).map((x) => T(x, { taille: 9.8, align, interligne: 1.45 }));

Object.assign(MISES, {
  'l-sobre'(d, k) {
    return {
      corps: { padding: [52, 56, 44, 56], gouttiere: 20, colonnes: [{ part: 1, elements: [] }] },
      lettre: {
        enTete: [
          { part: 0.5, elements: [T(d.nom, { taille: 13, gras: true, couleur: k.fonce }), ...coord(d).map((x) => T(x, { taille: 9.8, interligne: 1.45 }))] },
          { part: 0.5, elements: [...destinataire(d), T(d.lieuDate, { taille: 9.8, align: 'droite', avant: 10 })] },
        ],
        corps: corpsLettre(d, k),
      },
    };
  },
  'l-bandeau'(d, k) {
    return {
      bandeau: { fond: k.fonce, padding: [28, 48, 24, 48], colonnes: [
        { part: 0.6, elements: [T(d.nom, { taille: 22, gras: true, couleur: '#FFFFFF', police: 'titre' })] },
        { part: 0.4, elements: coord(d).map((x) => T(x, { taille: 9.4, couleur: '#FFFFFF', align: 'droite', interligne: 1.5 })) },
      ] },
      corps: { padding: [26, 48, 40, 48], colonnes: [{ part: 1, elements: [
        T(['À l’attention de ' + (d.destinataire || ''), d.entreprise, d.adresse].filter((x) => !vide(x)).join(' · '), { taille: 9.6, couleur: GRIS, interligne: 1.45 }),
        T(d.lieuDate, { taille: 9.6, couleur: GRIS, apres: 8 }),
        ...corpsLettre(d, k, { couleurObjet: k.fonce, couleurSignature: k.fonce, alignSignature: 'gauche' }),
      ] }] },
    };
  },
  'l-spontanee'(d, k) {
    return {
      bordGauche: { couleur: k.accent, largeur: 12 },
      corps: { padding: [50, 52, 44, 60], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 22, gras: true, couleur: k.accent, police: 'titre' }),
        T(coord(d).join('  ·  '), { taille: 9.6, couleur: GRIS, avant: 3, apres: 16 }),
        ...[d.entreprise, d.destinataire, d.adresse].filter((x) => !vide(x)).map((x) => T(x, { taille: 9.8, interligne: 1.45 })),
        T(d.lieuDate, { taille: 9.8, avant: 6, apres: 6 }),
        ...corpsLettre(d, k, { couleurSignature: k.accent, alignSignature: 'gauche' }),
      ] }] },
    };
  },
  'l-elegante'(d, k) {
    return {
      police: 'serif',
      corps: { padding: [52, 58, 44, 58], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 22, gras: true, couleur: k.fonce, align: 'centre', police: 'serif' }),
        T(coord(d).join('  ·  '), { taille: 9.4, couleur: GRIS, align: 'centre', avant: 3 }),
        titre('', { style: 'souligne', couleurLigne: k.doux, avant: 6 }),
        ...destinataire(d), T(d.lieuDate, { taille: 9.8, align: 'droite', avant: 4, apres: 6 }),
        ...corpsLettre(d, k, { couleurObjet: k.accent, italique: true, police: 'serif', couleurSignature: k.fonce }),
      ] }] },
    };
  },
});

// Page complète pour un document et un design.
export function composerPage(donnees, design, palette = null) {
  const k = couleursDe(design, palette);
  const fabrique = MISES[design.mise] || MISES.classique;
  const page = fabrique(donnees || {}, k);
  // Lettre sobre : en-tête en deux colonnes, puis le corps sur toute la largeur.
  if (page.lettre) {
    page.corps.colonnes = [{ part: 1, elements: [] }];
    page.enTeteLettre = page.lettre.enTete;
    page.corps.colonnes[0].elements = page.lettre.corps;
    delete page.lettre;
  }
  return { ...A4, police: 'sans', ...page, couleurs: k };
}
