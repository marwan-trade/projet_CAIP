import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Badge, Button, Card, ErreurChargement, Modal, Notice, PageHeader, PageSkeleton, Segmented } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import ApercuCv from '../../components/ApercuCv.jsx';
import ChoixFormat from '../../components/ChoixFormat.jsx';
import { designParId } from '../../cv/catalogue.js';

const dateHeure = (iso) => (iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const dateCourte = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const FILTRES = [
  { value: 'tout', label: 'Tout' },
  { value: 'texte', label: 'Textes' },
  { value: 'design', label: 'Designs' },
  { value: 'telecharge', label: 'Téléchargements' },
  { value: 'restaure', label: 'Restaurations' },
];
const garde = (v, f) => {
  if (f === 'tout') return true;
  if (f === 'telecharge') return v.action === 'telecharge' || v.action === 'analyse';
  if (f === 'restaure') return v.action === 'restaure';
  if (f === 'design') return /Design changé|Couleur changée/.test(v.resume || '');
  return v.action === 'enregistre' && /Texte modifié|ajouté|supprimé|Missions/i.test(v.resume || '');
};
const TONS = { cree: 'info', enregistre: 'neutral', restaure: 'warn', telecharge: 'success', analyse: 'success', duplique: 'info' };

// Historique d'un document : rien n'est jamais effacé, on restaure une version.
function Historique({ id, onClose, onRestaure }) {
  const { data, error, setData } = useAsync(() => api.cv(id), [id]);
  const [filtre, setFiltre] = useState('tout');
  const [message, setMessage] = useState(null);
  const [enCours, setEnCours] = useState(null);
  const liste = (data?.versions || []).filter((v) => garde(v, filtre));
  const restaurer = async (numero) => {
    setEnCours(numero);
    try {
      const r = await api.restaurerCv(id, numero);
      setData((d) => ({ ...d, ...r }));
      setMessage(`Version ${numero} restaurée. Une nouvelle version a été créée : rien n’a été effacé.`);
      onRestaure();
    } catch (e) {
      setMessage(e.message);
    }
    setEnCours(null);
  };
  return (
    <Modal titre={data ? `Historique · ${data.titre}` : 'Historique'} onClose={onClose} large actions={<Button to={`/app/cv/${id}`} icon="docLines">Ouvrir dans l’éditeur</Button>}>
      {error && <ErreurChargement error={error} />}
      {!data && !error && <div className="skeleton" style={{ height: 240 }} />}
      {data && (
        <div className="stack" style={{ '--gap': '12px' }}>
          <div className="historique-filtres"><Segmented label="Filtrer l’historique" size="sm" value={filtre} onChange={setFiltre} options={FILTRES} /></div>
          {message && <Notice tone="success" icon="check">{message}</Notice>}
          {liste.length === 0 && <p className="muted">Aucune entrée pour ce filtre.</p>}
          <ol className="historique">
            {liste.map((v) => (
              <li key={v.numero} className="historique__ligne">
                <span className="historique__num">v{v.numero}</span>
                <div className="stack" style={{ '--gap': '2px', flex: 1, minWidth: 0 }}>
                  <span className="row" style={{ '--gap': '8px' }}><Badge tone={TONS[v.action] || 'neutral'}>{v.actionNom}</Badge><span className="muted" style={{ fontSize: 13 }}>{dateHeure(v.date)} · {v.designNom}</span></span>
                  <span>{v.resume}</span>
                </div>
                <span className="historique__actions">
                  <Button variant="secondary" size="sm" href={api.lienVersionCv(id, v.numero)} download aria-label={`PDF de la version ${v.numero}`} icon="eye">PDF</Button>
                  <Button variant="outline" size="sm" onClick={() => restaurer(v.numero)} disabled={enCours !== null}>{enCours === v.numero ? '…' : 'Restaurer'}</Button>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Modal>
  );
}

export default function MesDocuments() {
  const { data, loading, error, recharger } = useAsync(api.mesCv);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [telecharger, setTelecharger] = useState(null);
  const [supprimer, setSupprimer] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [type, setType] = useState('tout');
  const historique = Number(params.get('historique')) || null;
  const docs = useMemo(() => (data?.documents || []).filter((d) => type === 'tout' || d.type === type), [data, type]);

  if (error && !data) return <ErreurChargement error={error} onRetry={recharger} />;
  if (loading || !data) return <PageSkeleton />;

  const dupliquer = async (d) => {
    setErreur(null);
    try { const { id } = await api.dupliquerCv(d.id); navigate(`/app/cv/${id}`); } catch (e) { setErreur(e.message); }
  };
  const confirmerSuppression = async () => {
    try { await api.supprimerCv(supprimer.id); setSupprimer(null); recharger(); } catch (e) { setErreur(e.message); setSupprimer(null); }
  };

  return (
    <>
      <PageHeader
        eyebrow="Mon espace"
        title="Mes CV et lettres"
        subtitle="Vos documents créés sur la plateforme. Chaque enregistrement est gardé : vous pouvez revenir à une ancienne version."
        actions={<Button to="/app/modeles" icon="plus">Nouveau CV ou lettre</Button>}
      />
      {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}

      {data.documents.length === 0 ? (
        <Card className="empty">
          <strong>Vous n’avez pas encore de CV ni de lettre sur la plateforme.</strong>
          <span className="muted">Choisissez un modèle : vos coordonnées sont déjà placées, il ne reste qu’à compléter.</span>
          <Button to="/app/modeles">Choisir un modèle</Button>
        </Card>
      ) : (
        <>
          <Segmented label="Type" value={type} onChange={setType} options={[{ value: 'tout', label: `Tout (${data.documents.length})` }, { value: 'cv', label: 'CV' }, { value: 'lettre', label: 'Lettres' }]} />
          <div className="mes-docs">
            {docs.map((d, i) => (
              <Card key={d.id} className="mes-doc rise" style={{ '--i': i % 8 }}>
                <Link to={`/app/cv/${d.id}`} className="mes-doc__vignette" aria-label={`Modifier ${d.titre}`}>
                  <ApercuCv donnees={d.donnees} design={designParId(d.design)} palette={d.couleur} label={`Aperçu de ${d.titre}`} />
                </Link>
                <div className="mes-doc__infos">
                  <span className="row" style={{ '--gap': '6px' }}>
                    <Badge tone="info">{d.type === 'cv' ? 'CV' : 'Lettre'}</Badge>
                    {d.crochets > 0 ? <Badge tone="warn">{d.crochets} [ ] à compléter</Badge> : <Badge tone="success">Complet</Badge>}
                  </span>
                  <strong className="mes-doc__titre">{d.titre}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>Design {d.designNom} · modifié le {dateCourte(d.majLe)}</span>
                  <button type="button" className="link-arrow" onClick={() => setParams({ historique: d.id })}><Icon name="clock" size={14} /> {d.nbVersions} version{d.nbVersions > 1 ? 's' : ''} · historique</button>
                </div>
                <div className="mes-doc__actions">
                  <Button size="sm" to={`/app/cv/${d.id}`} icon="docLines">Modifier</Button>
                  <Button size="sm" variant="secondary" icon="download" onClick={() => setTelecharger(d)}>Télécharger</Button>
                  <Button size="sm" variant="outline" onClick={() => dupliquer(d)}>Dupliquer</Button>
                  <button type="button" className="icon-btn" aria-label={`Supprimer ${d.titre}`} onClick={() => setSupprimer(d)}><Icon name="trash" size={18} /></button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <section className="stack" style={{ '--gap': '10px' }}>
        <h2 className="card__title">Fichiers déposés pour analyse</h2>
        {data.fichiers.length === 0 ? (
          <p className="muted">Aucun fichier déposé. <Link to="/app/analyse/nouvelle">Déposer un CV ou une lettre</Link></p>
        ) : (
          <Card className="table-wrap">
            <table className="table">
              <thead><tr><th>Fichier</th><th>Type</th><th>Déposé le</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.fichiers.map((f) => (
                  <tr key={f.id}>
                    <td><a href={api.lienDocument(f.id)} target="_blank" rel="noreferrer">{f.nom}</a></td>
                    <td>{f.type === 'cv' ? 'CV' : 'Lettre'}</td>
                    <td>{dateCourte(f.date)}</td>
                    <td>{f.analyseId && <Link to={`/app/analyse/rapport?id=${f.analyseId}`} className="link-arrow">Voir l’analyse <Icon name="chevRight" size={14} /></Link>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      {historique && <Historique id={historique} onClose={() => setParams({})} onRestaure={recharger} />}
      {telecharger && <ChoixFormat nom={telecharger.titre} lien={(f) => api.lienCv(telecharger.id, f)} onClose={() => setTelecharger(null)} onFait={recharger} />}
      {supprimer && (
        <Modal
          titre="Supprimer ce document ?"
          onClose={() => setSupprimer(null)}
          actions={<><Button variant="secondary" onClick={() => setSupprimer(null)}>Annuler</Button><Button variant="danger" icon="trash" onClick={confirmerSuppression}>Supprimer définitivement</Button></>}
        >
          <p style={{ marginTop: 0 }}>« {supprimer.titre} » et ses {supprimer.nbVersions} version(s) seront supprimés. Cette action ne peut pas être annulée.</p>
          <p className="muted">Pour garder une trace, téléchargez-le d’abord en PDF ou en Word.</p>
        </Modal>
      )}
    </>
  );
}
