// 50 designs supplémentaires (30 CV, 20 lettres), dessinés par les mises en
// page réglables « g-cv » et « g-lettre » (src/cv/mise-en-page.js).
// Inspirés des tendances des modèles en ligne (bandeau fort, colonne latérale,
// barres de compétences, étiquettes, filigranes, formes), sans reprendre de
// modèle existant.

const c = (fonce, accent, doux, clair) => ({ fonce, accent, doux, clair });

const STRUCTURES = { gauche: 'Colonne à gauche', droite: 'Colonne à droite', bandeau: 'En-tête et deux colonnes', simple: 'Une colonne', cartes: 'Sections en cartes' };
const ENTETES = { bande: 'en-tête plein', biseau: 'en-tête en biseau', clair: 'en-tête clair', texte: 'en-tête sobre', centre: 'en-tête centré' };
const COMPS = { barres: 'barres de compétences', niveaux: 'niveaux en points', tags: 'compétences en étiquettes', puces: 'liste de compétences' };
const DECORS = { cercles: 'cercles', anneaux: 'anneaux', bulles: 'formes douces', coin: 'angles de couleur', filets: 'double filet', points: 'trame de points' };

function decrire(o) {
  const parts = [STRUCTURES[o.structure]];
  if (o.structure !== 'gauche' && o.structure !== 'droite') parts.push(ENTETES[o.entete]);
  parts.push(COMPS[o.comp]);
  if (o.decor) parts.push(DECORS[o.decor]);
  if (o.filigrane) parts.push('filigrane');
  if (o.bandes) parts.push('bandes verticales');
  const t = parts.filter(Boolean).join(', ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const cv = (id, nom, metier, couleurs, options) => ({ id: `g-${id}`, nom, metier, mise: 'g-cv', couleurs, options, accroche: decrire(options) });

export const CV_GENERES = [
  // Comptabilité
  cv('ebene', 'Ébène', 'compta', c('#111111', '#C9A227', '#E8E2CF', '#FAF8F2'), { structure: 'gauche', cote: 'fonce', titres: 'double', titreCote: 'simple', comp: 'barres', police: 'mixte', filigrane: 'initiales', parcours: 'frise', filetCote: true, posteEspace: true }),
  cv('cobalt', 'Cobalt', 'compta', c('#0D1B4C', '#2F5BFF', '#D3DCFF', '#F1F4FF'), { structure: 'bandeau', entete: 'bande', titres: 'barre', titreCote: 'souligne', comp: 'niveaux', police: 'sans', decor: 'anneaux', parcours: 'classique', cote: 'clair', profil: 'entete' }),
  cv('granit', 'Granit', 'compta', c('#2D3436', '#636E72', '#DFE4E6', '#F5F7F8'), { structure: 'simple', entete: 'texte', titres: 'ligne', comp: 'tags', police: 'sans', parcours: 'classique', photo: false, separateur: '  |  ' }),
  cv('albatre', 'Albâtre', 'compta', c('#2B2B2B', '#A3B18A', '#E5EADB', '#FAFAF7'), { structure: 'droite', cote: 'clair', titres: 'souligne', titreCote: 'souligne', comp: 'barres', police: 'serif', fondPage: false, parcours: 'dessous', profil: 'entete', photoCarree: true, videDoux: true }),
  cv('indigo', 'Indigo', 'compta', c('#1E1B4B', '#6366F1', '#DCDDFB', '#F3F3FE'), { structure: 'cartes', entete: 'biseau', titres: 'pilule', comp: 'tags', police: 'sans', decor: 'cercles', parcours: 'frise', profil: 'encadre' }),
  cv('trame', 'Trame', 'compta', c('#1B263B', '#E0A458', '#F4E1C1', '#FCF8F0'), { structure: 'bandeau', entete: 'centre', titres: 'centre', titreCote: 'simple', comp: 'niveaux', police: 'serif', decor: 'filets', parcours: 'classique', fondPage: true, separateurCols: true, symbole: '◆' }),
  // Logistique et transit
  cv('azur', 'Azur', 'logis', c('#0B3C5D', '#1D8FE1', '#CFE6F7', '#F0F7FD'), { structure: 'gauche', cote: 'fonce', titres: 'pilule', titreCote: 'simple', comp: 'barres', police: 'sans', parcours: 'frise', friseCarree: true, decor: 'points', posteEspace: true }),
  cv('ambre', 'Ambre', 'logis', c('#3B2416', '#E08E2B', '#F7DFC1', '#FFF7EC'), { structure: 'bandeau', entete: 'biseau', titres: 'barre', titreCote: 'pilule', comp: 'tags', police: 'sans', decor: 'cercles', parcours: 'frise', cote: 'clair', filigrane: 'metier' }),
  cv('basalte', 'Basalte', 'logis', c('#22262E', '#5E6AD2', '#DADDF5', '#F4F5FB'), { structure: 'simple', entete: 'bande', titres: 'bloc', comp: 'barres', police: 'sans', bandes: 'double', parcours: 'classique', photoCarree: true }),
  cv('zenith', 'Zénith', 'logis', c('#0A2540', '#00A3FF', '#CCEBFF', '#EEF8FF'), { structure: 'droite', cote: 'fonce', titres: 'ligne', titreCote: 'simple', comp: 'niveaux', police: 'sans', parcours: 'dessous', filigrane: 'metier', filigraneCote: true, filigraneAngle: 90, filigraneCx: 0.83, filigraneCy: 0.62, outilsTags: true }),
  cv('safran', 'Safran', 'logis', c('#3A2A05', '#F2B705', '#FBE7A6', '#FFFAEB'), { structure: 'cartes', entete: 'clair', titres: 'souligne', comp: 'niveaux', police: 'sans', decor: 'coin', parcours: 'frise', friseCarree: true }),
  cv('lumen', 'Lumen', 'logis', c('#102A43', '#F0B429', '#FCE9B8', '#FFFBEA'), { structure: 'bandeau', entete: 'bande', titres: 'double', titreCote: 'souligne', comp: 'tags', police: 'sans', parcours: 'classique', coteAGauche: true, cote: 'clair', filet3: true, posteClair: true }),
  // Santé
  cv('lagon', 'Lagon', 'sante', c('#064E52', '#14B8A6', '#C7F0EA', '#EEFBF8'), { structure: 'bandeau', entete: 'clair', titres: 'pilule', titreCote: 'pilule', comp: 'barres', police: 'sans', decor: 'bulles', parcours: 'dessous', profil: 'encadre', videDoux: true }),
  cv('menthe', 'Menthe', 'sante', c('#123B36', '#2BB596', '#CFF2E8', '#F0FBF8'), { structure: 'gauche', cote: 'clair', titres: 'ligne', titreCote: 'souligne', comp: 'tags', police: 'sans', parcours: 'frise', decor: 'bulles', profil: 'entete' }),
  cv('jade', 'Jade', 'sante', c('#0F3D3E', '#00A884', '#C4EFE3', '#EFFBF7'), { structure: 'simple', entete: 'centre', titres: 'centre', comp: 'niveaux', police: 'serif', decor: 'filets', parcours: 'classique', fondPage: true, symbole: '–' }),
  cv('brume', 'Brume', 'sante', c('#334155', '#64A6BD', '#D6E8EE', '#F3F8FA'), { structure: 'droite', cote: 'clair', titres: 'barre', titreCote: 'simple', comp: 'barres', police: 'sans', parcours: 'frise', filigrane: 'initiales', videDoux: true }),
  cv('nacre', 'Nacre', 'sante', c('#2C3E50', '#D4A5A5', '#F2E0E0', '#FCF7F7'), { structure: 'cartes', entete: 'texte', titres: 'souligne', comp: 'tags', police: 'mixte', decor: 'bulles', parcours: 'dessous', profil: 'encadre' }),
  cv('perle', 'Perle', 'sante', c('#3E3A4F', '#B48EAD', '#EADCE8', '#FAF6FA'), { structure: 'bandeau', entete: 'biseau', titres: 'simple', titreCote: 'pilule', comp: 'niveaux', police: 'sans', parcours: 'frise', cote: 'clair', decor: 'anneaux' }),
  // Maintenance
  cv('onyx', 'Onyx', 'maint', c('#1A1A1D', '#FF4F5A', '#FFD0D3', '#F7F7F8'), { structure: 'gauche', cote: 'fonce', titres: 'bloc', titreCote: 'simple', comp: 'niveaux', police: 'sans', parcours: 'classique', symbole: '■', photoCarree: true, filetCote: true }),
  cv('olive', 'Olive', 'maint', c('#3A3F1F', '#9CA43A', '#E9EBC8', '#FAFBF1'), { structure: 'bandeau', entete: 'bande', titres: 'barre', titreCote: 'bloc', comp: 'barres', police: 'sans', bandes: 'simple', parcours: 'frise', friseCarree: true, cote: 'clair' }),
  cv('cedre', 'Cèdre', 'maint', c('#2F3E2E', '#8A9A5B', '#E3E8D3', '#F6F8EF'), { structure: 'simple', entete: 'clair', titres: 'double', comp: 'tags', police: 'sans', parcours: 'dessous', decor: 'coin', tagsCarres: true }),
  cv('prisme', 'Prisme', 'maint', c('#141B41', '#20C997', '#C8F3E5', '#F0FBF7'), { structure: 'droite', cote: 'fonce', titres: 'pilule', titreCote: 'simple', comp: 'barres', police: 'sans', parcours: 'frise', decor: 'points', outilsTags: true }),
  cv('sahel', 'Sahel', 'maint', c('#5B3A1E', '#D08C3C', '#F2DFC6', '#FBF5EC'), { structure: 'cartes', entete: 'bande', titres: 'barre', comp: 'niveaux', police: 'sans', parcours: 'classique', symbole: '▸', filigrane: 'metier', filigraneAngle: 0, filigraneCy: 0.9 }),
  cv('oasis', 'Oasis', 'maint', c('#1F4D3A', '#7BB661', '#DDEFD3', '#F4FAF0'), { structure: 'bandeau', entete: 'texte', titres: 'ligne', titreCote: 'souligne', comp: 'tags', police: 'sans', parcours: 'dessous', coteAGauche: true, separateurCols: true, tagsCarres: true }),
  // Commerce et vente
  cv('corail', 'Corail', 'vente', c('#2E2A3A', '#FF6B57', '#FFD8D1', '#FFF4F2'), { structure: 'gauche', cote: 'fonce', titres: 'pilule', titreCote: 'simple', comp: 'barres', police: 'sans', parcours: 'classique', decor: 'cercles', filigrane: 'metier', filigraneCote: true, filigraneAngle: 90, filigraneCx: 0.17, filigraneCy: 0.62 }),
  cv('mirage', 'Mirage', 'vente', c('#3D2C4E', '#E07A5F', '#F4D3C9', '#FCF3EF'), { structure: 'bandeau', entete: 'biseau', titres: 'souligne', titreCote: 'pilule', comp: 'tags', police: 'mixte', parcours: 'frise', cote: 'clair', decor: 'cercles' }),
  cv('aurore', 'Aurore', 'vente', c('#3B1F4A', '#F4845F', '#F9D5C6', '#FFF5F0'), { structure: 'simple', entete: 'centre', titres: 'pilule', comp: 'barres', police: 'sans', decor: 'bulles', parcours: 'classique', profil: 'entete' }),
  cv('grenat', 'Grenat', 'vente', c('#4A0E1E', '#B3243F', '#F2CED6', '#FCF2F4'), { structure: 'droite', cote: 'clair', titres: 'double', titreCote: 'souligne', comp: 'niveaux', police: 'serif', parcours: 'dessous', filigrane: 'initiales', profil: 'entete' }),
  cv('origami', 'Origami', 'vente', c('#22223B', '#C9ADA7', '#EDE3E0', '#FAF7F6'), { structure: 'cartes', entete: 'clair', titres: 'simple', comp: 'tags', police: 'sans', decor: 'coin', parcours: 'frise' }),
  cv('sable', 'Sable', 'vente', c('#4B3B2A', '#C2A27A', '#EDE3D4', '#FBF8F3'), { structure: 'bandeau', entete: 'bande', titres: 'centre', titreCote: 'simple', comp: 'barres', police: 'serif', parcours: 'classique', fondPage: true, cote: null, separateurCols: true, filet3: true }),
];

const OBJETS = { pilule: 'objet en pastille', barre: 'objet souligné d’une barre', souligne: 'objet souligné', bloc: 'objet sur bandeau', double: 'objet entre deux filets', simple: 'objet classique' };
const TETES = { bande: 'En-tête plein', gauche: 'Colonne de contact à gauche', centre: 'En-tête centré', texte: 'En-tête sobre', clair: 'En-tête clair', aucun: 'Sans en-tête' };
const lettre = (id, nom, couleurs, options) => ({
  id: `gl-${id}`, nom, mise: 'g-lettre', couleurs, options,
  detail: [TETES[options.entete], OBJETS[options.objet || 'simple'], options.decor && DECORS[options.decor], options.filigrane && 'filigrane', options.bandes && 'bandes verticales', options.police === 'serif' && 'typographie élégante'].filter(Boolean).join(', '),
});

export const LETTRES_GENEREES = [
  lettre('plume', 'Plume', c('#1E1B4B', '#6366F1', '#DCDDFB', '#F3F3FE'), { entete: 'bande', objet: 'pilule', biseau: true }),
  lettre('encre', 'Encre', c('#111111', '#C9A227', '#E8E2CF', '#FAF8F2'), { entete: 'centre', objet: 'double', police: 'serif', monogramme: true, decor: 'filets', fondPage: true }),
  lettre('missive', 'Missive', c('#0B3C5D', '#1D8FE1', '#CFE6F7', '#F0F7FD'), { entete: 'gauche', objet: 'barre', destGauche: true, signature: 'gauche' }),
  lettre('sceau', 'Sceau', c('#4A0E1E', '#B3243F', '#F2CED6', '#FCF2F4'), { entete: 'texte', objet: 'souligne', police: 'serif', filigrane: 'initiales' }),
  lettre('papyrus', 'Papyrus', c('#5B3A1E', '#D08C3C', '#F2DFC6', '#FBF5EC'), { entete: 'clair', objet: 'bloc', fondPage: true, decor: 'coin' }),
  lettre('ecrin', 'Écrin', c('#3E3A4F', '#B48EAD', '#EADCE8', '#FAF6FA'), { entete: 'centre', objet: 'pilule', decor: 'bulles', monogramme: true }),
  lettre('courrier', 'Courrier', c('#22262E', '#5E6AD2', '#DADDF5', '#F4F5FB'), { entete: 'texte', objet: 'barre', bandes: 'double', destGauche: true }),
  lettre('parchemin', 'Parchemin', c('#4B3B2A', '#C2A27A', '#EDE3D4', '#FBF8F3'), { entete: 'aucun', objet: 'double', police: 'serif', fondPage: true, decor: 'filets' }),
  lettre('velin', 'Vélin', c('#2B2B2B', '#A3B18A', '#E5EADB', '#FAFAF7'), { entete: 'clair', objet: 'souligne', police: 'serif', signature: 'gauche' }),
  lettre('cachet', 'Cachet', c('#1A1A1D', '#FF4F5A', '#FFD0D3', '#F7F7F8'), { entete: 'bande', objet: 'bloc', decor: 'points' }),
  lettre('signet', 'Signet', c('#064E52', '#14B8A6', '#C7F0EA', '#EEFBF8'), { entete: 'gauche', objet: 'pilule', destGauche: true, filigrane: 'metier' }),
  lettre('marge', 'Marge', c('#3A2A05', '#F2B705', '#FBE7A6', '#FFFAEB'), { entete: 'texte', objet: 'simple', bandes: 'simple' }),
  lettre('feuillet', 'Feuillet', c('#123B36', '#2BB596', '#CFF2E8', '#F0FBF8'), { entete: 'centre', objet: 'souligne', decor: 'anneaux' }),
  lettre('paraphe', 'Paraphe', c('#3B1F4A', '#F4845F', '#F9D5C6', '#FFF5F0'), { entete: 'bande', objet: 'pilule', decor: 'cercles' }),
  lettre('billet', 'Billet', c('#2D3436', '#636E72', '#DFE4E6', '#F5F7F8'), { entete: 'aucun', objet: 'simple', destGauche: true, signature: 'gauche' }),
  lettre('recto', 'Recto', c('#0A2540', '#00A3FF', '#CCEBFF', '#EEF8FF'), { entete: 'clair', objet: 'barre', decor: 'coin', monogramme: true }),
  lettre('verso', 'Verso', c('#2F3E2E', '#8A9A5B', '#E3E8D3', '#F6F8EF'), { entete: 'gauche', objet: 'double', police: 'serif', destGauche: true }),
  lettre('lettrine', 'Lettrine', c('#3D2C4E', '#E07A5F', '#F4D3C9', '#FCF3EF'), { entete: 'texte', objet: 'pilule', police: 'serif', filigrane: 'initiales', monogramme: true }),
  lettre('calame', 'Calame', c('#102A43', '#F0B429', '#FCE9B8', '#FFFBEA'), { entete: 'bande', objet: 'barre', biseau: true, bandes: 'simple' }),
  lettre('epistole', 'Épistole', c('#1B263B', '#E0A458', '#F4E1C1', '#FCF8F0'), { entete: 'centre', objet: 'bloc', fondPage: true, decor: 'filets' }),
];
