import { Component, lazy } from 'react';

// Après une mise en ligne, une page restée ouverte cherche des fichiers qui ont été
// remplacés : le changement de page échoue et l'écran reste vide. On recharge alors
// la page une fois, pour récupérer la nouvelle version.
const CLE = 'caip-recharge';
function rechargerUneFois() {
  try {
    const derniere = Number(sessionStorage.getItem(CLE) || 0);
    if (Date.now() - derniere < 15000) return false; // déjà rechargé : on n'insiste pas
    sessionStorage.setItem(CLE, String(Date.now()));
  } catch { /* navigation privée */ }
  window.location.reload();
  return true;
}

export function lazySur(charger) {
  return lazy(() => charger().catch((e) => {
    if (rechargerUneFois()) return new Promise(() => {}); // la page se recharge
    throw e;
  }));
}

// Vite signale aussi les fichiers préchargés introuvables.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (ev) => { if (rechargerUneFois()) ev.preventDefault(); });
}

// Filet de sécurité : au lieu d'un écran vide, un message et un bouton.
export class FiletErreur extends Component {
  constructor(props) { super(props); this.state = { erreur: null }; }
  static getDerivedStateFromError(erreur) { return { erreur }; }
  componentDidCatch(erreur) { console.error('[caip]', erreur); }
  render() {
    if (!this.state.erreur) return this.props.children;
    return (
      <div className="not-found" role="alert">
        <h1>La page n’a pas pu s’afficher.</h1>
        <p className="muted">Une nouvelle version de CAIP vient peut-être d’être mise en ligne.</p>
        <button type="button" className="btn btn--primary btn--md" onClick={() => window.location.reload()}>Recharger la page</button>
      </div>
    );
  }
}
