import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Modal } from './ui.jsx';
import Icon from './Icon.jsx';
import ApercuCv from './ApercuCv.jsx';
import { EXEMPLES_VITRINE, METIERS, VITRINE, designParId } from '../cv/catalogue.js';
import { lettreExemple } from '../cv/exemples-lettres.js';

// Vitrine de l'accueil : CV et lettres en orbite 3D autour du centre.
// On fait tourner l'orbite en la faisant glisser (souris ou doigt) ; le document de face s'agrandit.
const LETTRES_VITRINE = [
  { id: 'gl-encre', metier: 'compta' },
  { id: 'gl-missive', metier: 'logis' },
  { id: 'gl-plume', metier: 'vente' },
];

function documents() {
  const cvs = VITRINE.map((d) => ({ cle: d.id, type: 'CV', design: d, donnees: EXEMPLES_VITRINE[d.metier], nom: d.nom, metier: d.metier, accroche: d.accroche }));
  const lettres = LETTRES_VITRINE.map(({ id, metier }) => {
    const d = designParId(id);
    return d && { cle: id, type: 'Lettre', design: d, donnees: lettreExemple(metier), nom: d.nom, metier, accroche: 'Lettre de motivation assortie, déjà rédigée' };
  }).filter(Boolean);
  // CV, lettre, CV, CV, lettre…
  const out = [];
  cvs.forEach((c, i) => { out.push(c); if (i % 2 === 0 && lettres.length) out.push(lettres.shift()); });
  return out.concat(lettres);
}

const reduit = () => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-reduce-motion'));

export default function VitrineCv() {
  const docs = useMemo(documents, []);
  const n = docs.length;
  const pas = 360 / n;
  const [ouvert, setOuvert] = useState(null);
  const [face, setFace] = useState(0);
  const scene = useRef(null);
  const cartes = useRef([]);
  const etat = useRef({ angle: 0, cible: null, glisse: null, elan: 0, bouge: false });

  // Boucle d'animation : rotation, profondeur et transparence de chaque document
  useEffect(() => {
    let id;
    let avant = performance.now();
    const fixe = reduit();
    const dessiner = (t) => {
      const e = etat.current;
      const dt = Math.min(64, t - avant); avant = t;
      if (e.cible !== null) {
        e.angle += (e.cible - e.angle) * Math.min(1, dt / 160);
        if (Math.abs(e.cible - e.angle) < 0.05) { e.angle = e.cible; e.cible = null; }
      } else if (!e.glisse && Math.abs(e.elan) > 0.002 && !fixe) {
        // élan après avoir lâché, puis arrêt sur le document le plus proche
        e.angle += e.elan * dt;
        e.elan *= Math.pow(0.992, dt);
        if (Math.abs(e.elan) <= 0.002) { e.elan = 0; e.cible = Math.round(e.angle / pas) * pas; }
      } else if (!e.glisse && e.elan && fixe) {
        e.elan = 0; e.cible = Math.round(e.angle / pas) * pas;
      }
      if (scene.current) scene.current.style.setProperty('--angle', `${e.angle}deg`);
      cartes.current.forEach((el, i) => {
        if (!el) return;
        const a = ((i * pas + e.angle) % 360 + 540) % 360 - 180; // -180..180, 0 = de face
        const c = Math.cos((a * Math.PI) / 180);
        el.style.opacity = String(0.25 + 0.75 * Math.max(0, (c + 0.35) / 1.35));
        el.style.zIndex = String(Math.round(100 + c * 100));
        el.classList.toggle('is-face', Math.abs(a) < pas / 2);
      });
      const f = ((Math.round(-e.angle / pas) % n) + n) % n;
      setFace((ancien) => (ancien === f ? ancien : f));
      id = requestAnimationFrame(dessiner);
    };
    id = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(id);
  }, [n, pas]);

  const aller = (sens) => {
    const e = etat.current;
    e.cible = Math.round((e.cible ?? e.angle) / pas) * pas - sens * pas;
  };
  const actif = docs[face];

  return (
    <>
      <div
        className="orbite"
>
        <div
          className="orbite__scene"
          ref={scene}
          style={{ '--n': n }}
          onPointerDown={(ev) => {
            const e = etat.current;
            e.glisse = { x: ev.clientX, angle: e.angle, t: performance.now(), dernierX: ev.clientX };
            e.cible = null; e.elan = 0; e.bouge = false;
          }}
          onPointerMove={(ev) => {
            const e = etat.current;
            if (!e.glisse) return;
            const dx = ev.clientX - e.glisse.x;
            if (Math.abs(dx) > 6 && !e.bouge) { e.bouge = true; ev.currentTarget.setPointerCapture?.(ev.pointerId); }
            if (!e.bouge) return;
            const t = performance.now();
            const largeur = ev.currentTarget.clientWidth || 800;
            const avant = e.angle;
            e.angle = e.glisse.angle + (dx / largeur) * 220;
            const dt = Math.max(1, t - e.glisse.t);
            e.elan = (e.angle - avant) / dt;
            e.glisse.t = t;
          }}
          onPointerUp={() => {
            const e = etat.current;
            if (!e.glisse) return;
            e.glisse = null;
            if (!e.bouge) return;
            if (Math.abs(e.elan) < 0.01) { e.elan = 0; e.cible = Math.round(e.angle / pas) * pas; }
            e.elan = Math.max(-0.6, Math.min(0.6, e.elan));
          }}
          onPointerCancel={() => { etat.current.glisse = null; etat.current.cible = Math.round(etat.current.angle / pas) * pas; }}
        >
          {docs.map((d, i) => (
            <button
              key={d.cle}
              ref={(el) => { cartes.current[i] = el; }}
              type="button"
              className="orbite__carte"
              style={{ '--i': i, '--accent': d.design.couleurs.accent }}
              tabIndex={i === face ? 0 : -1}
              aria-hidden={i === face ? undefined : true}
              onClick={() => (etat.current.bouge ? (etat.current.bouge = false) : i === face ? setOuvert(d) : (etat.current.cible = -i * pas + Math.round(etat.current.angle / 360) * 360))}
              aria-label={`Agrandir ${d.type === 'CV' ? 'le CV' : 'la lettre'} ${d.nom}`}
            >
              <ApercuCv donnees={d.donnees} design={d.design} label={`${d.type} ${d.nom}`} />
              <span className="orbite__type">{d.type}</span>
            </button>
          ))}
        </div>
        <div className="orbite__barre">
          <button type="button" className="orbite__fleche" onClick={() => aller(-1)} aria-label="Document précédent"><Icon name="chevLeft" size={20} /></button>
          <div className="orbite__infos" aria-live="polite" aria-atomic="true">
            <strong>{actif.nom}</strong>
            <span className="orbite__metier">{actif.type === 'CV' ? 'CV' : 'Lettre de motivation'} · {METIERS[actif.metier].nom}</span>
            <span className="muted orbite__accroche">{actif.accroche}</span>
          </div>
          <button type="button" className="orbite__fleche" onClick={() => aller(1)} aria-label="Document suivant"><Icon name="chevRight" size={20} /></button>
        </div>
        <div className="orbite__actions">
          <Button variant="secondary" size="sm" icon="eye" onClick={() => setOuvert(actif)}>Agrandir</Button>
        </div>
      </div>
      {ouvert && (
        <Modal
          titre={`${ouvert.type === 'CV' ? 'CV' : 'Lettre'} « ${ouvert.nom} » · ${METIERS[ouvert.metier].nom}`}
          onClose={() => setOuvert(null)}
          large
          actions={
            <>
              <Button variant="secondary" onClick={() => setOuvert(null)}>Fermer</Button>
              <Button to="/connexion?mode=inscription" icon="docLines">{ouvert.type === 'CV' ? 'Créer mon CV' : 'Créer ma lettre'}</Button>
            </>
          }
        >
          <div className="vitrine-agrandi">
            <ApercuCv donnees={ouvert.donnees} design={ouvert.design} label={`${ouvert.nom} agrandi`} />
          </div>
          <p className="muted" style={{ textAlign: 'center', margin: '12px 0 0', fontSize: 14 }}>Exemple fictif. Inscrivez-vous pour créer le vôtre et le télécharger en PDF ou en Word.</p>
        </Modal>
      )}
    </>
  );
}
