import { Suspense, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { ESPACE, useSession } from '../session.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { Logo } from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import BoutonTheme from '../components/BoutonTheme.jsx';
import { FiletErreur } from '../components/ChargementSur.jsx';
import { Avatar, PageSkeleton } from '../components/ui.jsx';

// Navigation par rôle. `mobile: false` = absent de la barre du bas (5 entrées max).
const NAV = {
  candidat: [
    { to: '/app', end: true, key: 'nav.home', icon: 'home' },
    { to: '/app/modeles', key: 'nav.templates', icon: 'doc' },
    { to: '/app/documents', key: 'nav.myDocs', icon: 'docLines', match: '/app/cv/', mobile: false },
    { to: '/app/analyse/rapport', key: 'nav.analyses', icon: 'chart', match: '/app/analyse' },
    { to: '/app/entretiens', key: 'nav.interviews', icon: 'chat', mobile: false },
    { to: '/app/formation', key: 'nav.training', icon: 'cap' },
    { to: '/app/accompagnement', key: 'nav.advisor', icon: 'user' },
  ],
  conseiller: [
    { to: '/conseiller', end: true, key: 'nav.requests', icon: 'inbox' },
    { to: '/conseiller/messages', key: 'nav.messages', icon: 'chat' },
    { to: '/conseiller/ressources', key: 'nav.resources', icon: 'book' },
  ],
  admin: [
    { to: '/admin', end: true, key: 'nav.indicators', icon: 'chart' },
    { to: '/admin/formations', key: 'nav.trainings', icon: 'cap' },
    { to: '/admin/contenus', key: 'nav.contents', icon: 'doc' },
    { to: '/admin/comptes', key: 'nav.accounts', icon: 'users' },
    { to: '/admin/assignations', key: 'nav.assignments', icon: 'shuffle' },
    { to: '/admin/audit', key: 'nav.audit', icon: 'shield', mobile: false },
  ],
  centre: [
    { to: '/centre', end: true, key: 'nav.myTrainings', icon: 'cap', match: '/centre/formations' },
    { to: '/centre/formations/nouvelle', key: 'nav.newTraining', icon: 'plus' },
  ],
};

// Rôle de la coque → rôle du compte.
const ROLE = { candidat: 'candidat', conseiller: 'conseiller', admin: 'administrateur', centre: 'centre' };
const CARTE = {
  candidat: { sub: 'nav.profile', to: '/app/profil', tone: 'electric', alerte: '/app/accompagnement' },
  conseiller: { sub: 'Conseiller', to: '/conseiller', tone: 'navy', alerte: '/conseiller/messages' },
  admin: { sub: 'Administrateur', to: '/admin', tone: 'ink', alerte: '/admin/assignations' },
  centre: { sub: 'Centre partenaire', to: '/centre', tone: 'navy', alerte: '/centre' },
};

function NavItems({ role, variant }) {
  const { t } = useLang();
  const { pathname } = useLocation();
  const items = NAV[role].filter((i) => variant !== 'bottom' || i.mobile !== false);
  return items.map((i) => (
    <NavLink
      key={i.to}
      to={i.to}
      title={variant === 'side' ? t(i.key) : undefined}
      end={i.end}
      className={({ isActive }) => {
        const active = isActive || (i.match && pathname.startsWith(i.match));
        return `nav-item nav-item--${variant}${active ? ' is-active' : ''}`;
      }}
    >
      <Icon name={i.icon} size={variant === 'bottom' ? 22 : 20} />
      <span className="nav-item__label">{t(i.key)}</span>
    </NavLink>
  ));
}

export default function AppLayout({ role = 'candidat' }) {
  const { t, lang, toggle } = useLang();
  const { utilisateur, deconnecter } = useSession();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  // Menu latéral repliable (ordinateur) : le choix est gardé dans ce navigateur.
  const [replieChoisi, setReplie] = useState(() => {
    try { return localStorage.getItem('caip-menu-replie') === '1'; } catch { return false; }
  });
  // Dans l'éditeur de CV, le menu se replie de lui-même pour laisser la place
  // à la page ; la flèche le rouvre le temps de l'édition.
  const enEditeur = pathname.startsWith('/app/cv/');
  const [ouvertEnEditeur, setOuvertEnEditeur] = useState(false);
  const replie = enEditeur ? !ouvertEnEditeur : replieChoisi;
  const basculerMenu = () => {
    if (enEditeur) { setOuvertEnEditeur((v) => !v); return; }
    setReplie((v) => {
      try { localStorage.setItem('caip-menu-replie', v ? '0' : '1'); } catch { /* navigation privée */ }
      return !v;
    });
  };

  // Accès réservé : sans session, retour à la connexion ; mauvais rôle, retour à son espace.
  if (utilisateur === undefined) return <PageLoader />;
  if (!utilisateur) return <Navigate to={`/connexion?suite=${encodeURIComponent(pathname + search)}`} replace />;
  if (utilisateur.role !== ROLE[role]) return <Navigate to={ESPACE[utilisateur.role]} replace />;

  const carte = CARTE[role];
  const me = { ...carte, initials: utilisateur.initiales, name: utilisateur.nom };
  const sub = me.sub.startsWith('nav.') ? t(me.sub) : utilisateur.superAdmin ? 'Super administrateur' : utilisateur.specialite ? `${me.sub} · ${utilisateur.specialite}` : me.sub;
  const sortir = async () => {
    await deconnecter();
    navigate('/connexion', { replace: true });
  };

  return (
    <div className={`app app--${role}${replie ? ' app--replie' : ''}`}>
      <a href="#contenu" className="skip-link">{t('skip')}</a>

      {/* Ordinateur : barre latérale */}
      <aside className="app-side" aria-label={replie ? 'Menu replié' : undefined}>
        <div className="app-side__haut">
          <Logo to={role === 'candidat' ? '/app' : `/${role}`} label={!replie} />
          <button type="button" className="app-side__plier" onClick={basculerMenu} aria-expanded={!replie} aria-label={replie ? 'Déplier le menu' : 'Replier le menu'} title={replie ? 'Déplier le menu' : 'Replier le menu'}>
            <Icon name={replie ? 'chevRight' : 'chevLeft'} size={18} />
          </button>
        </div>
        <nav aria-label={t('nav.main')} className="app-side__nav">
          <NavItems role={role} variant="side" />
        </nav>
        <div className="app-side__foot">
          <Link to={me.to} className="me-card" title={replie ? `${me.name} · ${sub}` : undefined}>
            <Avatar initials={me.initials} tone={me.tone} size={38} />
            <span className="me-card__text">
              <strong>{me.name}</strong>
              <span>{sub}</span>
            </span>
          </Link>
          <div className="row" style={{ '--gap': '6px' }}>
            <BoutonTheme />
            <button type="button" className="ghost-btn" onClick={toggle} aria-label={t('lang.switch')}>
              <Icon name="globe" size={18} />
              {lang === 'fr' ? 'FR' : 'EN'}
            </button>
            <button type="button" className="ghost-btn" onClick={sortir} title={replie ? t('nav.logout') : undefined} aria-label={t('nav.logout')}>
              <Icon name="logout" size={18} />
              <span className="ghost-btn__label">{t('nav.logout')}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Tablette et mobile : barre du haut */}
      <header className="app-top">
        <div className="app-top__bar">
          <Logo to={role === 'candidat' ? '/app' : `/${role}`} size={34} />
          <div className="row" style={{ '--gap': '8px' }}>
            <BoutonTheme className="icon-btn" taille={20} />
            <button type="button" className="ghost-btn" onClick={toggle} aria-label={t('lang.switch')}>
              {lang === 'fr' ? 'FR' : 'EN'}
            </button>
            <Link to={me.alerte} className="icon-btn" aria-label={t('notifications')}>
              <Icon name="bell" size={20} />
            </Link>
            <button type="button" className="icon-btn" onClick={sortir} aria-label={t('nav.logout')}>
              <Icon name="logout" size={20} />
            </button>
            <Link to={me.to} aria-label={sub}>
              <Avatar initials={me.initials} tone={me.tone} size={40} />
            </Link>
          </div>
        </div>
        <nav aria-label={t('nav.main')} className="app-top__tabs">
          <NavItems role={role} variant="top" />
        </nav>
      </header>

      <main id="contenu" className="app-main" tabIndex={-1}>
        <div className="app-main__inner">
          <FiletErreur key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </FiletErreur>
        </div>
      </main>

      {/* Mobile : barre du bas, sous le pouce */}
      <nav aria-label={t('nav.main')} className="app-bottom">
        <NavItems role={role} variant="bottom" />
      </nav>
    </div>
  );
}
