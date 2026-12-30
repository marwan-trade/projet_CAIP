import { useState } from 'react';
import { Button, Modal } from './ui.jsx';
import Icon from './Icon.jsx';
import ApercuCv from './ApercuCv.jsx';
import { EXEMPLES_VITRINE, METIERS, VITRINE } from '../cv/catalogue.js';

// Vitrine de la page d'accueil : six CV très travaillés, exemples fictifs remplis.
export default function VitrineCv() {
  const [ouvert, setOuvert] = useState(null);
  return (
    <>
      <div className="vitrine" role="list">
        {VITRINE.map((d, i) => (
          <article key={d.id} className="vitrine__carte rise" style={{ '--i': i, '--accent': d.couleurs.accent, '--fonce': d.couleurs.fonce }} role="listitem">
            <button type="button" className="vitrine__page" onClick={() => setOuvert(d)} aria-label={`Agrandir le modèle ${d.nom}`}>
              <ApercuCv donnees={EXEMPLES_VITRINE[d.metier]} design={d} label={`Modèle de CV ${d.nom}, ${METIERS[d.metier].nom}`} />
              <span className="vitrine__zoom"><Icon name="eye" size={18} /> Agrandir</span>
            </button>
            <div className="vitrine__infos">
              <div className="vitrine__titre">
                <strong>{d.nom}</strong>
                <span className="vitrine__pastilles" aria-hidden="true">
                  <i style={{ background: d.couleurs.fonce }} /><i style={{ background: d.couleurs.accent }} /><i style={{ background: d.couleurs.doux }} />
                </span>
              </div>
              <span className="vitrine__metier">{METIERS[d.metier].nom}</span>
              <span className="muted vitrine__accroche">{d.accroche}</span>
            </div>
          </article>
        ))}
      </div>
      {ouvert && (
        <Modal
          titre={`CV « ${ouvert.nom} » · ${METIERS[ouvert.metier].nom}`}
          onClose={() => setOuvert(null)}
          large
          actions={
            <>
              <Button variant="secondary" onClick={() => setOuvert(null)}>Fermer</Button>
              <Button to="/connexion?mode=inscription" icon="docLines">Créer mon CV</Button>
            </>
          }
        >
          <div className="vitrine-agrandi">
            <ApercuCv donnees={EXEMPLES_VITRINE[ouvert.metier]} design={ouvert} label={`Modèle ${ouvert.nom} agrandi`} />
          </div>
          <p className="muted" style={{ textAlign: 'center', margin: '12px 0 0', fontSize: 14 }}>Exemple fictif. Inscrivez-vous pour créer le vôtre et le télécharger en PDF ou en Word.</p>
        </Modal>
      )}
    </>
  );
}
