import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Badge, Button, Card, Checkbox, ErreurChargement, Field, Notice, PageHeader, PageSkeleton, Segmented } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { periode } from '../../format.js';
import { STATUT_FORMATION } from './TableauCentre.jsx';

// ---------- Fiche commune (création et modification) ----------
function Fiche({ f, onSaved }) {
  const navigate = useNavigate();
  const [auCentre, setAuCentre] = useState(f ? f.auCentre : true);
  const [enLigne, setEnLigne] = useState(f ? f.enLigne : true);
  const [erreurs, setErreurs] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [ok, setOk] = useState('');

  const enregistrer = async (e, envoyer) => {
    e?.preventDefault?.();
    const form = document.getElementById('fiche-formation');
    const d = Object.fromEntries(new FormData(form));
    setEnvoi(true);
    setErreurs({});
    setOk('');
    try {
      const corps = { ...d, competences: String(d.competences || '').split('\n'), auCentre, enLigne, envoyer };
      if (f) {
        const r = await api.majFormation(f.id, corps);
        setOk(r.statut === 'en_attente' && f.statut !== 'en_attente' ? 'Formation envoyée à CAIP pour validation.' : 'Modifications enregistrées.');
        await onSaved();
      } else {
        const { id } = await api.creerFormation(corps);
        navigate(`/centre/formations/${id}`, { replace: true });
      }
    } catch (err) {
      setErreurs({ ...err.champs, global: Object.keys(err.champs || {}).length ? '' : err.message });
    } finally {
      setEnvoi(false);
    }
  };

  const publiee = f?.statut === 'publiee';
  return (
    <Card as="form" id="fiche-formation" className="rise" onSubmit={(e) => enregistrer(e, false)} noValidate>
      <h2 className="card__title">Fiche de la formation</h2>
      <span className="muted" style={{ fontSize: 14 }}>Ces informations sont communes aux deux façons de suivre la formation.</span>
      <div className="grid-auto" style={{ '--min': '240px', '--gap': '14px' }}>
        <Field label="Intitulé" name="titre" defaultValue={f?.titre || ''} error={erreurs.titre} maxLength={200} />
        <Field label="Secteur" name="secteur" defaultValue={f?.secteur || ''} placeholder="Ex. Finance · Administration" />
        <Field label="Lien vers votre site (facultatif)" name="site" defaultValue={f?.site || ''} placeholder="https://" error={erreurs.site} />
      </div>
      <Field as="textarea" rows={4} label="Description" name="description" defaultValue={f?.description || ''} hint="Objectifs, public visé, déroulé des séances." />
      <Field as="textarea" rows={3} label="Ce que les candidats sauront faire" name="competences" defaultValue={(f?.competences || []).join('\n')} hint="Une compétence par ligne." />
      <Field label="Prérequis (facultatif)" name="prerequis" defaultValue={f?.prerequis || ''} />
      <fieldset className="modes-fieldset">
        <legend className="field__label">Comment les candidats peuvent la suivre</legend>
        <div className="grid-auto" style={{ '--min': '240px', '--gap': '12px' }}>
          <label className={`mode-case${auCentre ? ' is-on' : ''}`}>
            <input type="checkbox" checked={auCentre} onChange={(e) => setAuCentre(e.target.checked)} />
            <span className="stack" style={{ '--gap': '2px' }}><strong><Icon name="building" size={16} /> Au centre</strong><span className="muted" style={{ fontSize: 13 }}>Sessions en présentiel avec dates, lieu et places</span></span>
          </label>
          <label className={`mode-case${enLigne ? ' is-on' : ''}`}>
            <input type="checkbox" checked={enLigne} onChange={(e) => setEnLigne(e.target.checked)} />
            <span className="stack" style={{ '--gap': '2px' }}><strong><Icon name="video" size={16} /> En ligne</strong><span className="muted" style={{ fontSize: 13 }}>Leçons à suivre à son rythme (vidéos bientôt)</span></span>
          </label>
        </div>
        {erreurs.modes && <span className="field__hint field__hint--error">{erreurs.modes}</span>}
      </fieldset>
      <Notice tone="info" icon="info">Gratuite pour les candidats CAIP. La même attestation est délivrée au centre et en ligne. Une nouvelle formation est vérifiée par CAIP avant d’être visible.</Notice>
      {erreurs.global && <Notice tone="danger" icon="alert">{erreurs.global}</Notice>}
      {ok && <Notice tone="success" icon="check">{ok}</Notice>}
      <div className="row">
        <Button type="submit" variant="secondary" disabled={envoi}>{publiee ? 'Enregistrer' : 'Enregistrer le brouillon'}</Button>
        {!publiee && f?.statut !== 'en_attente' && <Button onClick={(e) => enregistrer(e, true)} disabled={envoi}>Envoyer pour validation</Button>}
      </div>
    </Card>
  );
}

// ---------- Au centre : sessions et inscrits ----------
function AuCentre({ f, recharger }) {
  const [erreurs, setErreurs] = useState({});
  const [info, setInfo] = useState(null);
  const agir = async (fn, message) => {
    setInfo(null);
    try {
      await fn();
      await recharger();
      if (message) setInfo({ tone: 'success', texte: message });
    } catch (e) {
      setInfo({ tone: 'danger', texte: e.message });
    }
  };
  const ajouter = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setErreurs({});
    try {
      await api.ajouterSession(f.id, Object.fromEntries(new FormData(form)));
      form.reset();
      await recharger();
      setInfo({ tone: 'success', texte: 'Session ajoutée.' });
    } catch (err) {
      setErreurs({ ...err.champs, global: Object.keys(err.champs || {}).length ? '' : err.message });
    }
  };

  if (!f.auCentre) return <Card><p className="muted">Cette formation n’est pas proposée au centre. Cochez « Au centre » dans la fiche pour ajouter des sessions.</p></Card>;

  return (
    <>
      {info && <Notice tone={info.tone} icon={info.tone === 'success' ? 'check' : 'alert'}>{info.texte}</Notice>}
      {f.sessions.length === 0 && <Card><p className="muted">Aucune session pour l’instant. Ajoutez la première ci-dessous.</p></Card>}
      {f.sessions.map((s) => {
        const inscrits = f.inscrits.filter((i) => i.sessionId === s.id);
        const passee = s.fin < new Date().toISOString().slice(0, 10);
        return (
          <Card key={s.id} className="rise">
            <div className="card__head">
              <div className="stack" style={{ '--gap': '2px' }}>
                <h2 className="card__title">Session du {periode(s.debut, s.fin)}{s.horaires ? ` · ${s.horaires}` : ''}</h2>
                <span className="muted" style={{ fontSize: 14 }}>{s.lieu} · {s.confirmes} / {s.places} inscrits confirmés{passee ? ' · terminée' : ''}</span>
              </div>
              {inscrits.length === 0 && (
                <Button variant="secondary" icon="trash" onClick={() => window.confirm('Supprimer cette session ?') && agir(() => api.supprimerSession(s.id), 'Session supprimée.')}>Supprimer</Button>
              )}
            </div>
            {inscrits.length === 0 ? (
              <p className="muted">Pas encore d’inscrits.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th scope="col">Stagiaire</th><th scope="col">Inscription</th><th scope="col">Présence</th><th scope="col">Formation terminée</th></tr></thead>
                  <tbody>
                    {inscrits.map((i) => (
                      <tr key={i.id}>
                        <td><strong>{i.nom}</strong><br /><span className="muted" style={{ fontSize: 12 }}>{i.email}{i.telephone ? ` · ${i.telephone}` : ''}</span></td>
                        <td>
                          {i.statut === 'demandee' ? (
                            <span className="row" style={{ '--gap': '6px' }}>
                              <Button variant="secondary" onClick={() => agir(() => api.majInscription(i.id, { statut: 'refusee' }), `${i.nom} : refusée.`)}>Refuser</Button>
                              <Button onClick={() => agir(() => api.majInscription(i.id, { statut: 'confirmee' }), `${i.nom} : confirmée.`)}>Confirmer</Button>
                            </span>
                          ) : <Badge tone="success">Confirmée</Badge>}
                        </td>
                        <td>
                          <label className="sr-only" htmlFor={`presence-${i.id}`}>Présence de {i.nom}</label>
                          <input id={`presence-${i.id}`} className="field__control field__control--sm" defaultValue={i.presence || ''} placeholder="Ex. 4 / 5 séances" disabled={i.statut !== 'confirmee'} onBlur={(e) => e.target.value !== (i.presence || '') && agir(() => api.majInscription(i.id, { presence: e.target.value }))} style={{ maxWidth: 150 }} />
                        </td>
                        <td>
                          <Checkbox checked={i.termine} disabled={i.statut !== 'confirmee'} onChange={(e) => agir(() => api.majInscription(i.id, { termine: e.target.checked }), e.target.checked ? `Attestation ajoutée au parcours de ${i.nom}.` : '')} label={i.termine ? 'Oui · attestation' : 'Terminée'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        );
      })}
      <Card as="form" onSubmit={ajouter} noValidate>
        <h2 className="card__title">Ajouter une session</h2>
        <div className="grid-auto" style={{ '--min': '180px', '--gap': '12px' }}>
          <Field label="Début" name="debut" type="date" error={erreurs.debut} />
          <Field label="Fin" name="fin" type="date" error={erreurs.fin} />
          <Field label="Horaires" name="horaires" placeholder="9 h – 12 h" />
          <Field label="Lieu" name="lieu" placeholder="Adresse du centre" error={erreurs.lieu} />
          <Field label="Places" name="places" type="number" min={1} max={500} defaultValue={15} error={erreurs.places} />
        </div>
        {erreurs.global && <Notice tone="danger" icon="alert">{erreurs.global}</Notice>}
        <div><Button type="submit" icon="plus">Ajouter la session</Button></div>
      </Card>
    </>
  );
}

// ---------- En ligne : leçons (vidéos à venir) ----------
function EnLigne({ f, recharger }) {
  const [erreurs, setErreurs] = useState({});
  const [info, setInfo] = useState('');
  const agir = async (fn) => {
    setInfo('');
    try {
      await fn();
      await recharger();
    } catch (e) {
      setInfo(e.message);
    }
  };
  const ajouter = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setErreurs({});
    try {
      await api.ajouterLecon(f.id, Object.fromEntries(new FormData(form)));
      form.reset();
      await recharger();
    } catch (err) {
      setErreurs({ ...err.champs, global: Object.keys(err.champs || {}).length ? '' : err.message });
    }
  };

  if (!f.enLigne) return <Card><p className="muted">Cette formation n’est pas proposée en ligne. Cochez « En ligne » dans la fiche pour préparer des leçons.</p></Card>;

  return (
    <>
      <div className="grid-auto kpis" style={{ '--min': '190px' }}>
        <Card className="kpi"><span className="kpi__label">Leçons</span><strong className="kpi__value">{f.lecons.length}</strong><span className="kpi__sub">vidéos à ajouter plus tard</span></Card>
        <Card className="kpi"><span className="kpi__label">Ont commencé</span><strong className="kpi__value">{f.enLigneStats.commences}</strong><span className="kpi__sub">candidats</span></Card>
        <Card className="kpi"><span className="kpi__label">Ont terminé</span><strong className="kpi__value">{f.enLigneStats.termines}</strong><span className="kpi__sub">attestations délivrées</span></Card>
      </div>
      <Notice tone="info" icon="video" title="Les vidéos arrivent bientôt">
        Préparez dès maintenant le plan de vos leçons : titre, durée prévue et résumé. L’emplacement de la vidéo est prêt ; vous pourrez l’ajouter quand le dépôt de vidéos sera ouvert. CAIP peut aussi filmer avec vous.
      </Notice>
      {info && <Notice tone="danger" icon="alert">{info}</Notice>}
      <Card>
        <h2 className="card__title">Leçons</h2>
        {f.lecons.length === 0 ? <p className="muted">Aucune leçon pour l’instant.</p> : (
          <ol className="admin-list lecons-centre">
            {f.lecons.map((l, i) => (
              <li key={l.id}>
                <span className="lecon__num">{i + 1}</span>
                <span className="lecon-vignette" aria-hidden="true"><Icon name="video" size={18} /></span>
                <span className="stack" style={{ '--gap': '2px', flex: 1, minWidth: 0 }}>
                  <strong>{l.titre}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>{l.duree ? `${l.duree} min · ` : ''}{l.video ? 'Vidéo en ligne' : 'Vidéo à venir'}</span>
                </span>
                <span className="row" style={{ '--gap': '4px', flexWrap: 'nowrap' }}>
                  <button type="button" className="icon-btn" aria-label={`Monter « ${l.titre} »`} disabled={i === 0} onClick={() => agir(() => api.majLecon(l.id, { deplacer: 'haut' }))}><Icon name="arrowUp" size={18} /></button>
                  <button type="button" className="icon-btn" aria-label={`Descendre « ${l.titre} »`} disabled={i === f.lecons.length - 1} onClick={() => agir(() => api.majLecon(l.id, { deplacer: 'bas' }))}><Icon name="arrowDown" size={18} /></button>
                  <button type="button" className="icon-btn icon-btn--danger" aria-label={`Supprimer « ${l.titre} »`} onClick={() => window.confirm(`Supprimer « ${l.titre} » ?`) && agir(() => api.supprimerLecon(l.id))}><Icon name="trash" size={18} /></button>
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <Card as="form" onSubmit={ajouter} noValidate>
        <h2 className="card__title">Ajouter une leçon</h2>
        <div className="grid-auto" style={{ '--min': '220px', '--gap': '12px' }}>
          <Field label="Titre de la leçon" name="titre" error={erreurs.titre} />
          <Field label="Durée prévue (minutes)" name="duree" type="number" min={1} max={180} />
        </div>
        <Field as="textarea" rows={3} label="Résumé" name="resume" hint="Affiché aux candidats sous la vidéo (et à sa place tant qu’elle n’est pas disponible)." />
        <div className="video-a-venir" aria-hidden="true"><Icon name="upload" size={22} /><span>Dépôt de la vidéo : bientôt disponible</span></div>
        {erreurs.global && <Notice tone="danger" icon="alert">{erreurs.global}</Notice>}
        <div><Button type="submit" icon="plus">Ajouter la leçon</Button></div>
      </Card>
    </>
  );
}

export default function FormationCentre() {
  const { id } = useParams();
  const nouvelle = id === 'nouvelle';
  const [params, setParams] = useSearchParams();
  const { data: f, loading, error, recharger } = useAsync(() => (nouvelle ? Promise.resolve(null) : api.centreFormation(id)), [id]);

  if (nouvelle) {
    return (
      <>
        <Link to="/centre" className="link-back"><Icon name="chevLeft" size={18} />Mes formations</Link>
        <PageHeader eyebrow="Nouvelle formation" title="Proposer une formation" subtitle="Décrivez-la une fois, puis choisissez : au centre, en ligne, ou les deux. Vous ajouterez ensuite les sessions et les leçons." />
        <Fiche f={null} />
      </>
    );
  }
  if (error && !f) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !f) return <PageSkeleton />;

  const onglet = params.get('onglet') || (f.auCentre ? 'centre' : f.enLigne ? 'en-ligne' : 'fiche');
  const [label, tone] = STATUT_FORMATION[f.statut];

  return (
    <>
      <Link to="/centre" className="link-back"><Icon name="chevLeft" size={18} />Mes formations</Link>
      <PageHeader
        eyebrow="Mes formations"
        title={f.titre}
        subtitle={[f.auCentre && 'au centre', f.enLigne && 'en ligne'].filter(Boolean).join(' et ').replace(/^./, (c) => `Proposée ${c}`)}
        actions={<Badge tone={tone}>{label}</Badge>}
      />
      {f.statut === 'a_corriger' && <Notice tone="danger" icon="alert" title="CAIP demande une correction">{f.motif}</Notice>}
      {f.statut === 'en_attente' && <Notice tone="warn" icon="info">CAIP vérifie cette formation. Vous pouvez déjà préparer les sessions et les leçons.</Notice>}
      {f.statut === 'brouillon' && <Notice tone="info" icon="info">Brouillon : envoyez la formation pour validation depuis l’onglet « Fiche » quand elle est prête.</Notice>}
      <Segmented
        label="Partie de la formation"
        value={onglet}
        onChange={(v) => setParams({ onglet: v }, { replace: true })}
        options={[
          { value: 'fiche', label: 'Fiche' },
          { value: 'centre', label: 'Au centre' },
          { value: 'en-ligne', label: 'En ligne' },
        ]}
      />
      {onglet === 'fiche' && <Fiche f={f} onSaved={recharger} />}
      {onglet === 'centre' && <AuCentre f={f} recharger={recharger} />}
      {onglet === 'en-ligne' && <EnLigne f={f} recharger={recharger} />}
    </>
  );
}
