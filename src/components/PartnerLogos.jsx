import { partenaires as exemples } from '../data/mock.js';
import { asset } from '../config.js';
import { api } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import Icon from './Icon.jsx';

// Logos des centres de formation partenaires.
// `compact` : petites pastilles rondes et discrètes (page de connexion) ;
//             le nom n'apparaît qu'au survol et pour les lecteurs d'écran.
// sinon     : grands emplacements avec le nom (section Partenariats de l'accueil).
// `onDark`  : sur fond bleu nuit, logos passés en blanc.
export default function PartnerLogos({ compact = false, onDark = false, label = 'Centres de formation partenaires' }) {
  // Liste gérée par l'administrateur (Contenus › Partenaires) ; exemples tant qu'elle charge.
  const { data } = useAsync(api.partenaires);
  const partenaires = data || exemples;
  if (!compact) return <DefilementLogos partenaires={partenaires} label={label} />;
  const cls = ['partner-logos', compact && 'partner-logos--compact', onDark && 'partner-logos--on-dark'].filter(Boolean).join(' ');
  return (
    <ul className={cls} aria-label={label}>
      {partenaires.map((p) => {
        const visuel = p.logo ? (
          <img src={asset(p.logo)} alt={compact ? '' : p.nom} loading="lazy" />
        ) : (
          <Icon name="cap" size={compact ? 16 : 22} />
        );
        const contenu = compact ? (
          <>
            {visuel}
            <span className="sr-only">{p.nom}</span>
          </>
        ) : (
          <>
            {visuel}
            {!p.logo && <span>{p.nom}</span>}
          </>
        );
        return (
          <li key={p.nom} className={`partner-slot${p.logo ? ' partner-slot--logo' : ''}`} title={compact ? p.nom : undefined}>
            {p.site ? <a href={p.site} target="_blank" rel="noreferrer">{contenu}</a> : contenu}
          </li>
        );
      })}
    </ul>
  );
}

// Accueil : les logos défilent en continu, en gris, et reprennent leurs couleurs au survol.
// Les emplacements d'exemple « [Partenaire 1] » ne sont pas affichés : à leur place,
// une invitation « Votre centre ici » entre les logos.
function DefilementLogos({ partenaires, label }) {
  const vrais = partenaires.filter((p) => p.logo || (p.nom && !p.nom.startsWith('[')));
  const motif = [...vrais.map((p) => ({ ...p, type: 'partenaire' })), { nom: 'Votre centre ici', type: 'invitation' }];
  // Assez d'éléments pour remplir la largeur, puis la même suite une seconde fois pour une boucle sans à-coup.
  const tour = [];
  while (tour.length < 8) tour.push(...motif);
  const element = (p, i, cache) => {
    if (p.type === 'invitation') {
      return <li key={`i${i}`} className="defile-logos__invite" aria-hidden={cache || undefined}><Icon name="plus" size={16} />{p.nom}</li>;
    }
    const visuel = p.logo ? <img src={asset(p.logo)} alt={cache ? '' : p.nom} loading="lazy" /> : <span className="defile-logos__nom">{p.nom}</span>;
    return (
      <li key={`p${i}`} className="defile-logos__logo" title={p.nom} aria-hidden={cache || undefined}>
        {p.site && !cache ? <a href={p.site} target="_blank" rel="noreferrer">{visuel}</a> : visuel}
      </li>
    );
  };
  return (
    <div className="defile-logos" aria-label={label} role="region">
      <ul className="defile-logos__rail">
        {tour.map((p, i) => element(p, i, i >= motif.length))}
        {tour.map((p, i) => element(p, i + tour.length, true))}
      </ul>
    </div>
  );
}
