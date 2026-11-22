import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Button, Card, ErreurChargement, Notice, PageSkeleton, Progress } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';

// Lecteur de la version en ligne. Les vidéos seront ajoutées plus tard :
// en attendant, l'emplacement de la vidéo affiche le résumé de la leçon.
export default function FormationEnLigne() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: f, loading, error, recharger, setData } = useAsync(() => api.formation(id), [id]);
  const [envoi, setEnvoi] = useState(false);
  const [fin, setFin] = useState(false);

  if (error && !f) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !f) return <PageSkeleton />;
  if (!f.enLigne || f.lecons.length === 0) {
    return (
      <Card className="empty">
        <Icon name="video" size={36} />
        <strong>La version en ligne de cette formation arrive bientôt.</strong>
        <Button to={`/app/formation/${f.id}`} variant="secondary">Retour à la formation</Button>
      </Card>
    );
  }

  const lecons = f.lecons;
  const demandee = lecons.find((l) => String(l.id) === params.get('lecon'));
  const courante = demandee || lecons.find((l) => !l.vue) || lecons[0];
  const index = lecons.indexOf(courante);
  const suivante = lecons[index + 1];
  const vues = lecons.filter((l) => l.vue).length;
  const aller = (l) => setParams({ lecon: String(l.id) });

  const terminer = async () => {
    setEnvoi(true);
    try {
      const r = await api.leconVue(courante.id);
      setData((d) => ({ ...d, lecons: d.lecons.map((l) => (l.id === courante.id ? { ...l, vue: true } : l)), enLigne_termine: r.termine || d.enLigne_termine }));
      if (r.termine) setFin(true);
      else if (suivante) aller(suivante);
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <>
      <Link to={`/app/formation/${f.id}?mode=en-ligne`} className="link-back"><Icon name="chevLeft" size={18} />{f.titre}</Link>
      <div className="split">
        <div className="stack" style={{ flex: '2 1 540px' }}>
          <div className="lecteur" aria-label={`Vidéo de la leçon ${index + 1}`}>
            {courante.video ? (
              <video src={courante.video} controls preload="metadata" className="lecteur__video">
                <track kind="captions" />
              </video>
            ) : (
              <div className="lecteur__vide">
                <span className="lecteur__icone"><Icon name="video" size={30} /></span>
                <strong>Vidéo bientôt disponible</strong>
                <span>Le centre prépare la vidéo de cette leçon. En attendant, lisez le résumé ci-dessous.</span>
              </div>
            )}
          </div>
          <Card className="rise">
            <span className="eyebrow">Leçon {index + 1} sur {lecons.length}{courante.duree ? ` · ${courante.duree} min` : ''}</span>
            <h1 className="formation-titre" style={{ fontSize: 24 }}>{courante.titre}</h1>
            {courante.resume && <p className="formation-texte">{courante.resume}</p>}
            {fin && (
              <Notice tone="success" icon="award" title="Formation terminée">
                Bravo ! Vous avez suivi toutes les leçons : l’attestation de {f.centre.nom} est ajoutée à votre parcours.
              </Notice>
            )}
            <div className="row">
              {courante.vue ? (
                suivante ? <Button onClick={() => aller(suivante)} iconRight="chevRight">Leçon suivante</Button> : <Button to="/app/formation" variant="secondary">Retour aux formations</Button>
              ) : (
                <Button onClick={terminer} disabled={envoi} icon="check">{suivante ? 'J’ai terminé, leçon suivante' : 'J’ai terminé la dernière leçon'}</Button>
              )}
            </div>
          </Card>
        </div>

        <Card className="stack" style={{ flex: '1 1 300px', alignSelf: 'flex-start' }}>
          <div className="stack" style={{ '--gap': '4px' }}>
            <strong className="card__title" style={{ fontSize: 17 }}>{f.titre}</strong>
            <span className="muted" style={{ fontSize: 13 }}>{f.centre.nom} · suivie en ligne</span>
          </div>
          <Progress value={Math.round((vues / lecons.length) * 100)} tone="success" label={`${vues} leçons suivies sur ${lecons.length}`} />
          <span className="muted" style={{ fontSize: 13 }}>{vues} / {lecons.length} leçons suivies</span>
          <ol className="lecons">
            {lecons.map((l, i) => (
              <li key={l.id}>
                <button type="button" className={`lecon${l.id === courante.id ? ' is-current' : ''}${l.vue ? ' is-done' : ''}`} aria-current={l.id === courante.id ? 'step' : undefined} onClick={() => aller(l)}>
                  <span className="lecon__num">{l.vue ? <Icon name="check" size={14} stroke={3} /> : i + 1}</span>
                  <span className="lecon__texte">
                    <span>{l.titre}</span>
                    <span className="muted" style={{ fontSize: 12 }}>{l.duree ? `${l.duree} min` : ''}{!l.video ? `${l.duree ? ' · ' : ''}vidéo à venir` : ''}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {f.auCentre && (
            <Link to={`/app/formation/${f.id}?mode=centre`} className="link-arrow" style={{ fontSize: 14 }}>
              Passer à une session au centre <Icon name="chevRight" size={16} />
            </Link>
          )}
        </Card>
      </div>
    </>
  );
}
