import { useState } from 'react';
import ApercuCv from './ApercuCv.jsx';
import Icon from './Icon.jsx';
import { EXEMPLES_VITRINE, LETTRES, VITRINE } from '../cv/catalogue.js';
import { lettreExemple } from '../cv/exemples-lettres.js';

// Accueil : à l'arrivée, la page de CV se tourne comme un livre et découvre la lettre.
const CV = VITRINE[0];
const LETTRE = { ...LETTRES[0], id: 'intro-lettre', couleurs: CV.couleurs };
const P = EXEMPLES_VITRINE[CV.metier];
const DONNEES_LETTRE = lettreExemple(CV.metier);

export default function IntroPages() {
  const [tour, setTour] = useState(0);
  return (
    <div className="intro3d" style={{ '--dos': CV.couleurs.fonce, '--or': CV.couleurs.accent }}>
      <div className="intro3d__scene" key={tour}>
        <div className="intro3d__page intro3d__lettre">
          <ApercuCv donnees={DONNEES_LETTRE} design={LETTRE} label="Exemple de lettre de motivation" />
        </div>
        <div className="intro3d__page intro3d__cv">
          <div className="intro3d__face">
            <ApercuCv donnees={P} design={CV} label={`Exemple de CV, modèle ${CV.nom}`} />
          </div>
          <div className="intro3d__face intro3d__dos" aria-hidden="true">
            <span className="intro3d__coche"><Icon name="check" size={22} /></span>
            <strong>CV prêt</strong>
            <span>Modèle {CV.nom}</span>
          </div>
        </div>
        <div className="intro3d__note" aria-hidden="true"><b>87</b><span>/100<br />Excellente</span></div>
      </div>
      <button type="button" className="intro3d__rejouer" onClick={() => setTour((n) => n + 1)}>
        <Icon name="refresh" size={14} /> Rejouer
      </button>
    </div>
  );
}
