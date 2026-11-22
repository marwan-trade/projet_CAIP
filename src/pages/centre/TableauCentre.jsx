import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Avatar, Badge, Button, Card, ErreurChargement, Notice, PageHeader, PageSkeleton } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { depuis, periode } from '../../format.js';

export const STATUT_FORMATION = {
  brouillon: ['Brouillon', 'neutral'],
  en_attente: ['En attente de validation', 'warn'],
  publiee: ['Publiée', 'success'],
  a_corriger: ['À corriger', 'danger'],
};

function Kpi({ label, valeur, sous, alerte }) {
  return (
    <Card className={`kpi rise${alerte ? ' kpi--alert' : ''}`}>
      <span className="kpi__label">{label}</span>
      <strong className="kpi__value">{valeur}</strong>
      <span className="kpi__sub">{sous}</span>
    </Card>
  );
}

export default function TableauCentre() {
  const { data, loading, error, recharger } = useAsync(api.centreTableau);
  const [info, setInfo] = useState(null);

  if (error && !data) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !data) return <PageSkeleton />;
  const { centre, kpis, formations, demandes } = data;

  const repondre = async (d, statut) => {
    setInfo(null);
    try {
      await api.majInscription(d.id, { statut });
      await recharger();
      setInfo({ tone: 'success', texte: `${d.nom} : inscription ${statut === 'confirmee' ? 'confirmée' : 'refusée'}.` });
    } catch (e) {
      setInfo({ tone: 'danger', texte: e.message });
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Espace centre partenaire"
        title={`Bonjour, ${centre.nom}`}
        subtitle="Chaque formation se propose au centre, en ligne, ou les deux : les candidats choisissent. Vous suivez tout ici."
        actions={<Button to="/centre/formations/nouvelle" icon="plus">Nouvelle formation</Button>}
      />

      <div className="grid-auto kpis" style={{ '--min': '190px' }}>
        <Kpi label="Formations publiées" valeur={kpis.publiees} sous={kpis.enAttente ? `${kpis.enAttente} en attente de validation` : 'validées par CAIP'} />
        <Kpi label="Demandes à traiter" valeur={kpis.demandes} sous="inscriptions au centre, sous 48 h" alerte={kpis.demandes > 0} />
        <Kpi label="Stagiaires au centre" valeur={kpis.stagiaires} sous="inscrits confirmés en cours" />
        <Kpi label="Apprenants en ligne" valeur={kpis.apprenants} sous={`${kpis.attestations} attestation${kpis.attestations > 1 ? 's' : ''} délivrée${kpis.attestations > 1 ? 's' : ''}`} />
      </div>

      {info && <Notice tone={info.tone} icon={info.tone === 'success' ? 'check' : 'alert'}>{info.texte}</Notice>}

      <Card className="rise">
        <div className="card__head">
          <h2 className="card__title">Demandes d’inscription au centre</h2>
          <span className="muted" style={{ fontSize: 13 }}>En ligne, pas de demande : le candidat commence directement.</span>
        </div>
        {demandes.length === 0 ? (
          <p className="muted">Aucune demande en attente.</p>
        ) : (
          <ul className="admin-list">
            {demandes.map((d) => (
              <li key={d.id} style={{ flexWrap: 'wrap' }}>
                <Avatar initials={d.initiales} size={40} />
                <span className="stack" style={{ '--gap': '2px', flex: '1 1 240px', minWidth: 0 }}>
                  <strong>{d.nom}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>{d.formation} · session du {periode(d.debut, d.fin)} · demande {depuis(d.date)}</span>
                  {d.message && <span style={{ fontSize: 13 }}>« {d.message} »</span>}
                  {d.leconsVues > 0 && <span className="text-electric" style={{ fontSize: 12, fontWeight: 600 }}>A déjà suivi {d.leconsVues} leçon{d.leconsVues > 1 ? 's' : ''} en ligne</span>}
                </span>
                <span className="row" style={{ '--gap': '8px' }}>
                  <Button variant="secondary" onClick={() => repondre(d, 'refusee')}>Refuser</Button>
                  <Button onClick={() => repondre(d, 'confirmee')} icon="check">Confirmer</Button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="rise">
        <div className="card__head">
          <h2 className="card__title">Mes formations</h2>
          <span className="muted" style={{ fontSize: 13 }}>Une formation, deux façons de la suivre.</span>
        </div>
        {formations.length === 0 ? (
          <div className="empty">
            <strong>Publiez votre première formation.</strong>
            <span className="muted">Elle sera vérifiée par CAIP avant d’être visible des candidats.</span>
            <Button to="/centre/formations/nouvelle" icon="plus">Nouvelle formation</Button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th scope="col">Formation</th><th scope="col">Au centre</th><th scope="col">En ligne</th><th scope="col"><span className="sr-only">Action</span></th></tr>
              </thead>
              <tbody>
                {formations.map((f) => {
                  const [label, tone] = STATUT_FORMATION[f.statut];
                  return (
                    <tr key={f.id}>
                      <td><strong>{f.titre}</strong><br /><Badge tone={tone}>{label}</Badge></td>
                      <td>
                        {!f.auCentre ? <span className="muted">Non proposée</span> : f.prochaineSession ? (
                          <span className="stack" style={{ '--gap': '2px' }}>
                            <span className="row" style={{ '--gap': '6px' }}><Icon name="building" size={16} className="text-electric" />{periode(f.prochaineSession.debut, f.prochaineSession.fin)}</span>
                            <span className="muted" style={{ fontSize: 13 }}>{f.prochaineSession.confirmes} / {f.prochaineSession.places} inscrits{f.prochaineSession.demandes ? ` · ${f.prochaineSession.demandes} demande${f.prochaineSession.demandes > 1 ? 's' : ''}` : ''}</span>
                          </span>
                        ) : <span className="muted">Aucune session à venir</span>}
                      </td>
                      <td>
                        {!f.enLigne ? <span className="muted">Non proposée</span> : (
                          <span className="stack" style={{ '--gap': '2px' }}>
                            <span className="row" style={{ '--gap': '6px' }}><Icon name="video" size={16} className="text-electric" />{f.nbLecons} leçon{f.nbLecons > 1 ? 's' : ''}</span>
                            <span className="muted" style={{ fontSize: 13 }}>{f.apprenants} apprenant{f.apprenants > 1 ? 's' : ''} · vidéos à venir</span>
                          </span>
                        )}
                      </td>
                      <td className="table__action"><Link to={`/centre/formations/${f.id}`}>Gérer</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
