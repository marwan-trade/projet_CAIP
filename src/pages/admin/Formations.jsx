import { useState } from 'react';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Badge, Button, Card, ErreurChargement, Field, Notice, PageHeader, PageSkeleton } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { depuis, periode } from '../../format.js';
import { STATUT_FORMATION } from '../centre/TableauCentre.jsx';

function Modes({ f }) {
  return (
    <div className="row" style={{ '--gap': '8px', fontSize: 13 }}>
      <span className="mode-pastille"><Icon name="building" size={15} className="text-electric" />
        {f.auCentre ? (f.prochaineSession ? `Au centre : ${periode(f.prochaineSession.debut, f.prochaineSession.fin)}, ${f.prochaineSession.places} places` : 'Au centre : aucune session') : 'Au centre : non proposée'}
      </span>
      <span className="mode-pastille"><Icon name="video" size={15} className="text-electric" />
        {f.enLigne ? `En ligne : ${f.nbLecons} leçon${f.nbLecons > 1 ? 's' : ''}, vidéos à venir` : 'En ligne : non proposée'}
      </span>
    </div>
  );
}

function AValider({ f, recharger }) {
  const [motif, setMotif] = useState('');
  const [corriger, setCorriger] = useState(false);
  const [erreur, setErreur] = useState('');
  const decider = async (decision) => {
    setErreur('');
    try {
      await api.decisionFormation(f.id, decision, motif);
      await recharger();
    } catch (e) {
      setErreur(e.champs?.motif || e.message);
    }
  };
  return (
    <li className="a-valider">
      <div className="stack" style={{ '--gap': '6px', flex: '1 1 320px', minWidth: 0 }}>
        <strong>{f.titre}</strong>
        <span className="muted" style={{ fontSize: 13 }}>{f.centre.nom} · {f.secteur} · modifiée {depuis(f.modifieLe)}</span>
        <Modes f={f} />
        {f.description && <p className="muted" style={{ fontSize: 13, margin: 0 }}>{f.description}</p>}
        {corriger && (
          <Field as="textarea" rows={2} label="Ce qu’il faut corriger" value={motif} onChange={(e) => setMotif(e.target.value)} error={erreur} />
        )}
        {!corriger && erreur && <span className="field__hint field__hint--error">{erreur}</span>}
      </div>
      <div className="row" style={{ '--gap': '8px' }}>
        {corriger ? (
          <>
            <Button variant="secondary" onClick={() => setCorriger(false)}>Annuler</Button>
            <Button variant="danger" onClick={() => decider('corriger')}>Envoyer la demande</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setCorriger(true)}>Demander une correction</Button>
            <Button icon="check" onClick={() => decider('publier')}>Publier</Button>
          </>
        )}
      </div>
    </li>
  );
}

function NouveauCentre({ recharger }) {
  const [erreurs, setErreurs] = useState({});
  const [cree, setCree] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const onSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));
    setEnvoi(true);
    setErreurs({});
    try {
      const r = await api.creerCentre(d);
      setCree({ email: d.email, mdp: r.motDePasseProvisoire });
      form.reset();
      await recharger();
    } catch (err) {
      setErreurs({ ...err.champs, global: Object.keys(err.champs || {}).length ? '' : err.message });
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Card as="form" id="nouveau-centre" onSubmit={onSubmit} noValidate style={{ flex: '1 1 300px', alignSelf: 'flex-start' }}>
      <h2 className="card__title">Nouveau compte centre</h2>
      <Field label="Nom du centre" name="nom" error={erreurs.nom} hint="Si le centre est déjà dans la liste des partenaires, écrivez exactement le même nom." />
      <Field label="E-mail du responsable" name="email" type="email" error={erreurs.email} />
      <Field label="Site web (facultatif)" name="site" placeholder="https://" error={erreurs.site} />
      {erreurs.global && <Notice tone="danger" icon="alert">{erreurs.global}</Notice>}
      {cree && (
        <Notice tone="success" icon="lock" title="Compte créé">
          Transmettez ce mot de passe provisoire à {cree.email} : <code className="code">{cree.mdp}</code>. Il ne sera plus affiché.
        </Notice>
      )}
      <Button type="submit" icon="plus" disabled={envoi}>Créer le compte</Button>
      <span className="muted" style={{ fontSize: 12 }}>Le logo se gère dans Contenus › Partenaires.</span>
    </Card>
  );
}

export default function Formations() {
  const { data, loading, error, recharger } = useAsync(api.adminFormations);
  if (error && !data) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !data) return <PageSkeleton />;
  const { kpis, formations, centres } = data;
  const aValider = formations.filter((f) => f.statut === 'en_attente');
  const autres = formations.filter((f) => f.statut !== 'en_attente');

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Formations"
        subtitle="Chaque formation d’un centre se suit au centre, en ligne, ou les deux. Vous validez avant publication et gérez les comptes des centres."
        actions={<Button href="#nouveau-centre" icon="plus">Créer un compte centre</Button>}
      />

      <div className="grid-auto kpis" style={{ '--min': '190px' }}>
        <Card className={`kpi${kpis.aValider ? ' kpi--alert' : ''}`}><span className="kpi__label">À valider</span><strong className="kpi__value">{kpis.aValider}</strong><span className="kpi__sub">avant publication</span></Card>
        <Card className="kpi"><span className="kpi__label">Formations publiées</span><strong className="kpi__value">{kpis.publiees}</strong><span className="kpi__sub">visibles des candidats</span></Card>
        <Card className="kpi"><span className="kpi__label">Inscriptions au centre</span><strong className="kpi__value">{kpis.inscriptionsMois}</strong><span className="kpi__sub">ce mois-ci</span></Card>
        <Card className="kpi"><span className="kpi__label">Apprenants en ligne</span><strong className="kpi__value">{kpis.apprenantsMois}</strong><span className="kpi__sub">ce mois-ci</span></Card>
      </div>

      <Card className="rise">
        <h2 className="card__title">En attente de validation</h2>
        {aValider.length === 0 ? <p className="muted">Rien à valider pour le moment.</p> : (
          <ul className="admin-list">{aValider.map((f) => <AValider key={f.id} f={f} recharger={recharger} />)}</ul>
        )}
      </Card>

      <Card className="rise">
        <h2 className="card__title">Toutes les formations</h2>
        {autres.length === 0 ? <p className="muted">Aucune formation.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Formation</th><th scope="col">Centre</th><th scope="col">Au centre</th><th scope="col">En ligne</th><th scope="col">Statut</th></tr></thead>
              <tbody>
                {autres.map((f) => {
                  const [label, tone] = STATUT_FORMATION[f.statut];
                  return (
                    <tr key={f.id}>
                      <td><strong>{f.titre}</strong><br /><span className="muted" style={{ fontSize: 13 }}>{f.secteur}</span></td>
                      <td>{f.centre.nom}</td>
                      <td>{!f.auCentre ? <span className="muted">—</span> : f.prochaineSession ? `${periode(f.prochaineSession.debut, f.prochaineSession.fin)} · ${f.prochaineSession.confirmes} / ${f.prochaineSession.places}` : <span className="muted">Aucune session</span>}</td>
                      <td>{!f.enLigne ? <span className="muted">—</span> : `${f.nbLecons} leçon${f.nbLecons > 1 ? 's' : ''} · ${f.apprenants} apprenant${f.apprenants > 1 ? 's' : ''}`}</td>
                      <td>
                        <Badge tone={tone}>{label}</Badge>
                        {f.statut === 'publiee' && (
                          <button type="button" className="lien-discret" onClick={async () => { const m = window.prompt('Pourquoi retirer cette formation ? (le centre verra ce message)'); if (m !== null) { await api.decisionFormation(f.id, 'retirer', m); recharger(); } }}>Retirer</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="split">
        <Card style={{ flex: '2 1 460px' }}>
          <h2 className="card__title">Centres partenaires</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Centre</th><th scope="col">Compte</th><th scope="col">Formations</th></tr></thead>
              <tbody>
                {centres.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.nom}</strong><br /><span className="muted" style={{ fontSize: 12 }}>{c.email || 'Pas encore de compte'}</span></td>
                    <td>{c.compte === 'actif' ? <Badge tone="success">Actif</Badge> : c.compte === 'desactive' ? <Badge tone="neutral">Désactivé</Badge> : <Badge tone="neutral">Aucun compte</Badge>}</td>
                    <td>{c.formations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <NouveauCentre recharger={recharger} />
      </div>
    </>
  );
}
