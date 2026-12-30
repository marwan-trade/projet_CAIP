import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { documentHtml } from '../cv/rendu-html.js';
import { A4 } from '../cv/mise-en-page.js';

const PX = 96 / 72; // 1 pt = 1,333 px
const LARGEUR_PAGE = A4.largeur * PX;

// Aperçu d'un CV ou d'une lettre, réduit à la largeur disponible.
// Le HTML vient du moteur de mise en page, qui échappe tout texte saisi.
// Avec onChamp, chaque texte devient cliquable : onChamp(chemins, élément).
export default function ApercuCv({ donnees, design, palette = null, surligner = false, largeur, pageEntiere = false, className = '', label, onChamp, selection }) {
  const boite = useRef(null);
  const page = useRef(null);
  const [l, setL] = useState(largeur || 0);
  const [h, setH] = useState(A4.hauteur * PX);
  // Dans une longue galerie, la page n'est dessinée qu'à l'approche de l'écran.
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
  useLayoutEffect(() => {
    if (visible || !boite.current) return undefined;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVisible(true); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(boite.current);
    return () => io.disconnect();
  }, [visible]);
  const editable = !!onChamp;
  const html = useMemo(() => (design && visible ? documentHtml(donnees, design, palette, { surligner, editable }) : ''), [donnees, design, palette, surligner, visible, editable]);

  useLayoutEffect(() => {
    if (largeur) { setL(largeur); return undefined; }
    const el = boite.current;
    if (!el) return undefined;
    const maj = () => setL(el.clientWidth);
    maj();
    const ro = new ResizeObserver(maj);
    ro.observe(el);
    return () => ro.disconnect();
  }, [largeur]);

  useLayoutEffect(() => {
    if (page.current) setH(page.current.offsetHeight);
  }, [html, l]);

  // Met en évidence le texte en cours de modification.
  useLayoutEffect(() => {
    if (!page.current) return;
    page.current.querySelectorAll('.is-edite').forEach((x) => x.classList.remove('is-edite'));
    if (selection) page.current.querySelectorAll(`[data-champ="${CSS.escape(selection)}"]`).forEach((x) => x.classList.add('is-edite'));
  }, [selection, html]);

  const clic = (e) => {
    const cible = e.target.closest('[data-champ]');
    if (cible) onChamp(cible.dataset.champ.split('|'), cible);
  };

  const echelle = l ? l / LARGEUR_PAGE : 0;
  const hauteurVisible = pageEntiere ? h : A4.hauteur * PX;
  return (
    <div ref={boite} className={`cv-apercu ${editable ? 'cv-apercu--edition' : ''} ${className}`} style={{ width: largeur || '100%', height: echelle ? hauteurVisible * echelle : undefined, aspectRatio: echelle ? undefined : '595 / 842' }} role={editable ? undefined : 'img'} aria-label={label || 'Aperçu du document'}>
      {echelle > 0 && visible && (
        <div
          ref={page}
          className="cv-apercu__page"
          style={{ width: LARGEUR_PAGE, transform: `scale(${echelle})`, pointerEvents: editable ? 'auto' : 'none' }}
          onClick={editable ? clic : undefined}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}
