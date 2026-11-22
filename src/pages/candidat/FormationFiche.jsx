import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Badge, Button, Card, Checkbox, ErreurChargement, Field, Notice, PageSkeleton } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { periode } from '../../format.js';
import { LogoCentre } from './Formations.jsx';

const ETAT = { demandee: ['En attente du centre', 'warn'], confirmee: ['Inscription confirmée', 'success'] };

function AuCentre({ f, onChange }) {
  const [sessionId, setSessionId] = useState(f.inscription?.sessionId || f.sessions.find((s) => s.restantes > 0)?.id || null);
  const [message, setMessage] = useState('');
  const [partage, setPartage] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  if (f.inscription) {
    const s = f.sessions.find((x) => x.id === f.inscription.sessionId);
    const [label, tone] = ETAT[f.inscription.statut] || [f.inscription.statut, 'neutral'];
    const annuler = async () => {
      setEnvoi(true);
      try {
        await api.annulerInscription(f.inscription.id);
        await onChange();
      } catch (e) {
        setErreur(e.message);
      } finally {
        setEnvoi(false);
      }
    };
    return (
      <div role="status" className="stack" style={{ '--gap': '10px' }}>
        <Badge tone={f.inscription.termine ? 'success' : tone}>{f.inscription.termine ? 'Formation terminée · attestation' : label}</Badge>
        {s && <strong>Session du {periode(s.debut, s.fin)}{s.horaires ? ` · ${s.horaires}` : ''}</strong>}
        {s && <span className="muted">{s.lieu}</span>}
        <span className="muted" style={{ fontSize: 14 }}>
          {f.inscription.statut === 'demandee' ? 'Le centre confirme sous 48 h. Vous verrez sa réponse ici et dans « Mes formations ».' : 'Présentez-vous au centre à la date prévue.'}
        </span>
        {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}
        {!f.inscription.termine && <Button variant="secondary" onClick={annuler} disabled={envoi}>Annuler mon inscription</Button>}
      </div>
    );
  }

  if (f.sessions.length === 0) {
    return <p className="muted">Aucune session n’est prévue pour le moment. Revenez bientôt{f.enLigne ? ', ou suivez-la en ligne dès maintenant' : ''}.</p>;
  }

  const envoyer = async () => {
    setEnvoi(true);
    setErreur('');
    try {
      await api.sInscrire(f.id, { sessionId, message, partage });
      await onChange();
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  };

  return (
    <div className="stack" style={{ '--gap': '12px' }}>
      <fieldset className="sessions-liste">
        <legend className="field__label">Choisissez une session</legend>
        {f.sessions.map((s) => (
          <label key={s.id} className={`session-option${sessionId === s.id ? ' is-selected' : ''}${s.restantes <= 0 ? ' is-off' : ''}`}>
            <input type="radio" name="session" checked={sessionId === s.id} disabled={s.restantes <= 0} onChange={() => setSessionId(s.id)} />
            <span className="stack" style={{ '--gap': '2px' }}>
              <strong>{periode(s.debut, s.fin)}{s.horaires ? ` · ${s.horaires}` : ''}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{s.lieu} · {s.restantes > 0 ? `${s.restantes} places restantes` : 'Complet'}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <Field as="textarea" rows={3} label="Un mot pour le centre (facultatif)" placeholder="Ex. je vise un poste d’assistante comptable." value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} />
      <Checkbox checked={partage} onChange={(e) => setPartage(e.target.checked)} label="Je partage mon nom, mon e-mail et mon téléphone avec le centre pour cette inscription." />
      {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}
      <Button size="lg" block onClick={envoyer} disabled={envoi || !sessionId || !partage}>{envoi ? 'Envoi…' : 'Demander mon inscription au centre'}</Button>
      <span className="muted" style={{ fontSize: 12 }}>Le centre confirme sous 48 h.</span>
    </div>
  );
}

function EnLigne({ f }) {
  const navigate = useNavigate();
  const [envoi, setEnvoi] = useState(false);
  const vues = f.lecons.filter((l) => l.vue).length;
  if (f.lecons.length === 0) return <p className="muted">Le centre prépare la version en ligne : elle sera bientôt disponible.</p>;
  const commencer = async () => {
    setEnvoi(true);
    await api.commencerEnLigne(f.id).catch(() => {});
    navigate(`/app/formation/${f.id}/en-ligne`);
  };
  return (
    <div className="stack" style={{ '--gap': '12px' }}>
      <ul className="checklist">
        <li><Icon name="check" size={18} stroke={2.5} />Commencez tout de suite, sans inscription</li>
        <li><Icon name="clock" size={18} />{f.lecons.length} leçons{f.lecons.some((l) => l.duree) ? ` · ${f.lecons.reduce((t, l) => t + (l.duree || 0), 0)} min` : ''}, à votre rythme</li>
        <li><Icon name="award" size={18} />Toutes les leçons suivies : même attestation qu’au centre</li>
      </ul>
      {f.enLigne_commence && <span className="muted">Vous avez suivi {vues} leçon{vues > 1 ? 's' : ''} sur {f.lecons.length}.</span>}
      <Button size="lg" block icon="play" onClick={commencer} disabled={envoi}>
        {f.enLigne_termine ? 'Revoir le cours' : f.enLigne_commence ? 'Reprendre le cours' : 'Commencer le cours en ligne'}
      </Button>
    </div>
  );
}

export default function FormationFiche() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: f, loading, error, recharger } = useAsync(() => api.formation(id), [id]);

  if (error && !f) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !f) return <PageSkeleton />;

  const deux = f.auCentre && f.enLigne;
  const demande = params.get('mode');
  const mode = !deux ? (f.auCentre ? 'centre' : 'en-ligne') : demande === 'en-ligne' ? 'en-ligne' : 'centre';
  const choisir = (m) => setParams({ mode: m }, { replace: true });
  const prochaine = f.sessions[0];

  return (
    <>
      <Link to="/app/formation" className="link-back"><Icon name="chevLeft" size={18} />Toutes les formations</Link>
      <div className="split">
        <div className="stack" style={{ flex: '2 1 480px' }}>
          <Card className="rise">
            <div className="row" style={{ '--gap': '6px' }}>
              <Badge tone="success">Gratuit</Badge>
              <Badge tone="info">{deux ? 'Au centre ou en ligne' : f.auCentre ? 'Au centre' : 'En ligne'}</Badge>
              <Badge tone="neutral">{f.secteur}</Badge>
            </div>
            <h1 className="formation-titre">{f.titre}</h1>
            {f.description && <p className="formation-texte">{f.description}</p>}
            {deux && <p className="muted" style={{ fontSize: 14 }}>Le contenu et l’attestation sont les mêmes, au centre ou en ligne.</p>}
            {f.competences.length > 0 && (
              <>
                <h2 className="card__label">Ce que vous saurez faire</h2>
                <ul className="checklist checklist--success">
                  {f.competences.map((c) => <li key={c}><Icon name="check" size={18} stroke={2.5} />{c}</li>)}
                </ul>
              </>
            )}
            {f.prerequis && (
              <>
                <h2 className="card__label">Prérequis</h2>
                <p className="muted">{f.prerequis}</p>
              </>
            )}
          </Card>
          <Card className="row" style={{ '--gap': '16px' }}>
            <LogoCentre centre={f.centre} taille={64} />
            <div className="stack" style={{ '--gap': '4px', flex: '1 1 220px' }}>
              <strong>{f.centre.nom}</strong>
              <span className="muted" style={{ fontSize: 14 }}>Centre partenaire vérifié par CAIP</span>
            </div>
            {f.site && <Button variant="secondary" icon="external" href={f.site} target="_blank" rel="noreferrer">Site du centre</Button>}
          </Card>
        </div>

        <div className="stack" style={{ flex: '1 1 320px' }}>
          <Card className="rise" style={{ '--i': 1 }}>
            <h2 id="choix-mode" className="card__title">{deux ? 'Comment voulez-vous la suivre ?' : f.auCentre ? 'S’inscrire au centre' : 'Suivre en ligne'}</h2>
            {deux && (
              <div role="radiogroup" aria-labelledby="choix-mode" className="choix-modes">
                <button type="button" role="radio" aria-checked={mode === 'centre'} className={`choix-mode choix-mode--centre${mode === 'centre' ? ' is-selected' : ''}`} onClick={() => choisir('centre')}>
                  <span className="choix-mode__titre"><Icon name="building" size={18} />Au centre</span>
                  <span className="choix-mode__detail">{prochaine ? `${periode(prochaine.debut, prochaine.fin)} · ${prochaine.lieu}` : 'Session à venir'}</span>
                </button>
                <button type="button" role="radio" aria-checked={mode === 'en-ligne'} className={`choix-mode choix-mode--ligne${mode === 'en-ligne' ? ' is-selected' : ''}`} onClick={() => choisir('en-ligne')}>
                  <span className="choix-mode__titre"><Icon name="video" size={18} />En ligne</span>
                  <span className="choix-mode__detail">{f.lecons.length ? `${f.lecons.length} leçons, à votre rythme` : 'Bientôt disponible'}</span>
                </button>
              </div>
            )}
            {mode === 'centre' ? <AuCentre f={f} onChange={recharger} /> : <EnLigne f={f} />}
          </Card>
          {deux && (
            <Card className="row" style={{ '--gap': '10px', flexWrap: 'nowrap', fontSize: 14 }}>
              <Icon name="shuffle" size={20} className="text-electric" />
              <span>Vous pouvez changer d’avis : commencer en ligne puis rejoindre une session au centre, ou l’inverse. Votre progression est gardée.</span>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
