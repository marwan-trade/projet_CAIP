import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { asset } from '../../config.js';
import { Badge, Button, Card, Chips, ErreurChargement, PageHeader, PageSkeleton } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { periode } from '../../format.js';

// Logo rond du centre, ou ses initiales.
export function LogoCentre({ centre, taille = 48 }) {
  return (
    <span className="centre-logo" style={{ width: taille, height: taille, flexBasis: taille }}>
      {centre.logo ? <img src={asset(centre.logo)} alt="" /> : <Icon name="building" size={taille / 2.2} />}
    </span>
  );
}

const STATUT_INSCRIPTION = { demandee: ['En attente du centre', 'warn'], confirmee: ['Inscription confirmée', 'success'], refusee: ['Refusée par le centre', 'neutral'] };

function CarteFormation({ f }) {
  const s = f.prochaineSession;
  const centreDispo = f.auCentre && s;
  const ligneDispo = f.enLigne && f.nbLecons > 0;
  return (
    <Card as="article" interactive className="formation-card rise">
      <div className="row" style={{ '--gap': '12px', flexWrap: 'nowrap' }}>
        <LogoCentre centre={f.centre} />
        <div className="stack" style={{ '--gap': '2px', minWidth: 0 }}>
          <span className="muted" style={{ fontSize: 13 }}>{f.centre.nom}</span>
          <span className="formation-card__secteur">{f.secteur}</span>
        </div>
      </div>
      <h2 className="formation-card__titre">
        <Link to={`/app/formation/${f.id}`}>{f.titre}</Link>
      </h2>
      <div className="row" style={{ '--gap': '6px' }}>
        <Badge tone="success">Gratuit</Badge>
        {f.auCentre && f.enLigne && <Badge tone="info">Au centre ou en ligne</Badge>}
      </div>
      <div className="stack formation-card__choix" style={{ '--gap': '8px' }}>
        <span className="eyebrow">Comment voulez-vous la suivre ?</span>
        <div className="choix-modes">
          {f.auCentre && (
            <Link to={`/app/formation/${f.id}?mode=centre`} className={`choix-mode choix-mode--centre${centreDispo ? '' : ' is-off'}`}>
              <span className="choix-mode__titre"><Icon name="building" size={18} />Au centre</span>
              <span className="choix-mode__detail">{centreDispo ? `${periode(s.debut, s.fin)} · ${s.restantes} places` : 'Prochaine session à venir'}</span>
            </Link>
          )}
          {f.enLigne && (
            <Link to={`/app/formation/${f.id}?mode=en-ligne`} className={`choix-mode choix-mode--ligne${ligneDispo ? '' : ' is-off'}`}>
              <span className="choix-mode__titre"><Icon name="video" size={18} />En ligne</span>
              <span className="choix-mode__detail">{ligneDispo ? `${f.nbLecons} leçons, à votre rythme` : 'Bientôt disponible'}</span>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function Formations() {
  const { data, loading, error, recharger } = useAsync(api.formations);
  const inscriptions = useAsync(api.mesInscriptions);
  const [filtre, setFiltre] = useState('Tous');
  const [q, setQ] = useState('');

  const visibles = useMemo(() => {
    if (!data) return [];
    const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return data.formations.filter((f) => {
      if (filtre === 'En ligne' && !(f.enLigne && f.nbLecons > 0)) return false;
      if (filtre === 'Au centre' && !f.auCentre) return false;
      if (!['Tous', 'En ligne', 'Au centre'].includes(filtre) && !f.secteur.includes(filtre)) return false;
      return !q.trim() || norm(`${f.titre} ${f.secteur} ${f.centre.nom}`).includes(norm(q.trim()));
    });
  }, [data, filtre, q]);

  if (error && !data) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !data) return <PageSkeleton />;

  const options = ['Tous', 'Au centre', 'En ligne', ...data.secteurs];
  const mes = inscriptions.data || [];

  return (
    <>
      <PageHeader
        eyebrow="Porte 5 · Formation"
        title="Se former et gagner de l’expérience"
        subtitle="Les formations des centres partenaires se suivent au centre ou en ligne : c’est vous qui choisissez. Toutes gratuites."
        actions={mes.length > 0 && <Button variant="secondary" href="#mes-formations" icon="calendar">Mes formations ({mes.length})</Button>}
      />

      {data.recommandee && (
        <Card tone="night" className="reco-formation rise">
          <span className="reco-formation__icone"><Icon name="award" size={26} /></span>
          <div className="stack" style={{ '--gap': '6px', flex: '1 1 380px' }}>
            <span className="eyebrow eyebrow--light">Recommandé pour votre projet</span>
            <strong className="reco-formation__titre">« {data.recommandee.titre} » · {data.recommandee.centre}</strong>
            <span className="reco-formation__sous">Choisie d’après le secteur et le poste que vous visez.</span>
          </div>
          <Button to={`/app/formation/${data.recommandee.id}`} variant="light">Voir la formation</Button>
        </Card>
      )}

      <div className="row" style={{ '--gap': '10px' }}>
        <label className="search" style={{ flex: '1 1 260px' }}>
          <span className="sr-only">Rechercher une formation</span>
          <Icon name="search" size={18} />
          <input type="search" placeholder="Excel, logistique, accueil…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <Chips label="Filtrer les formations" value={filtre} onChange={setFiltre} options={options} />
      <span className="muted" role="status">{visibles.length} formation{visibles.length > 1 ? 's' : ''}</span>

      {data.formations.length === 0 ? (
        <Card className="empty">
          <Icon name="cap" size={36} />
          <strong>Les premières formations arrivent bientôt.</strong>
          <span className="muted">Nos centres partenaires préparent leurs sessions.</span>
        </Card>
      ) : visibles.length === 0 ? (
        <p className="muted">Aucune formation ne correspond à ce filtre.</p>
      ) : (
        <div className="grid-auto" style={{ '--min': '300px', '--gap': '18px' }}>
          {visibles.map((f) => <CarteFormation key={f.id} f={f} />)}
        </div>
      )}

      {mes.length > 0 && (
        <Card id="mes-formations" className="rise">
          <h2 className="card__title">Mes formations</h2>
          <ul className="admin-list">
            {mes.map((m) => (
              <li key={`${m.mode}-${m.id || m.formationId}`}>
                <Icon name={m.mode === 'centre' ? 'building' : 'video'} size={20} className="text-electric" />
                <span className="stack" style={{ '--gap': '2px', flex: 1, minWidth: 0 }}>
                  <strong>{m.titre}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>
                    {m.centre} · {m.mode === 'centre' ? `au centre, ${periode(m.debut, m.fin)}` : `en ligne, ${m.vues} / ${m.total} leçons`}
                  </span>
                </span>
                {m.termine ? (
                  <Badge tone="success">Terminée · attestation</Badge>
                ) : m.mode === 'centre' ? (
                  <Badge tone={STATUT_INSCRIPTION[m.statut]?.[1] || 'neutral'}>{STATUT_INSCRIPTION[m.statut]?.[0] || m.statut}</Badge>
                ) : (
                  <Link to={`/app/formation/${m.formationId}/en-ligne`} className="link-arrow">Reprendre <Icon name="chevRight" size={16} /></Link>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
