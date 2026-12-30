// Lecture et écriture de fichiers DOCX (archives ZIP), sans bibliothèque.
//
// - remplacerParagraphes : remplace le texte de certains paragraphes en
//   gardant leur mise en forme (police, couleur, gras, colonnes, ordre).
// - docxSimple : fabrique un DOCX propre à partir de lignes (CV d'exemple).
import { deflateRawSync, inflateRawSync } from 'node:zlib';

// ---------- ZIP ----------
const TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function lireZip(buf) {
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fin = i; break; }
  }
  if (fin < 0) return null;
  const nb = buf.readUInt16LE(fin + 10);
  let p = buf.readUInt32LE(fin + 16);
  const entrees = [];
  for (let k = 0; k < nb; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null;
    const methode = buf.readUInt16LE(p + 10);
    const taille = buf.readUInt32LE(p + 20);
    const lNom = buf.readUInt16LE(p + 28);
    const lExtra = buf.readUInt16LE(p + 30);
    const lCom = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nom = buf.toString('utf8', p + 46, p + 46 + lNom);
    const debut = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const brut = buf.subarray(debut, debut + taille);
    // Limite contre les fichiers piégés (voir extraction.js).
    entrees.push({ nom, data: methode === 0 ? Buffer.from(brut) : inflateRawSync(brut, { maxOutputLength: 40 * 1024 * 1024 }) });
    p += 46 + lNom + lExtra + lCom;
  }
  return entrees;
}

export function ecrireZip(entrees) {
  const locaux = [];
  const centraux = [];
  let offset = 0;
  for (const { nom, data } of entrees) {
    const n = Buffer.from(nom, 'utf8');
    const comp = deflateRawSync(data);
    const crc = crc32(data);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(0x0800, 6); l.writeUInt16LE(8, 8);
    l.writeUInt32LE(0, 10); l.writeUInt32LE(crc, 14); l.writeUInt32LE(comp.length, 18); l.writeUInt32LE(data.length, 22);
    l.writeUInt16LE(n.length, 26); l.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(0, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    locaux.push(l, n, comp);
    centraux.push(c, n);
    offset += 30 + n.length + comp.length;
  }
  const central = Buffer.concat(centraux);
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entrees.length, 8); e.writeUInt16LE(entrees.length, 10);
  e.writeUInt32LE(central.length, 12); e.writeUInt32LE(offset, 16);
  return Buffer.concat([...locaux, central, e]);
}

// ---------- Texte XML ----------
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decoder = (s) => s.replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ENTITES[e]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const encoder = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const normaliser = (s) => String(s).replace(/\s+/g, ' ').trim();

// Texte d'un paragraphe <w:p>, comme le lit l'extraction (tabulations = espace).
function texteParagraphe(xml) {
  return decoder(xml.replace(/<w:tab\/>/g, '<w:t> </w:t>').match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g)?.map((t) => t.replace(/<[^>]+>/g, '')).join('') || '');
}

// Remplace chaque paragraphe dont le texte vaut `avant` par `apres`.
// Le nouveau texte prend la mise en forme du premier morceau du paragraphe.
export function remplacerParagraphes(buf, remplacements) {
  const entrees = lireZip(buf);
  const doc = entrees?.find((e) => e.nom === 'word/document.xml');
  if (!doc) throw new Error('Fichier Word illisible.');
  const restants = new Map(remplacements.map((r) => [normaliser(r.avant), r.apres]));
  const appliques = new Set();
  const xml = doc.data.toString('utf8').replace(/<w:p[ >][\s\S]*?<\/w:p>/g, (p) => {
    const cle = normaliser(texteParagraphe(p));
    if (!restants.has(cle) || appliques.has(cle)) return p;
    let premier = true;
    const nouveau = p.replace(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g, () => {
      if (!premier) return '<w:t></w:t>';
      premier = false;
      return `<w:t xml:space="preserve">${encoder(restants.get(cle))}</w:t>`;
    }).replace(/<w:tab\/>/g, '');
    appliques.add(cle);
    return nouveau;
  });
  doc.data = Buffer.from(xml, 'utf8');
  return { buf: ecrireZip(entrees), appliques: appliques.size };
}

// ---------- DOCX simple (CV et lettres d'exemple) ----------
// Lignes : { t: texte, style: 'nom' | 'titre' | 'rubrique' | 'normal' | 'puce' | 'petit' }
export function docxSimple(lignes, couleur = '0B2A6F') {
  const run = (t, rPr) => `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}<w:t xml:space="preserve">${encoder(t)}</w:t></w:r>`;
  const corps = lignes.map(({ t, style = 'normal' }) => {
    switch (style) {
      case 'nom': return `<w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${run(t, `<w:b/><w:color w:val="${couleur}"/><w:sz w:val="40"/>`)}</w:p>`;
      case 'titre': return `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>${run(t, '<w:color w:val="2563EB"/><w:sz w:val="26"/>')}</w:p>`;
      case 'rubrique': return `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${couleur}"/></w:pBdr><w:spacing w:before="240" w:after="80"/></w:pPr>${run(t.toUpperCase(), `<w:b/><w:color w:val="${couleur}"/><w:sz w:val="22"/>`)}</w:p>`;
      case 'puce': return `<w:p><w:pPr><w:ind w:left="284"/><w:spacing w:after="40"/></w:pPr>${run(t)}</w:p>`;
      case 'petit': return `<w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${run(t, '<w:color w:val="555555"/><w:sz w:val="18"/>')}</w:p>`;
      case 'gras': return `<w:p><w:pPr><w:spacing w:before="80" w:after="20"/></w:pPr>${run(t, '<w:b/>')}</w:p>`;
      default: return `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>${run(t)}</w:p>`;
    }
  }).join('');
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1100" w:bottom="1000" w:left="1100" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  return ecrireZip([
    { nom: '[Content_Types].xml', data: Buffer.from(types) },
    { nom: '_rels/.rels', data: Buffer.from(rels) },
    { nom: 'word/document.xml', data: Buffer.from(document) },
    { nom: 'word/_rels/document.xml.rels', data: Buffer.from(docRels) },
    { nom: 'word/styles.xml', data: Buffer.from(styles) },
  ]);
}
