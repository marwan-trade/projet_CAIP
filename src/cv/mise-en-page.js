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
import { appliquerMasques, couleursDe, lignes } from './catalogue.js';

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


// ---------------------------------------------------------------------------
// Modèles vitrine (page d'accueil) : formes, filigranes, barres de niveau.
// ---------------------------------------------------------------------------
const NIVEAUX = [[/maternel|natif|bilingue/i, 5], [/courant|avanc|expert/i, 5], [/profession/i, 4], [/interm/i, 3], [/notion|scolaire/i, 2], [/d[ée]butant/i, 1]];
const niveauLangue = (t) => (NIVEAUX.find(([re]) => re.test(t)) || [0, 3])[1];
const langues = (d) => decouper(d.langues).map((l) => ({ label: l.replace(/\s*\(.*\)\s*/, ''), n: niveauLangue(l) }));
const barresComp = (d, n = 5) => decouper(d.competences).slice(0, n).map((c, i) => ({ label: c, n: Math.max(55, 95 - i * 8) }));
const initialesDe = (d) => String(d.nom || '').split(/\s+/).filter(Boolean).map((m) => m[0]).slice(0, 2).join('').toUpperCase() || '?';
const barres = (items, couleur, couleurVide, o = {}) => ({ t: 'barres', items, couleur, couleurVide, taille: 9, couleurTexte: o.couleurTexte || ENCRE });

Object.assign(MISES, {
  // Lingot : barre latérale marine, filets or, monogramme en filigrane.
  'v-lingot'(d, k) {
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9.2, avant: 16 });
    const tm = (x) => titre(x.toUpperCase(), { style: 'ligne', couleur: k.fonce, couleurLigne: k.accent, avant: 14 });
    const blanc = { couleur: '#E8ECF7', taille: 9.2, interligne: 1.5 };
    const cote = [
      { t: 'pastille', texte: initialesDe(d), fond: k.doux, couleur: k.accent, taille: 86, forme: 'rond', align: 'centre', bord: k.accent },
      { t: 'espace', h: 6 },
      ts('Contact'), ...coord(d).map((x) => T(x, blanc)),
      ts('Expertises'), barres(barresComp(d), k.accent, k.doux, { couleurTexte: '#FFFFFF' }),
      ts('Outils'), T(d.outils, blanc),
      ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9, couleurTexte: '#FFFFFF' },
    ];
    if (d.extra && !vide(d.extra.texte)) cote.push(ts(d.extra.titre || 'Informations'), ...lignes(d.extra.texte).map((x) => T('— ' + x, blanc)));
    const main = [
      T(d.nom, { taille: 27, gras: true, couleur: k.fonce, police: 'serif' }),
      T(String(d.poste || '').toUpperCase(), { taille: 10.5, gras: true, couleur: k.accent, avant: 4, espacement: 2.2 }),
      { t: 'filet', couleur: k.accent, epaisseur: 1.6, largeur: 56, avant: 10, apres: 4 },
    ];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.55, avant: 6 }));
    main.push(tm('Parcours'), { t: 'frise', items: (d.experiences || []).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] })), couleur: k.accent, couleurLigne: '#E7DDBF', taille: 9.8 });
    main.push(tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));
    return {
      lateralPleinePage: true,
      filigrane: { texte: initialesDe(d), couleur: k.fonce, taille: 230, angle: 0, opacite: 0.045, cx: 0.66, cy: 0.8, police: 'serif' },
      decor: [{ forme: 'anneau', cx: 30, cy: 30, r: 64, couleur: k.accent, epaisseur: 1.2, dessus: true, opacite: 0.35 }, { forme: 'anneau', cx: 30, cy: 30, r: 92, couleur: k.accent, epaisseur: 0.8, dessus: true, opacite: 0.2 }],
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.35, fond: k.fonce, padding: [40, 22, 30, 24], bordDroit: { couleur: k.accent, epaisseur: 3 }, elements: cote },
        { part: 0.65, padding: [46, 34, 30, 28], elements: main },
      ] },
    };
  },

  // Cargo : en-tête en biseau, cercles orange, frise, colonne grise à droite.
  'v-cargo'(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'barre', couleur: k.fonce, couleurLigne: k.accent, avant: 12 });
    const ts = (x) => titre(x, { style: 'pilule', couleur: '#FFFFFF', couleurLigne: k.accent, taille: 9, avant: 12 });
    const main = [];
    if (!vide(d.profil)) main.push({ t: 'encadre', fond: k.doux, padding: 10, apres: 4, bordGauche: k.accent, elements: [T(d.profil, { taille: 10, couleur: ENCRE, interligne: 1.5 })] });
    main.push(tm('Expérience'), { t: 'frise', items: (d.experiences || []).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] })), couleur: k.accent, couleurLigne: k.doux, taille: 9.8, carre: true });
    main.push(tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));
    const cote = [ts('Compétences'), barres(barresComp(d), k.accent, '#DDE2EA'), ts('Outils'), T(d.outils, { taille: 9.4, interligne: 1.5 })];
    if (d.extra && !vide(d.extra.texte)) cote.push(ts(d.extra.titre || 'Informations'), puces(lignes(d.extra.texte), { couleurPuce: k.accent, taille: 9.3 }));
    cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: '#DDE2EA', taille: 9 });
    return {
      filigrane: { texte: (METIER_MOT[d.__metier] || 'CARRIÈRE'), couleur: k.fonce, taille: 70, angle: 32, opacite: 0.035, cx: 0.42, cy: 0.62 },
      decor: [
        { forme: 'cercle', cx: 560, cy: 18, r: 92, couleur: k.accent, dessus: true, opacite: 0.95 },
        { forme: 'anneau', cx: 470, cy: 120, r: 30, couleur: '#FFFFFF', epaisseur: 2, dessus: true, opacite: 0.35 },
        { forme: 'cercle', cx: 520, cy: 128, r: 9, couleur: k.accent, dessus: true, opacite: 0.8 },
      ],
      bandeau: { fond: k.fonce, forme: 'biseau', biseau: 30, padding: [34, 40, 46, 40], colonnes: [
        { part: 0.62, elements: [
          T(d.nom, { taille: 26, gras: true, couleur: '#FFFFFF', police: 'titre' }),
          T(String(d.poste || '').toUpperCase(), { taille: 10.5, gras: true, couleur: k.accent, avant: 4, espacement: 1.8 }),
          T(coord(d).join('   •   '), { taille: 9, couleur: '#C9D3E3', avant: 10 }),
        ] },
        { part: 0.38, elements: [] },
      ] },
      corps: { padding: [4, 0, 0, 40], gouttiere: 22, colonnes: [
        { part: 0.6, padding: [8, 0, 30, 0], elements: main },
        { part: 0.4, fond: k.clair, padding: [18, 30, 30, 18], elements: cote },
      ] },
    };
  },

  // Lotus : formes douces, titres en pastille, filigrane vertical.
  'v-lotus'(d, k) {
    const t = (x) => titre(x, { style: 'pilule', couleur: '#FFFFFF', couleurLigne: k.accent, taille: 9.4, avant: 14 });
    const main = [];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10.2, couleur: GRIS, interligne: 1.6, italique: true }));
    main.push(t('Expérience'), ...experiences(d, k, { datesDessous: true }));
    main.push(t('Formation'), ...formations(d), ...rubriquesPerso(d, k, t));
    const cote = [t('Compétences'), barres(barresComp(d), k.accent, k.doux), t('Outils'), T(d.outils, { taille: 9.4, interligne: 1.5 })];
    if (d.extra && !vide(d.extra.texte)) cote.push(t(d.extra.titre || 'Informations'), puces(lignes(d.extra.texte), { couleurPuce: k.accent, taille: 9.3, symbole: '♥' }));
    cote.push(t('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    return {
      fond: '#FBFEFD',
      filigrane: { texte: (METIER_MOT[d.__metier] || 'CARRIÈRE'), couleur: k.fonce, taille: 64, angle: 90, opacite: 0.05, cx: 0.955, cy: 0.55 },
      decor: [
        { forme: 'cercle', cx: 560, cy: 10, r: 150, couleur: k.doux, opacite: 0.7 },
        { forme: 'cercle', cx: 470, cy: 40, r: 46, couleur: k.accent, opacite: 0.18 },
        { forme: 'cercle', cx: 10, cy: 835, r: 110, couleur: k.doux, opacite: 0.6 },
        { forme: 'anneau', cx: 90, cy: 790, r: 40, couleur: k.accent, epaisseur: 1.5, opacite: 0.3 },
      ],
      bandeau: { fond: null, padding: [44, 44, 10, 44], colonnes: [
        { part: 0.2, elements: [{ t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: '#FFFFFF', taille: 74, forme: 'rond', bord: '#FFFFFF' }] },
        { part: 0.8, elements: [
          T(d.nom, { taille: 25, gras: true, couleur: k.fonce, police: 'titre', avant: 6 }),
          T(d.poste, { taille: 12.5, couleur: k.accent, gras: true, avant: 3 }),
          T(coord(d).join('  ·  '), { taille: 9.2, couleur: GRIS, avant: 6 }),
        ] },
      ] },
      corps: { padding: [8, 44, 30, 44], gouttiere: 24, colonnes: [
        { part: 0.6, bordGauche: { couleur: k.doux, epaisseur: 2 }, padding: [0, 0, 0, 14], elements: main },
        { part: 0.4, elements: cote },
      ] },
    };
  },

  // Blueprint : bandes verticales, en-tête graphite en biseau, barres de niveau.
  'v-blueprint'(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'barre', couleur: k.fonce, couleurLigne: k.accent, avant: 12 });
    const ts = (x) => titre(x.toUpperCase(), { style: 'souligne', couleur: k.fonce, couleurLigne: k.accent, taille: 9.4, avant: 12 });
    const main = [];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.5 }));
    main.push(tm('Expérience'), ...experiences(d, k, { datesDessous: true, symbole: '■' }));
    main.push(tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));
    const cote = [ts('Compétences techniques'), barres(barresComp(d), k.fonce, k.doux), ts('Outils'), puces(decouper(d.outils), { couleurPuce: k.accent, taille: 9.3, symbole: '■' })];
    if (d.extra && !vide(d.extra.texte)) cote.push({ t: 'encadre', fond: k.fonce, padding: 10, avant: 12, apres: 4, elements: [titre((d.extra.titre || 'Informations').toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9 }), ...lignes(d.extra.texte).map((x) => T('▸ ' + x, { taille: 9.2, couleur: '#FFFFFF', interligne: 1.45 }))] });
    cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    return {
      fond: k.clair,
      bandes: [{ x: 0, largeur: 12, couleur: k.accent }, { x: 16, largeur: 3, couleur: k.fonce }],
      filigrane: { texte: initialesDe(d), couleur: k.fonce, taille: 200, angle: 0, opacite: 0.04, cx: 0.7, cy: 0.83 },
      decor: [
        { forme: 'anneau', cx: 545, cy: 40, r: 46, couleur: k.accent, epaisseur: 2, dessus: true, opacite: 0.55 },
        { forme: 'anneau', cx: 545, cy: 40, r: 28, couleur: k.accent, epaisseur: 1, dessus: true, opacite: 0.4 },
        { forme: 'cercle', cx: 545, cy: 40, r: 5, couleur: k.accent, dessus: true, opacite: 0.9 },
      ],
      bandeau: { fond: k.fonce, forme: 'biseau', biseau: 22, padding: [32, 40, 36, 44], colonnes: [
        { part: 0.7, elements: [
          T(d.nom, { taille: 25, gras: true, couleur: '#FFFFFF', police: 'titre' }),
          T(String(d.poste || '').toUpperCase(), { taille: 10.5, gras: true, couleur: k.accent, avant: 4, espacement: 1.6 }),
        ] },
        { part: 0.3, elements: [] },
      ] },
      intro: T(coord(d).join('   |   '), { taille: 9.2, couleur: k.fonce, gras: true }),
      corps: { padding: [8, 36, 30, 44], gouttiere: 22, separateur: k.doux, colonnes: [{ part: 0.6, elements: main }, { part: 0.4, elements: cote }] },
    };
  },

  // Velours : colonne prune pleine hauteur, cercles corail, filigrane en hauteur.
  'v-velours'(d, k) {
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9.2, avant: 16 });
    const tm = (x) => titre(x, { style: 'pilule', couleur: '#FFFFFF', couleurLigne: k.accent, taille: 9.6, avant: 14 });
    const blanc = { couleur: '#F3E6EF', taille: 9.2, interligne: 1.5 };
    const cote = [
      { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: '#FFFFFF', taille: 84, forme: 'rond', align: 'centre', bord: '#FFFFFF' },
      ts('Contact'), ...coord(d).map((x) => T(x, blanc)),
      ts('Atouts'), barres(barresComp(d), k.accent, '#5A3456', { couleurTexte: '#FFFFFF' }),
      ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: '#5A3456', taille: 9, couleurTexte: '#FFFFFF' },
    ];
    const main = [
      T(d.nom, { taille: 28, gras: true, couleur: k.fonce, police: 'titre' }),
      T(d.poste, { taille: 13, gras: true, couleur: k.accent, avant: 3 }),
    ];
    if (!vide(d.profil)) main.push({ t: 'encadre', fond: k.clair, padding: 11, avant: 10, apres: 2, elements: [T(d.profil, { taille: 10, couleur: ENCRE, interligne: 1.5 })] });
    main.push(tm('Expérience'), ...experiences(d, k));
    main.push(tm('Formation'), ...formations(d));
    main.push(tm('Outils'), T(d.outils, { taille: 10 }));
    main.push(...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    return {
      lateralPleinePage: true,
      filigrane: { texte: (METIER_MOT[d.__metier] || 'CARRIÈRE'), couleur: '#FFFFFF', taille: 74, angle: 90, opacite: 0.07, cx: 0.165, cy: 0.62 },
      decor: [
        { forme: 'cercle', cx: 605, cy: -8, r: 58, couleur: k.accent, opacite: 0.9 },
        { forme: 'cercle', cx: 556, cy: 66, r: 12, couleur: k.doux, opacite: 0.9 },
        { forme: 'anneau', cx: 605, cy: -8, r: 84, couleur: k.accent, epaisseur: 1.2, opacite: 0.35 },
      ],
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.33, fond: k.fonce, padding: [42, 22, 30, 24], elements: cote },
        { part: 0.67, padding: [48, 40, 30, 28], elements: main },
      ] },
    };
  },

  // Signature : papier crème, double filet, typographie à empattements.
  'v-signature'(d, k) {
    const t = (x) => titre(x.toUpperCase(), { style: 'centre', couleur: k.fonce, couleurLigne: k.accent, avant: 12, police: 'serif' });
    const ts = (x) => titre(x.toUpperCase(), { style: 'souligne', couleur: k.fonce, couleurLigne: k.accent, taille: 9.4, avant: 12, police: 'serif' });
    const main = [];
    main.push(t('Expérience'), ...experiences(d, k, { symbole: '◆' }));
    main.push(t('Formation'), ...formations(d), ...rubriquesPerso(d, k, t));
    const cote = [ts('Compétences'), barres(barresComp(d), k.accent, k.doux), ts('Outils'), T(d.outils, { taille: 9.4, interligne: 1.5 })];
    if (d.extra && !vide(d.extra.texte)) cote.push(ts(d.extra.titre || 'Informations'), puces(lignes(d.extra.texte), { couleurPuce: k.accent, taille: 9.3, symbole: '◆' }));
    cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    return {
      police: 'serif',
      fond: k.clair,
      filigrane: { texte: initialesDe(d), couleur: k.accent, taille: 260, angle: 0, opacite: 0.06, cx: 0.5, cy: 0.56, police: 'serif' },
      decor: [
        { forme: 'rect', x: 28, y: 26, w: 539, h: 1.2, couleur: k.accent },
        { forme: 'rect', x: 28, y: 30, w: 539, h: 0.5, couleur: k.accent },
        { forme: 'rect', x: 28, y: 811, w: 539, h: 0.5, couleur: k.accent },
        { forme: 'rect', x: 28, y: 814, w: 539, h: 1.2, couleur: k.accent },
      ],
      bandeau: { fond: null, padding: [48, 50, 4, 50], colonnes: [{ part: 1, elements: [
        { t: 'pastille', texte: initialesDe(d), fond: k.fonce, couleur: k.accent, taille: 52, forme: 'rond', align: 'centre', bord: k.accent },
        T(d.nom, { taille: 27, couleur: k.fonce, align: 'centre', police: 'serif', avant: 6 }),
        T(String(d.poste || '').toUpperCase(), { taille: 10, couleur: k.accent, align: 'centre', espacement: 3, avant: 4 }),
        T(coord(d).join('   ◆   '), { taille: 9, couleur: GRIS, align: 'centre', avant: 8 }),
      ] }] },
      intro: vide(d.profil) ? null : T(d.profil, { taille: 10.2, couleur: GRIS, align: 'centre', italique: true, interligne: 1.55, police: 'serif' }),
      corps: { padding: [8, 50, 40, 50], gouttiere: 24, separateur: k.doux, colonnes: [{ part: 0.62, elements: main }, { part: 0.38, elements: cote }] },
    };
  },
});

// ---------------------------------------------------------------------------
// Designs générés : une mise en page CV et une mise en page lettre, réglables
// (structure, en-tête, titres, compétences, police, décor, filigrane).
// Les options sont décrites dans src/cv/generes.js.
// ---------------------------------------------------------------------------

// Mélange de deux couleurs (#rrggbb) : t = part de la seconde.
function melange(a, b, t) {
  const v = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const [x, y] = [v(a), v(b)];
  return '#' + x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, '0')).join('');
}

function titreGen(o, k, x, cote = false) {
  const style = cote ? (o.titreCote || 'simple') : (o.titres || 'ligne');
  const taille = cote ? 9.4 : 10.4;
  const couleurTexte = style === 'pilule' || style === 'bloc' ? '#FFFFFF' : cote && o.cote === 'fonce' ? k.clair : (o.couleurTitres === 'accent' ? k.accent : k.fonce);
  const ligne = cote && o.cote === 'fonce' ? k.accent : (style === 'ligne' || style === 'double' ? k.doux : k.accent);
  const t = o.majuscules === false ? x : x.toUpperCase();
  return titre(t, { style, couleur: couleurTexte, couleurLigne: ligne, taille, avant: cote ? 14 : 13, police: o.police === 'serif' || o.police === 'mixte' ? 'serif' : undefined });
}

function competencesGen(d, k, o, sombre) {
  const txt = sombre ? '#FFFFFF' : ENCRE;
  const vide = sombre ? k.doux : '#E3E6EE';
  if (o.comp === 'barres') return [barres(barresComp(d), k.accent, sombre ? melange(k.fonce, '#FFFFFF', 0.18) : (o.videDoux ? k.doux : vide), { couleurTexte: txt })];
  if (o.comp === 'niveaux') return [{ t: 'niveaux', items: barresComp(d).map((x, i) => ({ label: x.label, n: Math.max(2, 5 - Math.floor(i / 2)) })), couleur: k.accent, couleurVide: sombre ? melange(k.fonce, '#FFFFFF', 0.25) : k.doux, taille: 9, couleurTexte: txt }];
  if (o.comp === 'tags') return [{ t: 'tags', items: decouper(d.competences), fond: sombre ? melange(k.fonce, '#FFFFFF', 0.14) : k.clair, couleur: sombre ? '#FFFFFF' : k.fonce, bord: sombre ? null : k.doux, taille: 8.8, carre: o.tagsCarres }];
  return [puces(decouper(d.competences), { couleurPuce: k.accent, taille: 9.4, couleur: txt })];
}

function decorGen(o, k) {
  const L = A4.largeur;
  const H = A4.hauteur;
  const dessus = o.entete === 'bande' || o.entete === 'biseau' || o.structure === 'gauche' || o.structure === 'droite';
  const lateral = o.structure === 'gauche' || o.structure === 'droite';
  // Avec une colonne latérale, le nom est en haut de la page : les formes vont dans le coin, sans le toucher.
  if (lateral && o.decor === 'cercles') return [{ forme: 'cercle', cx: L + 6, cy: -6, r: 50, couleur: k.accent, opacite: 0.85, dessus }, { forme: 'cercle', cx: L - 26, cy: 62, r: 8, couleur: k.doux, opacite: 0.9, dessus }];
  if (lateral && o.decor === 'points') return Array.from({ length: 16 }, (_, i) => ({ forme: 'cercle', cx: (o.structure === 'gauche' ? L - 70 : 40) + (i % 4) * 14, cy: H - 70 + Math.floor(i / 4) * 14, r: 2.2, couleur: k.accent, opacite: 0.7, dessus }));
  switch (o.decor) {
    case 'cercles': return [{ forme: 'cercle', cx: L - 20, cy: 20, r: 80, couleur: k.accent, opacite: 0.85, dessus }, { forme: 'cercle', cx: L - 105, cy: 78, r: 14, couleur: k.doux, opacite: 0.9, dessus }];
    case 'anneaux': return [{ forme: 'anneau', cx: L - 40, cy: 44, r: 54, couleur: k.accent, epaisseur: 1.6, opacite: 0.6, dessus }, { forme: 'anneau', cx: L - 40, cy: 44, r: 34, couleur: k.accent, epaisseur: 1, opacite: 0.4, dessus }];
    case 'bulles': return [{ forme: 'cercle', cx: L - 10, cy: 10, r: 130, couleur: k.doux, opacite: 0.55 }, { forme: 'cercle', cx: 30, cy: H - 30, r: 90, couleur: k.doux, opacite: 0.45 }, { forme: 'anneau', cx: 100, cy: H - 70, r: 34, couleur: k.accent, epaisseur: 1.3, opacite: 0.35 }];
    case 'coin': return [{ forme: 'rect', x: L - 120, y: 0, w: 120, h: 8, couleur: k.accent }, { forme: 'rect', x: L - 8, y: 0, w: 8, h: 120, couleur: k.accent }, { forme: 'rect', x: 0, y: H - 8, w: 120, h: 8, couleur: k.doux }];
    case 'filets': return [{ forme: 'rect', x: 28, y: 22, w: L - 56, h: 1.2, couleur: k.accent }, { forme: 'rect', x: 28, y: H - 24, w: L - 56, h: 1.2, couleur: k.accent }];
    case 'points': return Array.from({ length: 16 }, (_, i) => ({ forme: 'cercle', cx: L - 70 + (i % 4) * 14, cy: 26 + Math.floor(i / 4) * 14, r: 2.2, couleur: k.accent, opacite: 0.7, dessus }));
    default: return [];
  }
}

const filigraneGen = (o, k, d, sombreCote) => {
  if (o.filigrane === 'initiales') return { texte: initialesDe(d), couleur: k.fonce, taille: 210, angle: 0, opacite: 0.045, cx: o.structure === 'gauche' ? 0.67 : 0.6, cy: 0.8, police: o.police === 'sans' ? 'sans' : 'serif' };
  if (o.filigrane === 'metier') return { texte: METIER_MOT[d.__metier] || 'CARRIÈRE', couleur: sombreCote ? '#FFFFFF' : k.fonce, taille: 62, angle: o.filigraneAngle ?? 32, opacite: sombreCote ? 0.06 : 0.04, cx: o.filigraneCx ?? 0.5, cy: o.filigraneCy ?? 0.6 };
  return undefined;
};

Object.assign(MISES, {
  'g-cv'(d, k) {
    const o = d.__options || {};
    const sombre = o.cote === 'fonce';
    const tm = (x) => titreGen(o, k, x);
    const ts = (x) => titreGen(o, k, x, true);
    const blanc = { couleur: sombre ? '#E9ECF4' : ENCRE, taille: 9.3, interligne: 1.5 };
    const nomStyle = { taille: o.tailleNom || 26, gras: o.police !== 'serif', couleur: k.fonce, police: o.police === 'sans' ? 'titre' : 'serif' };
    const posteStyle = { taille: 11, gras: true, couleur: k.accent, avant: 3, espacement: o.posteEspace ? 1.8 : 0 };
    const poste = o.posteEspace ? String(d.poste || '').toUpperCase() : d.poste;

    // Parcours
    const parcours = o.parcours === 'frise'
      ? [{ t: 'frise', items: (d.experiences || []).filter((e) => !vide(e.titre)).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] })), couleur: k.accent, couleurLigne: k.doux, taille: 9.8, carre: o.friseCarree }]
      : experiences(d, k, { datesDessous: o.parcours === 'dessous', symbole: o.symbole || '•' });
    const main = [];
    if (!vide(d.profil) && o.profil !== 'entete') {
      main.push(o.profil === 'encadre'
        ? { t: 'encadre', fond: k.clair, padding: 10, apres: 4, bordGauche: k.accent, elements: [T(d.profil, { taille: 10, couleur: ENCRE, interligne: 1.5 })] }
        : T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.55, italique: o.profilItalique }));
    }
    main.push(tm('Expérience'), ...parcours, tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));

    const cote = [];
    const contactDansCote = o.structure === 'gauche' || o.structure === 'droite';
    if (contactDansCote) {
      if (o.photo !== false) cote.push({ t: 'pastille', texte: initialesDe(d), fond: sombre ? k.accent : k.fonce, couleur: '#FFFFFF', taille: 78, forme: o.photoCarree ? 'carre' : 'rond', align: 'centre', bord: sombre ? k.doux : k.clair });
      cote.push(ts('Contact'), ...coord(d).map((x) => T(x, blanc)));
    }
    cote.push(ts('Compétences'), ...competencesGen(d, k, o, sombre));
    if (!vide(d.outils)) cote.push(ts('Outils'), o.outilsTags ? { t: 'tags', items: decouper(d.outils), fond: sombre ? melange(k.fonce, '#FFFFFF', 0.14) : '#FFFFFF', couleur: sombre ? '#FFFFFF' : ENCRE, bord: sombre ? null : k.doux, taille: 8.6, carre: true } : T(d.outils, blanc));
    if (d.extra && !vide(d.extra.texte)) cote.push(ts(d.extra.titre || 'Informations'), ...lignes(d.extra.texte).map((x) => T('› ' + x, blanc)));
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: sombre ? melange(k.fonce, '#FFFFFF', 0.25) : k.doux, taille: 9, couleurTexte: sombre ? '#FFFFFF' : ENCRE });

    const fondCote = o.cote === 'fonce' ? k.fonce : o.cote === 'clair' ? k.clair : null;
    const page = { fond: o.fondPage ? k.clair : undefined, decor: decorGen(o, k), filigrane: filigraneGen(o, k, d, sombre && o.filigrane === 'metier' && o.filigraneCote) };
    if (o.police === 'serif') page.police = 'serif';
    else if (o.police === 'mixte') page.police = 'serif-titres';
    if (o.bandes) page.bandes = o.bandes === 'double' ? [{ x: 0, largeur: 10, couleur: k.accent }, { x: 13, largeur: 3, couleur: k.fonce }] : [{ x: 0, largeur: 8, couleur: k.accent }];

    // Structures avec colonne latérale pleine hauteur
    if (contactDansCote) {
      const tete = [T(d.nom, { ...nomStyle, couleur: k.fonce }), T(poste, posteStyle), { t: 'filet', couleur: k.accent, epaisseur: 2, largeur: 46, avant: 8, apres: 2 }];
      if (!vide(d.profil) && o.profil === 'entete') tete.push(T(d.profil, { taille: 10, couleur: GRIS, interligne: 1.55, avant: 6 }));
      const colCote = { part: o.largeurCote || 0.34, fond: fondCote, padding: [40, 20, 30, 22], elements: cote, ...(o.filetCote ? (o.structure === 'gauche' ? { bordDroit: { couleur: k.accent, epaisseur: 3 } } : { bordGauche: { couleur: k.accent, epaisseur: 3 } }) : {}) };
      const colMain = { part: 1 - (o.largeurCote || 0.34), padding: [44, 30, 30, 28], elements: [...tete, ...main] };
      return { ...page, lateralPleinePage: true, corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: o.structure === 'gauche' ? [colCote, colMain] : [colMain, colCote] } };
    }

    // En-tête
    const surFond = o.entete === 'bande' || o.entete === 'biseau';
    const couleurEntete = surFond ? '#FFFFFF' : k.fonce;
    const centre = o.entete === 'centre';
    const enteteTexte = [
      T(d.nom, { ...nomStyle, couleur: couleurEntete, align: centre ? 'centre' : undefined }),
      T(poste, { ...posteStyle, couleur: surFond ? (o.posteClair ? k.clair : k.accent) : k.accent, align: centre ? 'centre' : undefined }),
      T(coord(d).join(o.separateur || '  ·  '), { taille: 9.2, couleur: surFond ? melange(k.fonce, '#FFFFFF', 0.85) : GRIS, avant: 7, align: centre ? 'centre' : undefined }),
    ];
    if (!vide(d.profil) && o.profil === 'entete') enteteTexte.push(T(d.profil, { taille: 9.8, couleur: surFond ? melange(k.fonce, '#FFFFFF', 0.9) : GRIS, interligne: 1.5, avant: 8, align: centre ? 'centre' : undefined }));
    const colsEntete = o.photo === false || centre
      ? [{ part: 1, elements: centre && o.photo !== false ? [{ t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: '#FFFFFF', taille: 54, forme: 'rond', align: 'centre' }, ...enteteTexte] : enteteTexte }]
      : [{ part: 0.17, elements: [{ t: 'pastille', texte: initialesDe(d), fond: surFond ? k.accent : k.fonce, couleur: '#FFFFFF', taille: 70, forme: o.photoCarree ? 'carre' : 'rond', bord: surFond ? null : k.doux }] }, { part: 0.83, elements: enteteTexte }];
    const bandeau = {
      fond: o.entete === 'bande' || o.entete === 'biseau' ? k.fonce : o.entete === 'clair' ? k.clair : null,
      forme: o.entete === 'biseau' ? 'biseau' : undefined,
      biseau: 26,
      padding: [o.bandes ? 34 : 36, 40, o.entete === 'biseau' ? 40 : 20, o.bandes ? 46 : 40],
      bordBas: o.entete === 'clair' || o.entete === 'texte' ? { couleur: k.accent, epaisseur: o.entete === 'texte' ? 2 : 4 } : undefined,
      filet: o.filet3 ? [[k.accent, 0.5], [k.doux, 0.3], [k.clair, 0.2]] : undefined,
      colonnes: colsEntete,
    };
    if (o.structure === 'simple' || o.structure === 'cartes') {
      const els = o.structure === 'cartes'
        ? [
          ...main.slice(0, main.indexOf(main.find((e) => e.t === 'titre'))),
          { t: 'encadre', fond: '#FFFFFF', bord: k.doux, padding: 10, apres: 8, elements: [tm('Expérience'), ...parcours] },
          { t: 'encadre', fond: '#FFFFFF', bord: k.doux, padding: 10, apres: 8, elements: [tm('Formation'), ...formations(d)] },
          { t: 'encadre', fond: k.clair, padding: 10, apres: 8, elements: [tm('Compétences et outils'), ...competencesGen(d, k, o, false), T(d.outils, { taille: 9.4, avant: 4 })] },
          ...extra(d, k, tm), ...rubriquesPerso(d, k, tm),
          ...(vide(d.langues) ? [] : [tm('Langues'), T(d.langues, { taille: 9.8 })]),
        ]
        : [...main, tm('Compétences'), ...competencesGen(d, k, o, false), ...(vide(d.outils) ? [] : [tm('Outils'), T(d.outils, { taille: 9.8 })]), ...extra(d, k, tm), ...(vide(d.langues) ? [] : [tm('Langues'), T(d.langues, { taille: 9.8 })])];
      return { ...page, fond: o.structure === 'cartes' ? (page.fond || '#F6F7FB') : page.fond, bandeau, corps: { padding: [12, 44, 32, o.bandes ? 50 : 44], colonnes: [{ part: 1, elements: els }] } };
    }
    // Bandeau + deux colonnes
    const colCote = { part: 0.36, fond: fondCote, padding: fondCote ? [14, 16, 20, 16] : [0, 0, 0, 0], elements: cote };
    const colMain = { part: 0.64, elements: main };
    return { ...page, bandeau, corps: { padding: [10, 36, 30, o.bandes ? 48 : 40], gouttiere: 22, separateur: o.separateurCols ? k.doux : null, colonnes: o.coteAGauche ? [colCote, colMain] : [colMain, colCote] } };
  },

  'g-lettre'(d, k) {
    const o = d.__options || {};
    const serif = o.police === 'serif';
    const pol = serif ? 'serif' : undefined;
    const surFond = o.entete === 'bande';
    const objetStyle = o.objet || 'simple';
    const corps = [];
    if (!vide(d.objet)) {
      corps.push(objetStyle === 'simple'
        ? T('Objet : ' + d.objet, { taille: 10.6, gras: true, couleur: k.fonce, police: pol, avant: 4, apres: 10 })
        : { ...titre(d.objet, { style: objetStyle, couleur: objetStyle === 'pilule' || objetStyle === 'bloc' ? '#FFFFFF' : k.fonce, couleurLigne: k.accent, taille: 10.2, avant: 4, police: pol }), apresEspace: true }, { t: 'espace', h: 6 });
    }
    if (!vide(d.appel)) corps.push(T(d.appel, { taille: 10.4, apres: 8, police: pol }));
    for (const p of d.paragraphes || []) if (!vide(p)) corps.push(T(p, { taille: 10.4, interligne: 1.58, apres: 9, police: pol, align: 'justifie' }));
    if (!vide(d.politesse)) corps.push(T(d.politesse, { taille: 10.4, interligne: 1.5, avant: 2, police: pol }));
    corps.push(T(d.nom, { taille: 12, gras: !serif, italique: serif, couleur: k.accent, align: o.signature || 'droite', avant: 18, police: serif ? 'serif' : 'titre' }));
    const dest = [d.destinataire, d.entreprise, d.adresse].filter((x) => !vide(x)).map((x) => T(x, { taille: 9.8, interligne: 1.45, align: o.destGauche ? 'gauche' : 'droite', police: pol }));
    const date = T(d.lieuDate, { taille: 9.8, align: o.destGauche ? 'gauche' : 'droite', avant: 8, apres: 8, police: pol, couleur: GRIS });
    const page = { decor: decorGen({ ...o, entete: o.entete }, k), filigrane: filigraneGen(o, k, d, false), fond: o.fondPage ? k.clair : undefined, police: serif ? 'serif' : undefined };
    if (o.bandes) page.bandes = o.bandes === 'double' ? [{ x: 0, largeur: 10, couleur: k.accent }, { x: 13, largeur: 3, couleur: k.fonce }] : [{ x: 0, largeur: 8, couleur: k.accent }];

    if (o.entete === 'gauche') {
      const cote = [
        { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: '#FFFFFF', taille: 64, forme: 'rond', align: 'centre' },
        T(d.nom, { taille: 15, gras: true, couleur: '#FFFFFF', align: 'centre', avant: 10, police: serif ? 'serif' : 'titre' }),
        titre('CONTACT', { style: 'simple', couleur: k.clair, taille: 9, avant: 18 }),
        ...coord(d).map((x) => T(x, { taille: 9, couleur: '#E9ECF4', interligne: 1.5 })),
      ];
      return { ...page, lateralPleinePage: true, corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.3, fond: k.fonce, padding: [44, 18, 30, 18], elements: cote },
        { part: 0.7, padding: [48, 40, 30, 30], elements: [...dest, date, ...corps] },
      ] } };
    }
    // Accroche : le premier paragraphe mis en avant, avec une barre de couleur.
    if (o.accroche) {
      const i = corps.findIndex((e) => e.t === 'texte' && e.align === 'justifie');
      if (i >= 0) corps.splice(i, 1, { t: 'encadre', fond: k.clair, bordGauche: k.accent, padding: 12, apres: 10, elements: [{ ...corps[i], taille: 11.2, italique: true, couleur: k.fonce, align: 'gauche', apres: 0 }] });
    }
    // Contact et destinataire dans une colonne à droite.
    if (o.entete === 'droite') {
      const cote = [
        { t: 'pastille', texte: initialesDe(d), fond: k.fonce, couleur: '#FFFFFF', taille: 56, forme: 'rond', align: 'centre' },
        T(d.nom, { taille: 14, gras: true, couleur: k.fonce, align: 'centre', avant: 8, police: serif ? 'serif' : 'titre' }),
        titre('CONTACT', { style: 'simple', couleur: k.accent, taille: 8.8, avant: 16 }),
        ...coord(d).map((x) => T(x, { taille: 8.8, interligne: 1.5 })),
        titre('DESTINATAIRE', { style: 'simple', couleur: k.accent, taille: 8.8, avant: 16 }),
        ...[d.destinataire, d.entreprise, d.adresse].filter((x) => !vide(x)).map((x) => T(x, { taille: 8.8, interligne: 1.45 })),
        T(d.lieuDate, { taille: 8.8, couleur: GRIS, avant: 12 }),
      ];
      return { ...page, lateralPleinePage: true, corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.7, padding: [56, 30, 30, 48], elements: [T(d.nom, { taille: 24, gras: !serif, couleur: k.fonce, police: serif ? 'serif' : 'titre' }), { t: 'filet', couleur: k.accent, epaisseur: 3, largeur: 54, avant: 8, apres: 14 }, ...corps] },
        { part: 0.3, fond: k.clair, padding: [48, 18, 30, 18], bordGauche: { couleur: k.accent, epaisseur: 3 }, elements: cote },
      ] } };
    }
    // Lettre posée sur une carte blanche, sur un fond de couleur.
    if (o.entete === 'carte') {
      return { ...page, fond: k.doux, corps: { padding: [34, 34, 34, 34], colonnes: [{ part: 1, elements: [{ t: 'encadre', fond: '#FFFFFF', padding: 30, elements: [
        T(d.nom, { taille: 22, gras: !serif, couleur: k.fonce, police: serif ? 'serif' : 'titre' }),
        T(coord(d).join('  ·  '), { taille: 9, couleur: GRIS, avant: 4 }),
        { t: 'filet', couleur: k.accent, epaisseur: 2, largeur: 40, avant: 10, apres: 12 },
        ...dest, date, ...corps,
      ] }] }] } };
    }
    // Bandeau en deux couleurs : le nom à gauche, le destinataire à droite.
    if (o.entete === 'split') {
      return { ...page, bandeau: { fond: k.fonce, padding: [0, 0, 0, 0], colonnes: [
        { part: 0.58, elements: [{ t: 'encadre', fond: k.fonce, padding: 30, elements: [T(d.nom, { taille: 22, gras: true, couleur: '#FFFFFF', police: serif ? 'serif' : 'titre' }), T(coord(d).join('  ·  '), { taille: 8.8, couleur: melange(k.fonce, '#FFFFFF', 0.8), avant: 6, interligne: 1.5 })] }] },
        { part: 0.42, elements: [{ t: 'encadre', fond: k.accent, padding: 30, elements: [titre('À L’ATTENTION DE', { style: 'simple', couleur: '#FFFFFF', taille: 8.6 }), ...[d.destinataire, d.entreprise, d.adresse].filter((x) => !vide(x)).map((x) => T(x, { taille: 9.2, couleur: '#FFFFFF', interligne: 1.45 }))] }] },
      ] }, corps: { padding: [22, 52, 36, 52], colonnes: [{ part: 1, elements: [T(d.lieuDate, { taille: 9.8, align: 'droite', apres: 10, couleur: GRIS, police: pol }), ...corps] }] } };
    }
    // Coordonnées regroupées en pied de page.
    if (o.entete === 'pied') {
      return { ...page, pied: { fond: k.fonce, couleur: '#FFFFFF', texte: [d.nom, ...coord(d)].filter((x) => !vide(x)).join('   ·   '), sansNumero: true },
        corps: { padding: [52, 56, 40, 56], colonnes: [{ part: 1, elements: [
          T(d.nom, { taille: 30, gras: !serif, couleur: k.fonce, police: serif ? 'serif' : 'titre' }),
          { t: 'filet', couleur: k.accent, epaisseur: 4, largeur: 70, avant: 10, apres: 18 },
          ...dest, date, ...corps,
        ] }] } };
    }
    const centre = o.entete === 'centre';
    const tete = [
      ...(o.monogramme ? [{ t: 'pastille', texte: initialesDe(d), fond: k.fonce, couleur: k.clair, taille: 48, forme: 'rond', align: centre ? 'centre' : undefined, bord: k.accent }] : []),
      T(d.nom, { taille: 23, gras: !serif, couleur: surFond ? '#FFFFFF' : k.fonce, align: centre ? 'centre' : undefined, police: serif ? 'serif' : 'titre', avant: o.monogramme ? 6 : 0 }),
      T(coord(d).join('  ·  '), { taille: 9.2, couleur: surFond ? melange(k.fonce, '#FFFFFF', 0.85) : GRIS, align: centre ? 'centre' : undefined, avant: 4 }),
    ];
    return {
      ...page,
      bandeau: { fond: surFond ? k.fonce : o.entete === 'clair' ? k.clair : null, forme: o.biseau ? 'biseau' : undefined, biseau: 22, padding: [36, 48, o.biseau ? 34 : 20, o.bandes ? 52 : 48], bordBas: o.entete === 'texte' || o.entete === 'clair' ? { couleur: k.accent, epaisseur: 2 } : undefined, colonnes: [{ part: 1, elements: tete }] },
      corps: { padding: [18, 52, 36, o.bandes ? 56 : 52], colonnes: [{ part: 1, elements: [...dest, date, ...corps] }] },
    };
  },
});


// ---------------------------------------------------------------------------
// Designs inspirés de modèles Canva (tech, juridique, corporate, créatif,
// chantier, accueil). Bloc « chiffres clés » : d.chiffres, une ligne
// « valeur | libellé » par chiffre.
// ---------------------------------------------------------------------------
const chiffresDe = (d) => lignes(d.chiffres).map((l) => { const [v, ...r] = l.split('|'); return { valeur: v.trim(), label: r.join('|').trim() }; }).filter((x) => x.valeur).slice(0, 4);
const BLANC = '#FFFFFF';

Object.assign(MISES, {
  // Tech : colonne nuit pleine hauteur, accent néon, stack en tuiles, frise, chiffres en bas.
  'c-tech'(d, k) {
    const fondTuile = melange(k.fonce, BLANC, 0.1);
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.accent, taille: 8.8, avant: 16 });
    const tm = (x) => titre(x.toUpperCase(), { style: 'barre', couleur: k.fonce, couleurLigne: k.accent, avant: 14 });
    const blanc = { couleur: melange(BLANC, k.fonce, 0.15), taille: 9, interligne: 1.5 };
    const cote = [
      { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: k.fonce, taille: 56, forme: 'rond' },
      T(d.nom, { taille: 19, gras: true, couleur: BLANC, avant: 8, interligne: 1.15 }),
      T(d.poste, { taille: 10, gras: true, couleur: k.accent, avant: 3 }),
      ts('Contact'), ...coord(d).map((x) => T(x, blanc)),
    ];
    if (!vide(d.outils)) cote.push(ts('Stack technique'), { t: 'tags', items: decouper(d.outils), fond: fondTuile, couleur: k.accent, taille: 8.6, carre: true });
    if (!vide(d.competences)) cote.push(ts('Compétences'), barres(barresComp(d), k.accent, melange(k.fonce, BLANC, 0.2), { couleurTexte: BLANC }));
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: melange(k.fonce, BLANC, 0.25), taille: 9, couleurTexte: BLANC });
    const main = [];
    if (!vide(d.profil)) main.push(tm('Profil'), T(d.profil, { taille: 9.8, couleur: GRIS, interligne: 1.5 }));
    main.push(tm('Expérience'), { t: 'frise', items: (d.experiences || []).filter((e) => !vide(e.titre)).map((e) => ({ titre: e.titre, sous: e.dates, puces: e.missions || [] })), couleur: k.accent, couleurLigne: k.doux, taille: 9.6, carre: true });
    if ((d.formations || []).some((f) => !vide(f))) main.push(tm('Formation'), { t: 'encadre', fond: k.clair, bordGauche: k.accent, padding: 9, avant: 2, elements: formations(d, { taille: 9.6 }) });
    main.push(...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    const ch = chiffresDe(d);
    if (ch.length) main.push(tm('En chiffres'), { t: 'chiffres', items: ch, cols: ch.length, fond: k.fonce, couleurValeur: k.accent, couleurLabel: BLANC, taille: 17, tailleLabel: 7.8, avant: 2 });
    return {
      lateralPleinePage: true,
      decor: [{ forme: 'rect', x: 0, y: 0, w: A4.largeur, h: 4, couleur: k.accent, dessus: true }],
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.34, fond: k.fonce, padding: [36, 18, 30, 22], elements: cote },
        { part: 0.66, padding: [30, 34, 30, 24], elements: main },
      ] },
    };
  },

  // Juridique : papier crème, empattements, monogramme, doubles filets, colonne repères.
  'c-juriste'(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'double', couleur: k.accent, couleurLigne: k.accent, taille: 9.8, avant: 14, police: 'serif' });
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9.2, avant: 14, police: 'serif' });
    const main = [];
    if (!vide(d.profil)) main.push(tm('Profil'), T(d.profil, { taille: 10, couleur: ENCRE, interligne: 1.55, police: 'serif' }));
    main.push(tm('Expérience professionnelle'), ...experiences(d, k, { datesDessous: true, symbole: '▪' }).map((e) => (e.t === 'texte' && e.gras ? { ...e, police: 'serif' } : e)));
    main.push(...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    const cote = [ts('Formation'), ...formations(d, { taille: 9.6, police: 'serif' })];
    if (!vide(d.competences)) cote.push(ts('Compétences'), puces(decouper(d.competences), { couleurPuce: k.accent, taille: 9.4, symbole: '◆' }));
    if (!vide(d.outils)) cote.push(ts('Outils'), T(d.outils, { taille: 9.4, interligne: 1.5 }));
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    const ch = chiffresDe(d);
    if (ch.length) cote.push(ts('Repères'), { t: 'chiffres', items: ch, cols: 1, fond: BLANC, bord: k.doux, couleurValeur: k.accent, couleurLabel: GRIS, taille: 15, tailleLabel: 8, align: 'gauche', carre: true, gap: 4, police: 'serif' });
    return {
      police: 'serif',
      fond: k.clair,
      bandeau: { fond: null, padding: [40, 50, 2, 50], colonnes: [{ part: 1, elements: [
        { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: BLANC, taille: 46, forme: 'rond', align: 'centre' },
        T(d.nom, { taille: 26, couleur: k.accent, align: 'centre', police: 'serif', avant: 6 }),
        T(String(d.poste || '').toUpperCase(), { taille: 9.6, couleur: k.fonce, align: 'centre', espacement: 2.6, avant: 3 }),
        T(coord(d).join('   |   '), { taille: 9, couleur: GRIS, align: 'centre', avant: 8 }),
        { t: 'filet', largeur: 495, epaisseur: 1.4, couleur: k.accent, avant: 12 },
        { t: 'filet', largeur: 495, epaisseur: 0.5, couleur: k.accent, avant: 2 },
      ] }] },
      corps: { padding: [6, 50, 36, 50], gouttiere: 22, colonnes: [{ part: 0.63, elements: main }, { part: 0.37, bordGauche: { couleur: k.doux, epaisseur: 1 }, padding: [0, 0, 0, 14], elements: cote }] },
    };
  },

  // Corporate : bandeau marine avec monogramme, colonne grise des chiffres clés.
  'c-corporate'(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'ligne', couleur: k.fonce, couleurLigne: k.doux, avant: 14 });
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.fonce, taille: 9.4, avant: 14 });
    const main = [];
    if (!vide(d.profil)) main.push(tm('Profil'), T(d.profil, { taille: 9.8, couleur: GRIS, interligne: 1.5 }));
    main.push(tm('Expérience'), ...experiences(d, k, { datesDessous: true }));
    main.push(tm('Formation'), ...formations(d), ...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    const cote = [];
    const ch = chiffresDe(d);
    if (ch.length) cote.push(ts('Chiffres clés'), { t: 'chiffres', items: ch, cols: 1, fond: null, couleurValeur: k.fonce, couleurLabel: GRIS, taille: 22, tailleLabel: 8.4, align: 'gauche', gap: 0 });
    if (!vide(d.competences)) cote.push(ts('Compétences'), barres(barresComp(d), k.accent, k.doux));
    if (!vide(d.outils)) cote.push(ts('Outils'), { t: 'tags', items: decouper(d.outils), fond: BLANC, couleur: k.fonce, bord: k.doux, taille: 8.6, carre: true });
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    return {
      bandeau: { fond: k.fonce, padding: [26, 40, 24, 40], colonnes: [
        { part: 0.18, elements: [{ t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: BLANC, taille: 66, forme: 'rond', bord: BLANC }] },
        { part: 0.82, elements: [
          T(d.nom, { taille: 24, gras: true, couleur: BLANC, avant: 6 }),
          T(d.poste, { taille: 11.5, gras: true, couleur: melange(k.accent, BLANC, 0.45), avant: 3 }),
          T(coord(d).join('   ·   '), { taille: 9, couleur: melange(BLANC, k.fonce, 0.25), avant: 8 }),
        ] },
      ] },
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.63, padding: [14, 22, 30, 40], elements: main },
        { part: 0.37, fond: k.clair, padding: [14, 26, 30, 20], elements: cote },
      ] },
    };
  },

  // Créatif : formes colorées dans les coins, titres en pastilles, chiffres en couleurs.
  'c-creatif'(d, k) {
    const tm = (x) => titre(x, { style: 'pilule', couleur: BLANC, couleurLigne: k.accent, taille: 9.8, avant: 14 });
    const ts = (x) => titre(x, { style: 'pilule', couleur: BLANC, couleurLigne: k.fonce, taille: 9.4, avant: 14 });
    const cote = [ts('Contact'), ...coord(d).map((x) => T(x, { taille: 9, interligne: 1.5 }))];
    if (!vide(d.competences)) cote.push(ts('Compétences'), { t: 'tags', items: decouper(d.competences), fond: k.clair, couleur: k.fonce, taille: 8.6 });
    if (!vide(d.outils)) cote.push(ts('Outils'), { t: 'tags', items: decouper(d.outils), fond: melange(k.doux, BLANC, 0.55), couleur: k.fonce, taille: 8.6 });
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.clair, taille: 9 });
    if (d.extra && !vide(d.extra.texte)) cote.push(ts(d.extra.titre || 'Centres d’intérêt'), { t: 'tags', items: lignes(d.extra.texte), fond: k.clair, couleur: k.fonce, taille: 8.6 });
    const main = [];
    if (!vide(d.profil)) main.push(tm('Profil'), T(d.profil, { taille: 9.8, couleur: GRIS, interligne: 1.5 }));
    main.push(tm('Expérience'), ...experiences(d, k, { datesDessous: true }));
    main.push(tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));
    const ch = chiffresDe(d);
    if (ch.length) main.push({ t: 'chiffres', items: ch, cols: ch.length, fonds: [k.fonce, k.accent, melange(k.fonce, k.accent, 0.5)], couleurValeur: BLANC, couleurLabel: BLANC, taille: 18, tailleLabel: 7.8, avant: 14 });
    return {
      decor: [
        { forme: 'cercle', cx: A4.largeur + 10, cy: -10, r: 62, couleur: k.accent, opacite: 0.95 },
        { forme: 'cercle', cx: A4.largeur - 62, cy: 26, r: 22, couleur: k.doux, opacite: 0.95 },
        { forme: 'cercle', cx: A4.largeur - 18, cy: 80, r: 10, couleur: k.fonce, opacite: 0.9 },
        { forme: 'cercle', cx: -14, cy: A4.hauteur + 10, r: 54, couleur: k.doux, opacite: 0.95 },
        { forme: 'anneau', cx: 46, cy: A4.hauteur - 18, r: 20, couleur: k.accent, epaisseur: 2, opacite: 0.7 },
        { forme: 'cercle', cx: A4.largeur - 12, cy: A4.hauteur - 30, r: 34, couleur: k.fonce, opacite: 0.12 },
      ],
      bandeau: { fond: null, padding: [38, 120, 4, 40], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 26, gras: true, couleur: k.fonce }),
        titre(d.poste || '', { style: 'pilule', couleur: BLANC, couleurLigne: k.accent, taille: 10.5, avant: 6 }),
      ] }] },
      corps: { padding: [6, 40, 40, 40], gouttiere: 22, colonnes: [{ part: 0.37, elements: cote }, { part: 0.63, elements: main }] },
    };
  },

  // Chantier : en-tête anthracite en biseau, trame de plan, titres en blocs, colonne de repères.
  'c-chantier'(d, k) {
    const tm = (x) => titre(x.toUpperCase(), { style: 'bloc', couleur: BLANC, couleurLigne: k.fonce, taille: 9.8, avant: 14 });
    const ts = (x) => titre(x.toUpperCase(), { style: 'souligne', couleur: k.fonce, couleurLigne: k.accent, taille: 9.2, avant: 14 });
    const main = [];
    if (!vide(d.profil)) main.push(T(d.profil, { taille: 9.8, couleur: GRIS, interligne: 1.5, avant: 4 }));
    main.push(tm('Expérience'));
    for (const e of d.experiences || []) {
      if (vide(e.titre) && !(e.missions || []).some((m) => !vide(m))) continue;
      main.push({ t: 'encadre', fond: k.clair, bordGauche: k.accent, padding: 8, avant: 6, elements: [
        { t: 'deux', gauche: e.titre, droite: e.dates || '', taille: 10.2, couleurD: k.accent },
        puces(e.missions || [], { couleurPuce: k.accent, symbole: '■', taille: 9.4 }),
      ] });
    }
    main.push(tm('Formation'), ...formations(d), ...extra(d, k, tm), ...rubriquesPerso(d, k, tm));
    const cote = [];
    const ch = chiffresDe(d);
    if (ch.length) cote.push(ts('Réalisations'), { t: 'chiffres', items: ch, cols: 1, fond: k.fonce, couleurValeur: k.accent, couleurLabel: BLANC, taille: 17, tailleLabel: 8, align: 'gauche', carre: true, gap: 4 });
    if (!vide(d.competences)) cote.push(ts('Compétences'), { t: 'niveaux', items: barresComp(d).map((x, i) => ({ label: x.label, n: Math.max(3, 5 - Math.floor(i / 2)) })), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    if (!vide(d.outils)) cote.push(ts('Logiciels'), { t: 'tags', items: decouper(d.outils), fond: BLANC, couleur: k.fonce, bord: k.doux, taille: 8.6, carre: true });
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9 });
    const trame = [];
    for (let i = 0; i < 9; i++) trame.push({ forme: 'rect', x: 380 + i * 24, y: 0, w: 0.6, h: 128, couleur: BLANC, opacite: 0.12, dessus: true });
    for (let i = 0; i < 6; i++) trame.push({ forme: 'rect', x: 380, y: i * 24, w: 215, h: 0.6, couleur: BLANC, opacite: 0.12, dessus: true });
    return {
      decor: [...trame, { forme: 'rect', x: 0, y: A4.hauteur - 10, w: A4.largeur, h: 10, couleur: k.accent }],
      bandeau: { fond: k.fonce, forme: 'biseau', biseau: 18, padding: [32, 40, 34, 40], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 25, gras: true, couleur: BLANC }),
        T(String(d.poste || '').toUpperCase(), { taille: 10.5, gras: true, couleur: k.accent, espacement: 1.4, avant: 4 }),
        T(coord(d).join('   |   '), { taille: 9, couleur: melange(BLANC, k.fonce, 0.3), avant: 8 }),
      ] }] },
      corps: { padding: [8, 36, 34, 40], gouttiere: 22, colonnes: [{ part: 0.62, elements: main }, { part: 0.38, elements: cote }] },
    };
  },

  // Accueil : en-tête mer, vague de cercles, sections arrondies, langues mises en avant.
  'c-escale'(d, k) {
    const tm = (x) => titre(x, { style: 'pilule', couleur: BLANC, couleurLigne: k.fonce, taille: 9.8, avant: 14 });
    const ts = (x) => titre(x.toUpperCase(), { style: 'simple', couleur: k.fonce, taille: 9.2, avant: 14 });
    const main = [];
    if (!vide(d.profil)) main.push({ t: 'encadre', fond: k.clair, padding: 10, avant: 4, elements: [T(d.profil, { taille: 9.8, couleur: ENCRE, interligne: 1.5, italique: true })] });
    const ch = chiffresDe(d);
    if (ch.length) main.push({ t: 'chiffres', items: ch, cols: ch.length, fond: BLANC, bord: k.doux, couleurValeur: k.fonce, couleurLabel: GRIS, taille: 17, tailleLabel: 7.8, avant: 10 });
    main.push(tm('Expérience'), ...experiences(d, k));
    main.push(tm('Formation'), ...formations(d), ...rubriquesPerso(d, k, tm));
    const cote = [];
    if (!vide(d.langues)) cote.push(ts('Langues'), { t: 'niveaux', items: langues(d), couleur: k.accent, couleurVide: k.doux, taille: 9.4 });
    if (!vide(d.competences)) cote.push(ts('Compétences'), puces(decouper(d.competences), { couleurPuce: k.accent, taille: 9.4, symbole: '●' }));
    if (!vide(d.outils)) cote.push(ts('Outils'), { t: 'tags', items: decouper(d.outils), fond: k.clair, couleur: k.fonce, taille: 8.6 });
    if (d.extra && !vide(d.extra.texte)) cote.push({ t: 'encadre', fond: k.fonce, padding: 10, avant: 14, elements: [titre((d.extra.titre || 'Atouts').toUpperCase(), { style: 'simple', couleur: k.accent, taille: 9 }), ...lignes(d.extra.texte).map((x) => T(x, { taille: 9.2, couleur: BLANC, interligne: 1.45 }))] });
    const vague = Array.from({ length: 13 }, (_, i) => ({ forme: 'cercle', cx: i * 50 + 4, cy: 154, r: 26, couleur: BLANC, dessus: true }));
    return {
      decor: [
        { forme: 'cercle', cx: A4.largeur - 40, cy: 36, r: 70, couleur: k.accent, opacite: 0.35, dessus: true },
        { forme: 'anneau', cx: A4.largeur - 40, cy: 36, r: 96, couleur: k.accent, epaisseur: 1.2, opacite: 0.4, dessus: true },
        ...vague,
      ],
      bandeau: { fond: k.fonce, padding: [34, 40, 52, 40], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 25, gras: true, couleur: BLANC }),
        T(d.poste, { taille: 12, gras: true, couleur: k.doux, avant: 3 }),
        T(coord(d).join('   ·   '), { taille: 9, couleur: melange(BLANC, k.fonce, 0.2), avant: 6 }),
      ] }] },
      corps: { padding: [30, 36, 34, 40], gouttiere: 22, colonnes: [{ part: 0.63, elements: main }, { part: 0.37, elements: cote }] },
    };
  },
});


// Lettres assorties aux designs inspirés de Canva (mêmes en-têtes et décors).
const posteLettre = (d) => { const p = String(d.objet || '').replace(/^candidature\s+(spontanée\s+)?(au|pour le|pour un)\s+poste\s+d[e’']\s*/i, '').trim(); return p.charAt(0).toUpperCase() + p.slice(1); };
const destLigne = (d) => [d.destinataire, d.entreprise, d.adresse].filter((x) => !vide(x));

Object.assign(MISES, {
  'cl-tech'(d, k) {
    const blanc = { couleur: melange(BLANC, k.fonce, 0.15), taille: 9, interligne: 1.5 };
    const cote = [
      { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: k.fonce, taille: 52, forme: 'rond' },
      T(d.nom, { taille: 17, gras: true, couleur: BLANC, avant: 8, interligne: 1.15 }),
      T(posteLettre(d), { taille: 9.4, gras: true, couleur: k.accent, avant: 3 }),
      titre('CONTACT', { style: 'simple', couleur: k.accent, taille: 8.6, avant: 18 }), ...coord(d).map((x) => T(x, blanc)),
      titre('DESTINATAIRE', { style: 'simple', couleur: k.accent, taille: 8.6, avant: 16 }), ...destLigne(d).map((x) => T(x, blanc)),
    ];
    return {
      lateralPleinePage: true,
      decor: [{ forme: 'rect', x: 0, y: 0, w: A4.largeur, h: 4, couleur: k.accent, dessus: true }],
      corps: { padding: [0, 0, 0, 0], gouttiere: 0, colonnes: [
        { part: 0.3, fond: k.fonce, padding: [40, 16, 30, 20], elements: cote },
        { part: 0.7, padding: [44, 40, 34, 28], elements: [
          T(d.lieuDate, { taille: 9.6, couleur: GRIS, align: 'droite', apres: 10 }),
          { t: 'filet', largeur: 40, epaisseur: 3, couleur: k.accent, apres: 4 },
          ...corpsLettre(d, k, { couleurObjet: k.fonce, couleurSignature: k.fonce }),
        ] },
      ] },
    };
  },
  'cl-juriste'(d, k) {
    return {
      police: 'serif',
      fond: k.clair,
      bandeau: { fond: null, padding: [38, 56, 2, 56], colonnes: [{ part: 1, elements: [
        { t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: BLANC, taille: 40, forme: 'rond', align: 'centre' },
        T(d.nom, { taille: 22, couleur: k.accent, align: 'centre', police: 'serif', avant: 5 }),
        T(coord(d).join('   |   '), { taille: 8.8, couleur: GRIS, align: 'centre', avant: 5 }),
        { t: 'filet', largeur: 483, epaisseur: 1.4, couleur: k.accent, avant: 10 },
        { t: 'filet', largeur: 483, epaisseur: 0.5, couleur: k.accent, avant: 2 },
      ] }] },
      corps: { padding: [14, 56, 40, 56], colonnes: [{ part: 1, elements: [
        ...destLigne(d).map((x) => T(x, { taille: 9.8, align: 'droite', interligne: 1.45, police: 'serif' })),
        T(d.lieuDate, { taille: 9.8, align: 'droite', avant: 8, apres: 6, police: 'serif', italique: true }),
        ...corpsLettre(d, k, { couleurObjet: k.accent, couleurSignature: k.accent, police: 'serif' }),
      ] }] },
    };
  },
  'cl-corporate'(d, k) {
    return {
      bandeau: { fond: k.fonce, padding: [24, 44, 22, 44], colonnes: [
        { part: 0.15, elements: [{ t: 'pastille', texte: initialesDe(d), fond: k.accent, couleur: BLANC, taille: 54, forme: 'rond', bord: BLANC }] },
        { part: 0.85, elements: [
          T(d.nom, { taille: 21, gras: true, couleur: BLANC, avant: 4 }),
          T(posteLettre(d), { taille: 10.5, gras: true, couleur: melange(k.accent, BLANC, 0.45), avant: 2 }),
          T(coord(d).join('   ·   '), { taille: 8.8, couleur: melange(BLANC, k.fonce, 0.25), avant: 6 }),
        ] },
      ] },
      corps: { padding: [24, 48, 40, 48], gouttiere: 20, colonnes: [{ part: 1, elements: [] }] },
      lettre: {
        enTete: [
          { part: 0.55, elements: [{ t: 'encadre', fond: k.clair, bordGauche: k.accent, padding: 9, elements: destLigne(d).map((x, i) => T(x, { taille: 9.6, gras: i === 0, interligne: 1.45 })) }] },
          { part: 0.45, elements: [T(d.lieuDate, { taille: 9.6, align: 'droite', couleur: GRIS, avant: 4 })] },
        ],
        corps: corpsLettre(d, k, { couleurObjet: k.fonce, couleurSignature: k.fonce }),
      },
    };
  },
  'cl-creatif'(d, k) {
    return {
      decor: [
        { forme: 'cercle', cx: A4.largeur + 10, cy: -10, r: 62, couleur: k.accent, opacite: 0.95 },
        { forme: 'cercle', cx: A4.largeur - 62, cy: 26, r: 22, couleur: k.doux, opacite: 0.95 },
        { forme: 'cercle', cx: A4.largeur - 18, cy: 80, r: 10, couleur: k.fonce, opacite: 0.9 },
        { forme: 'cercle', cx: -14, cy: A4.hauteur + 10, r: 54, couleur: k.doux, opacite: 0.95 },
        { forme: 'anneau', cx: 46, cy: A4.hauteur - 18, r: 20, couleur: k.accent, epaisseur: 2, opacite: 0.7 },
      ],
      bandeau: { fond: null, padding: [40, 120, 4, 48], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 24, gras: true, couleur: k.fonce }),
        titre(posteLettre(d), { style: 'pilule', couleur: BLANC, couleurLigne: k.accent, taille: 10, avant: 6 }),
        T(coord(d).join('   ·   '), { taille: 9, couleur: GRIS, avant: 2 }),
      ] }] },
      corps: { padding: [18, 48, 46, 48], colonnes: [{ part: 1, elements: [
        titre('Destinataire', { style: 'pilule', couleur: BLANC, couleurLigne: k.fonce, taille: 8.8 }),
        ...destLigne(d).map((x) => T(x, { taille: 9.6, interligne: 1.45 })),
        T(d.lieuDate, { taille: 9.6, couleur: GRIS, avant: 6, apres: 4 }),
        ...corpsLettre(d, k, { couleurObjet: k.accent, couleurSignature: k.fonce }),
      ] }] },
    };
  },
  'cl-chantier'(d, k) {
    const trame = [];
    for (let i = 0; i < 9; i++) trame.push({ forme: 'rect', x: 380 + i * 24, y: 0, w: 0.6, h: 110, couleur: BLANC, opacite: 0.12, dessus: true });
    for (let i = 0; i < 5; i++) trame.push({ forme: 'rect', x: 380, y: i * 24, w: 215, h: 0.6, couleur: BLANC, opacite: 0.12, dessus: true });
    return {
      decor: [...trame, { forme: 'rect', x: 0, y: A4.hauteur - 10, w: A4.largeur, h: 10, couleur: k.accent }],
      bandeau: { fond: k.fonce, forme: 'biseau', biseau: 16, padding: [28, 44, 30, 44], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 22, gras: true, couleur: BLANC }),
        T(posteLettre(d).toUpperCase(), { taille: 9.6, gras: true, couleur: k.accent, espacement: 1.2, avant: 3 }),
        T(coord(d).join('   |   '), { taille: 8.8, couleur: melange(BLANC, k.fonce, 0.3), avant: 6 }),
      ] }] },
      corps: { padding: [16, 48, 44, 48], gouttiere: 20, colonnes: [{ part: 1, elements: [] }] },
      lettre: {
        enTete: [
          { part: 0.5, elements: [T(d.lieuDate, { taille: 9.6, couleur: GRIS, avant: 4 })] },
          { part: 0.5, elements: destLigne(d).map((x, i) => T(x, { taille: 9.6, align: 'droite', gras: i === 0, interligne: 1.45 })) },
        ],
        corps: corpsLettre(d, k, { couleurObjet: k.fonce, couleurSignature: k.fonce }),
      },
    };
  },
  'cl-escale'(d, k) {
    const vague = Array.from({ length: 13 }, (_, i) => ({ forme: 'cercle', cx: i * 50 + 4, cy: 128, r: 24, couleur: BLANC, dessus: true }));
    return {
      decor: [
        { forme: 'cercle', cx: A4.largeur - 40, cy: 30, r: 60, couleur: k.accent, opacite: 0.35, dessus: true },
        { forme: 'anneau', cx: A4.largeur - 40, cy: 30, r: 84, couleur: k.accent, epaisseur: 1.2, opacite: 0.4, dessus: true },
        ...vague,
      ],
      bandeau: { fond: k.fonce, padding: [30, 44, 46, 44], colonnes: [{ part: 1, elements: [
        T(d.nom, { taille: 22, gras: true, couleur: BLANC }),
        T(posteLettre(d), { taille: 11, gras: true, couleur: k.doux, avant: 2 }),
        T(coord(d).join('   ·   '), { taille: 8.8, couleur: melange(BLANC, k.fonce, 0.2), avant: 5 }),
      ] }] },
      corps: { padding: [32, 48, 42, 48], colonnes: [{ part: 1, elements: [
        { t: 'encadre', fond: k.clair, padding: 9, apres: 8, elements: [
          ...destLigne(d).map((x, i) => T(x, { taille: 9.6, gras: i === 0, interligne: 1.45 })),
          T(d.lieuDate, { taille: 9.2, couleur: GRIS, avant: 4, italique: true }),
        ] },
        ...corpsLettre(d, k, { couleurObjet: k.fonce, couleurSignature: k.fonce }),
      ] }] },
    };
  },
});

const METIER_MOT = { compta: 'COMPTABILITÉ', logis: 'LOGISTIQUE', sante: 'SANTÉ', maint: 'MAINTENANCE', vente: 'COMMERCE', info: 'NUMÉRIQUE', droit: 'DROIT', gestion: 'GESTION', marketing: 'MARKETING', btp: 'CHANTIER', hotel: 'ACCUEIL' };

// Page complète pour un document et un design.
export function composerPage(donnees, design, palette = null) {
  const k = couleursDe(design, palette);
  const fabrique = MISES[design.mise] || MISES.classique;
  const page = fabrique({ ...appliquerMasques(donnees || {}), __metier: design.metier, __options: design.options }, k);
  // Lettre sobre : en-tête en deux colonnes, puis le corps sur toute la largeur.
  if (page.lettre) {
    page.corps.colonnes = [{ part: 1, elements: [] }];
    page.enTeteLettre = page.lettre.enTete;
    page.corps.colonnes[0].elements = page.lettre.corps;
    delete page.lettre;
  }
  return { ...A4, police: 'sans', ...page, couleurs: k };
}
