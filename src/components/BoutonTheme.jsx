import Icon from './Icon.jsx';

// Bascule clair / sombre. Le choix est gardé dans le navigateur.
export function basculerTheme() {
  const racine = document.documentElement;
  const sombre = racine.getAttribute('data-theme') !== 'sombre';
  if (sombre) racine.setAttribute('data-theme', 'sombre');
  else racine.removeAttribute('data-theme');
  try { localStorage.setItem('caip-theme', sombre ? 'sombre' : 'clair'); } catch { /* navigation privée */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', sombre ? '#0A0F22' : '#071C7A');
}

export default function BoutonTheme({ className = 'ghost-btn', taille = 18 }) {
  return (
    <button type="button" className={`${className} theme-btn`} onClick={basculerTheme} aria-label="Passer en mode clair ou sombre" title="Mode clair / sombre">
      <span className="theme-btn__soleil"><Icon name="moon" size={taille} /></span>
      <span className="theme-btn__lune"><Icon name="sun" size={taille} /></span>
    </button>
  );
}
