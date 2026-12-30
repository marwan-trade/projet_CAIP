import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Avatar, Badge, Button, Card, Notice, PageHeader, PageSkeleton, Progress } from '../../components/ui.jsx';
import { DoorSteps, VersionBars } from '../../components/Progressions.jsx';
import { Swoosh } from '../../components/Brand.jsx';
import Icon from '../../components/Icon.jsx';
import { dateCourte } from '../../format.js';
import ApercuCv from '../../components/ApercuCv.jsx';
import { designParId } from '../../cv/catalogue.js';

// Carte « Mes CV et lettres » : le dernier document modifié et l'accès à l'historique.
function CarteMesCv() {
  const { data } = useAsync(api.mesCv);
  const docs = data?.documents || [];
  const dernier = docs[0];
  return (
    <Card className="rise mes-cv-carte" style={{ '--i': 6 }}>
      <h2 className="card__label">Mes CV et lettres</h2>
      {!data ? <div className="skeleton" style={{ height: 90 }} /> : dernier ? (
        <div className="row" style={{ '--gap': '12px', alignItems: 'flex-start' }}>
          <Link to={`/app/cv/${dernier.id}`} aria-label={`Modifier ${dernier.titre}`}>
            <ApercuCv donnees={dernier.donnees} design={designParId(dernier.design)} palette={dernier.couleur} largeur={64} />
          </Link>
          <div className="stack" style={{ '--gap': '4px', minWidth: 0 }}>
            <strong>{dernier.titre}</strong>
            <span className="muted" style={{ fontSize: 13 }}>Modifié le {dateCourte(dernier.majLe)} · {dernier.nbVersions} version{dernier.nbVersions > 1 ? 's' : ''}</span>
            {dernier.crochets > 0 ? <Badge tone="warn">{dernier.crochets} [ ] à compléter</Badge> : <Badge tone="success">Complet</Badge>}
          </div>
        </div>
      ) : (
        <span className="muted">Créez votre CV à partir d’un modèle : vos coordonnées sont déjà placées.</span>
      )}
      <Link to={docs.length ? '/app/documents' : '/app/modeles'} className="link-arrow">
        {docs.length ? `Voir mes ${docs.length} document${docs.length > 1 ? 's' : ''} et l’historique` : 'Choisir un modèle'} <Icon name="chevRight" size={16} />
      </Link>
    </Card>
  );
}

export default function TableauDeBord() {
  const { data, loading, error } = useAsync(api.tableauDeBord);
  if (error && !data) return <Notice tone="danger" icon="alert">{error.message}</Notice>;
  if (loading || !data) return <PageSkeleton />;

  const { candidat, parcours, analyses, formation, accompagnement, recommandationsPrioritaires } = data;
  const faites = parcours.filter((p) => p.etat === 'fait').length;
  const pct = Math.round((faites / parcours.length) * 100);
  const suivante = parcours.find((p) => p.etat !== 'fait');
  const enCours = formation.auCentre + formation.enLigne;
  const [derniere, precedente] = analyses;
  const statut = accompagnement?.statut;

  return (
    <>
      <PageHeader
        eyebrow="Tableau de bord"
        title={`Bonjour, ${candidat.prenom}`}
        subtitle={`Vous avez ouvert ${faites} portes sur ${parcours.length}.${suivante ? ` Prochaine porte : ${suivante.label}.` : ''}`}
        actions={<Button to="/app/analyse/nouvelle" icon="upload">Nouvelle analyse</Button>}
      />

      <div className="split">
        <Card tone="night" className="journey rise" style={{ flex: '2 1 420px', '--i': 1 }}>
          <Swoosh />
          <div className="card__head">
            <h2 className="card__title">Mon parcours</h2>
            <span className="journey__pct">{pct} %</span>
          </div>
          <Progress value={pct} tone="dark" size="lg" label="Progression du parcours" />
          <DoorSteps steps={parcours} />
        </Card>

        <Card className="next-action rise" style={{ flex: '1 1 260px', '--i': 2 }}>
          <span className="eyebrow eyebrow--warn">Prochaine action</span>
          {derniere ? (
            <>
              <strong className="next-action__title">
                {recommandationsPrioritaires > 0
                  ? `Corrigez ${recommandationsPrioritaires > 1 ? `les ${recommandationsPrioritaires} recommandations prioritaires` : 'la recommandation prioritaire'} de votre CV`
                  : 'Toutes vos recommandations prioritaires sont corrigées'}
              </strong>
              <span className="muted">Dernière analyse le {dateCourte(derniere.date)}</span>
              <Button to="/app/analyse/rapport" block iconRight="chevRight">Voir mon rapport</Button>
            </>
          ) : (
            <>
              <strong className="next-action__title">Faites analyser votre CV</strong>
              <span className="muted">Partez d’un modèle ou déposez votre CV : vous recevez un score et des recommandations.</span>
              <Button to="/app/analyse/nouvelle" block iconRight="chevRight">Déposer mon CV</Button>
            </>
          )}
        </Card>
      </div>

      <div className="grid-auto" style={{ '--min': '230px' }}>
        <Card className="rise" style={{ '--i': 3 }}>
          <h2 className="card__label">Score de mon CV</h2>
          {derniere ? (
            <>
              <div className="big-number">
                {derniere.score}<span>/ 100</span>
                {precedente && (
                  <Badge tone={derniere.score >= precedente.score ? 'success' : 'warn'}>
                    {derniere.score >= precedente.score ? '+' : ''}{derniere.score - precedente.score}
                  </Badge>
                )}
              </div>
              <VersionBars items={analyses.slice(0, 2).reverse().map((a) => ({ label: `v${a.version}`, value: a.score }))} />
            </>
          ) : (
            <>
              <div className="big-number">—<span>/ 100</span></div>
              <Link to="/app/analyse/nouvelle" className="link-arrow">Lancer ma première analyse <Icon name="chevRight" size={16} /></Link>
            </>
          )}
        </Card>

        <Card className="rise" style={{ '--i': 4 }}>
          <h2 className="card__label">Formation</h2>
          <div className="big-number">{formation.attestations}<span>attestation{formation.attestations > 1 ? 's' : ''}</span></div>
          <span className="muted" style={{ fontSize: 14 }}>
            {enCours === 0
              ? 'Gagnez de l’expérience avec une formation pratique, au centre ou en ligne.'
              : [formation.auCentre && `${formation.auCentre} au centre`, formation.enLigne && `${formation.enLigne} en ligne`].filter(Boolean).join(' · ') + ' en cours'}
          </span>
          <Link to="/app/formation" className="link-arrow">
            {enCours ? 'Voir mes formations' : 'Choisir une formation'} <Icon name="chevRight" size={16} />
          </Link>
        </Card>

        <Card className="rise" style={{ '--i': 5 }}>
          <h2 className="card__label">Accompagnement</h2>
          {accompagnement?.conseiller ? (
            <div className="row">
              <Avatar initials={accompagnement.conseiller.initiales} tone="navy" />
              <div className="stack" style={{ '--gap': '2px' }}>
                <strong>{accompagnement.conseiller.nom}</strong>
                <span className="muted" style={{ fontSize: 13 }}>Conseiller · {accompagnement.conseiller.specialite}</span>
              </div>
            </div>
          ) : (
            <span className="muted">{accompagnement ? 'Votre demande attend un conseiller.' : 'Un conseiller peut relire votre CV et vous préparer à l’entretien.'}</span>
          )}
          {statut && <Badge tone={statut === 'En cours' ? 'success' : 'info'}>{statut}</Badge>}
          <Link to="/app/accompagnement" className="link-arrow">
            {accompagnement ? 'Ouvrir la conversation' : 'Demander un accompagnement'} <Icon name="chevRight" size={16} />
          </Link>
        </Card>

        <CarteMesCv />
      </div>

      {analyses.length > 0 && (
      <Card className="rise" style={{ '--i': 6 }}>
        <div className="card__head">
          <h2 className="card__title">Historique des analyses</h2>
          <Link to="/app/analyse/rapport" className="link-arrow">Comparer deux versions</Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Document</th>
                <th scope="col">Poste visé</th>
                <th scope="col">Score</th>
                <th scope="col"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {analyses.map((a) => (
                <tr key={a.id}>
                  <td>{dateCourte(a.date)}</td>
                  <td>{a.document}</td>
                  <td>{a.poste}</td>
                  <td><strong>{a.score}</strong></td>
                  <td className="table__action"><Link to={`/app/analyse/rapport?id=${a.id}`}>Voir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      )}
    </>
  );
}
