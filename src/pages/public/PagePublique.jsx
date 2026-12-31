import { Link, useLocation } from 'react-router-dom';
import { SiteHeader, SiteFooter } from './Accueil.jsx';
import { Button } from '../../components/ui.jsx';
import ApercuCv from '../../components/ApercuCv.jsx';
import { pageParChemin, PAGES_METIERS } from '../../data/pages-publiques.js';
import { MODELES_CV, nouveauCV } from '../../cv/catalogue.js';
import NotFound from './NotFound.jsx';

// Pages publiques (modèles par métier, conseils) : même texte que celui lu par Google.
export default function PagePublique() {
  const { pathname } = useLocation();
  const p = pageParChemin(pathname);
  if (!p) return <NotFound />;
  const metier = PAGES_METIERS.find((m) => pathname === `/modeles-cv/${m.slug}`);
  const apercus = metier ? MODELES_CV.filter((d) => d.metier === metier.cle).slice(0, 4) : [];

  return (
    <div className="landing">
      <SiteHeader ailleurs />
      <main id="contenu" className="container page-publique">
        {p.fil && (
          <nav className="page-publique__fil" aria-label="Fil d’Ariane">
            {p.fil.map(([nom, chemin], i) => (
              <span key={chemin + i}>{i > 0 && ' › '}{i < p.fil.length - 1 ? <Link to={chemin}>{nom}</Link> : nom}</span>
            ))}
          </nav>
        )}
        <h1>{p.h1}</h1>
        <p className="page-publique__intro">{p.intro}</p>
        {p.cta && <Button to={p.cta.chemin} size="lg">{p.cta.libelle}</Button>}

        {apercus.length > 0 && (
          <div className="page-publique__apercus">
            {apercus.map((d) => (
              <figure key={d.id}>
                <ApercuCv donnees={nouveauCV(d.metier, {})} design={d} label={`Modèle de CV ${metier.nom} « ${d.nom} »`} />
                <figcaption>{d.nom}</figcaption>
              </figure>
            ))}
          </div>
        )}

        {p.sections.map((s) => (
          <section key={s.titre} className="page-publique__section">
            <h2>{s.titre}</h2>
            {s.texte && <p>{s.texte}</p>}
            {s.liste && (
              <ul>
                {s.liste.map((x) => (Array.isArray(x)
                  ? <li key={x[0]}><strong>{x[0]}</strong> — {x[1]}</li>
                  : <li key={x}>{x}</li>))}
              </ul>
            )}
            {s.liens && (
              <ul className="page-publique__liens">
                {s.liens.map(([libelle, chemin]) => <li key={chemin}><Link to={chemin}>{libelle}</Link></li>)}
              </ul>
            )}
          </section>
        ))}

        {p.cta && (
          <div className="page-publique__fin">
            <Button to={p.cta.chemin} size="lg">{p.cta.libelle}</Button>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
