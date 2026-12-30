import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useSession } from '../../session.jsx';
import { Avatar, Badge, Button, Card, Chips, ErreurChargement, Field, Modal, Notice, PageHeader, PageSkeleton } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { dateCourte, depuis } from '../../format.js';

const ROLES = { candidat: 'Candidat', conseiller: 'Conseiller', administrateur: 'Administrateur', centre: 'Centre partenaire' };
const FILTRES = [
  { value: '', label: 'Tous' },
  { value: 'candidat', label: 'Candidats' },
  { value: 'conseiller', label: 'Conseillers' },
  { value: 'administrateur', label: 'Administrateurs' },
  { value: 'centre', label: 'Centres' },
];

function NouveauCompte({ onCree }) {
  const [erreurs, setErreurs] = useState({});
  const [cree, setCree] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [role, setRole] = useState('conseiller');

  const onSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));
    setEnvoi(true);
    setErreurs({});
    try {
      const r = await api.creerCompte({ ...d, role });
      setCree({ email: d.email, mdp: r.motDePasseProvisoire });
      form.reset();
      onCree();
    } catch (err) {
      setErreurs({ ...err.champs, global: Object.keys(err.champs || {}).length ? '' : err.message });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Card as="form" className="rise" onSubmit={onSubmit} noValidate style={{ flex: '1 1 300px' }}>
      <h2 className="card__title">Ajouter un membre de l’équipe</h2>
      <p className="muted" style={{ fontSize: 13 }}>Les candidats créent eux-mêmes leur compte. Ici, vous ajoutez les conseillers et les administrateurs ; les comptes des centres se créent dans « Formations ».</p>
      <Field label="Nom complet" name="nom" placeholder="Ex. Mme Hodan" error={erreurs.nom} />
      <Field label="Adresse e-mail" name="email" type="email" placeholder="prenom@caip.dj" error={erreurs.email} />
      <Field label="Rôle" as="select" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="conseiller">Conseiller</option>
        <option value="administrateur">Administrateur</option>
      </Field>
      {role === 'conseiller' && (
        <>
          <Field label="Spécialité" name="specialite" placeholder="Ex. Premier emploi, reconversion…" />
          <Field label="Demandes simultanées" name="capacite" type="number" min={1} max={30} defaultValue={8} />
        </>
      )}
      {erreurs.global && <Notice tone="danger" icon="alert">{erreurs.global}</Notice>}
      {cree && (
        <Notice tone="success" icon="lock" title="Compte créé">
          Transmettez ce mot de passe provisoire à {cree.email} : <code className="code">{cree.mdp}</code>. Il ne sera plus affiché. La personne pourra le changer avec « Mot de passe oublié ».
        </Notice>
      )}
      <Button type="submit" icon="plus" disabled={envoi}>{envoi ? 'Création…' : 'Créer le compte'}</Button>
    </Card>
  );
}

const CE_QUI_PART = {
  candidat: 'ses documents, ses analyses, ses demandes d’accompagnement, ses inscriptions aux formations et ses messages',
  conseiller: 'son accès et ses messages',
  administrateur: 'son accès à l’administration',
  centre: 'son accès à l’espace centre (les formations du centre restent en ligne)',
};

// Confirmation de suppression : l'adresse e-mail du compte doit être retapée.
// Lien pour choisir un nouveau mot de passe, à transmettre à la personne.
function LienReinitialisation({ compte, onClose }) {
  const [etat, setEtat] = useState({});
  const [copie, setCopie] = useState(false);
  useEffect(() => {
    api.lienReinitialisation(compte.id)
      .then((r) => setEtat({ lien: `${window.location.origin}${r.lien}` }))
      .catch((e) => setEtat({ erreur: e.message }));
  }, [compte.id]);
  const copier = async () => {
    try { await navigator.clipboard.writeText(etat.lien); setCopie(true); } catch { setCopie(false); }
  };
  return (
    <Modal titre="Lien de nouveau mot de passe" onClose={onClose} actions={<Button variant="secondary" onClick={onClose}>Fermer</Button>}>
      <div className="stack" style={{ '--gap': '12px' }}>
        <p style={{ margin: 0 }}>Transmettez ce lien à <strong>{compte.nom}</strong> ({compte.email}), par un moyen sûr : en main propre, par téléphone ou par son e-mail habituel.</p>
        {etat.erreur && <Notice tone="danger" icon="alert">{etat.erreur}</Notice>}
        {!etat.lien && !etat.erreur && <div className="skeleton" style={{ height: 44 }} />}
        {etat.lien && (
          <>
            <input className="field__control" readOnly value={etat.lien} onFocus={(e) => e.target.select()} aria-label="Lien de réinitialisation" />
            <div className="row" style={{ '--gap': '8px' }}>
              <Button icon={copie ? 'check' : 'docLines'} onClick={copier}>{copie ? 'Copié' : 'Copier le lien'}</Button>
              <span className="muted" style={{ fontSize: 13 }}>Valable 1 heure, une seule fois.</span>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function SupprimerCompte({ compte, onClose, onSupprime }) {
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const ok = saisie.trim().toLowerCase() === compte.email.toLowerCase();

  const supprimer = async () => {
    setErreur('');
    setEnvoi(true);
    try {
      await api.supprimerCompteAdmin(compte.id, saisie.trim());
      onSupprime(compte);
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  };

  return (
    <Modal
      titre="Supprimer ce compte ?"
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button variant="danger" icon="trash" onClick={supprimer} disabled={!ok || envoi}>{envoi ? 'Suppression…' : 'Supprimer définitivement'}</Button>
        </>
      }
    >
      <p>
        Vous allez supprimer le compte de <strong>{compte.nom}</strong> ({ROLES[compte.role].toLowerCase()}), ainsi que {CE_QUI_PART[compte.role]}.
      </p>
      <Notice tone="danger" icon="alert">Cette action est définitive : rien ne pourra être récupéré. Pour suspendre l’accès sans rien effacer, désactivez plutôt le compte.</Notice>
      <Field
        label={`Pour confirmer, tapez l’adresse e-mail : ${compte.email}`}
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
        autoComplete="off"
        placeholder={compte.email}
      />
      {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}
    </Modal>
  );
}

// Confirmation de suppression groupée : le mot SUPPRIMER doit être tapé.
function SupprimerSelection({ comptes, onClose, onTermine }) {
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const ok = saisie.trim().toUpperCase() === 'SUPPRIMER';
  const visibles = comptes.slice(0, 8);

  const supprimer = async () => {
    setErreur('');
    setEnvoi(true);
    try {
      const r = await api.supprimerComptes(comptes.map((c) => c.id), saisie.trim());
      onTermine(r);
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  };

  return (
    <Modal
      titre={`Supprimer ${comptes.length} compte${comptes.length > 1 ? 's' : ''} ?`}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button variant="danger" icon="trash" onClick={supprimer} disabled={!ok || envoi}>{envoi ? 'Suppression…' : `Supprimer ${comptes.length} compte${comptes.length > 1 ? 's' : ''}`}</Button>
        </>
      }
    >
      <ul className="liste-suppression">
        {visibles.map((c) => <li key={c.id}><strong>{c.nom}</strong> <span className="muted">· {ROLES[c.role].toLowerCase()} · {c.email}</span></li>)}
        {comptes.length > visibles.length && <li className="muted">et {comptes.length - visibles.length} autre{comptes.length - visibles.length > 1 ? 's' : ''}…</li>}
      </ul>
      <Notice tone="danger" icon="alert">Ces comptes et toutes leurs données seront effacés définitivement. Un conseiller qui a déjà suivi des candidats ne sera pas supprimé.</Notice>
      <Field label="Pour confirmer, tapez SUPPRIMER" value={saisie} onChange={(e) => setSaisie(e.target.value)} autoComplete="off" placeholder="SUPPRIMER" />
      {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}
    </Modal>
  );
}

export default function Comptes() {
  const { utilisateur } = useSession();
  const [q, setQ] = useState('');
  const [recherche, setRecherche] = useState('');
  const [role, setRole] = useState('');
  const { data, loading, error, recharger } = useAsync(() => api.comptes(recherche, role), [recherche, role]);
  const [erreur, setErreur] = useState('');
  const [lienPour, setLienPour] = useState(null);
  const [aSupprimer, setASupprimer] = useState(null);
  const [info, setInfo] = useState('');
  const [refus, setRefus] = useState([]);
  const [selection, setSelection] = useState(() => new Set());
  const [groupe, setGroupe] = useState(false);

  useEffect(() => { setSelection(new Set()); }, [recherche, role]);

  if (error && !data) return <ErreurChargement error={error} onRetry={recharger} />;

  const gerables = (data || []).filter((u) => u.gerable);
  const choisis = gerables.filter((u) => selection.has(u.id));
  const toutCoche = gerables.length > 0 && choisis.length === gerables.length;
  const cocher = (id) => setSelection((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toutCocher = () => setSelection(toutCoche ? new Set() : new Set(gerables.map((u) => u.id)));

  const basculer = async (u) => {
    setErreur('');
    try {
      await api.majCompte(u.id, { actif: !u.actif });
      await recharger();
    } catch (e) {
      setErreur(e.message);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Comptes"
        subtitle={utilisateur?.superAdmin
          ? 'Vous êtes super administrateur : vous pouvez aussi désactiver ou supprimer les autres administrateurs.'
          : 'Candidats, conseillers, centres et administrateurs de la plateforme.'}
      />

      <div className="split">
        <Card className="rise" style={{ flex: '2 1 480px' }}>
          <form className="row" onSubmit={(e) => { e.preventDefault(); setRecherche(q.trim()); }}>
            <label className="search" style={{ flex: '1 1 220px' }}>
              <span className="sr-only">Rechercher un compte</span>
              <Icon name="search" size={18} />
              <input type="search" placeholder="Nom ou e-mail…" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <Button type="submit" variant="secondary">Rechercher</Button>
          </form>
          <Chips label="Filtrer par rôle" value={role} onChange={setRole} options={FILTRES} />
          {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}
          {info && <Notice tone="success" icon="check">{info}</Notice>}
          {refus.length > 0 && (
            <Notice tone="warn" icon="alert" title="Comptes non supprimés">
              <ul className="liste-suppression">{refus.map((x) => <li key={x.id}><strong>{x.nom}</strong> : {x.raison}</li>)}</ul>
            </Notice>
          )}
          {choisis.length > 0 && (
            <div className="barre-selection" role="region" aria-label="Comptes sélectionnés">
              <strong>{choisis.length} compte{choisis.length > 1 ? 's' : ''} sélectionné{choisis.length > 1 ? 's' : ''}</strong>
              <button type="button" className="lien-discret" onClick={() => setSelection(new Set())}>Tout désélectionner</button>
              <Button variant="danger" icon="trash" onClick={() => { setInfo(''); setRefus([]); setGroupe(true); }}>Supprimer la sélection</Button>
            </div>
          )}
          {loading && !data ? (
            <PageSkeleton />
          ) : data.length === 0 ? (
            <p className="muted">Aucun compte trouvé.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th scope="col" className="cellule-case">{gerables.length > 0 && <input type="checkbox" className="case" checked={toutCoche} onChange={toutCocher} aria-label="Tout sélectionner" />}</th><th scope="col">Personne</th><th scope="col">Rôle</th><th scope="col">Dernière connexion</th><th scope="col">Accès</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {data.map((u) => (
                    <tr key={u.id} className={`${u.actif ? '' : 'is-muted'}${selection.has(u.id) ? ' is-selected' : ''}`}>
                      <td className="cellule-case">
                        {u.gerable && <input type="checkbox" className="case" checked={selection.has(u.id)} onChange={() => cocher(u.id)} aria-label={`Sélectionner ${u.nom}`} />}
                      </td>
                      <td>
                        <span className="row" style={{ '--gap': '10px', flexWrap: 'nowrap' }}>
                          <Avatar initials={u.initiales} size={34} tone={u.role === 'candidat' ? 'electric' : 'navy'} />
                          <span className="stack" style={{ '--gap': '0px' }}>
                            <strong>{u.nom}</strong>
                            <span className="muted" style={{ fontSize: 13 }}>{u.email}</span>
                          </span>
                        </span>
                      </td>
                      <td>
                        {ROLES[u.role]}
                        {u.superAdmin && <> <Badge tone="warn">Super admin</Badge></>}
                        {u.specialite && <><br /><span className="muted" style={{ fontSize: 13 }}>{u.specialite}</span></>}
                      </td>
                      <td className="muted">{u.derniereConnexion ? depuis(u.derniereConnexion) : `Créé le ${dateCourte(u.creeLe)}`}</td>
                      <td>
                        {u.id === utilisateur?.id ? (
                          <Badge tone="info">Vous</Badge>
                        ) : !u.gerable ? (
                          <Badge tone={u.actif ? 'success' : 'neutral'}>{u.actif ? 'Actif' : 'Désactivé'}</Badge>
                        ) : (
                          <button type="button" className="badge-toggle" aria-pressed={u.actif} onClick={() => basculer(u)} aria-label={`${u.nom} : ${u.actif ? 'actif, désactiver' : 'désactivé, réactiver'}`}>
                            <Badge tone={u.actif ? 'success' : 'neutral'}>{u.actif ? 'Actif' : 'Désactivé'}</Badge>
                          </button>
                        )}
                      </td>
                      <td className="cellule-action">
                        {u.gerable && u.id !== utilisateur?.id && (
                          <button type="button" className="icon-btn" onClick={() => setLienPour(u)} aria-label={`Créer un lien de nouveau mot de passe pour ${u.nom}`} title="Lien de nouveau mot de passe">
                            <Icon name="lock" size={18} />
                          </button>
                        )}
                        {u.gerable && (
                          <button type="button" className="icon-btn icon-btn--danger" onClick={() => { setInfo(''); setASupprimer(u); }} aria-label={`Supprimer le compte de ${u.nom}`} title="Supprimer le compte">
                            <Icon name="trash" size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <NouveauCompte onCree={recharger} />
      </div>
      {lienPour && <LienReinitialisation compte={lienPour} onClose={() => setLienPour(null)} />}
      {groupe && (
        <SupprimerSelection
          comptes={choisis}
          onClose={() => setGroupe(false)}
          onTermine={async (r) => {
            setGroupe(false);
            setSelection(new Set());
            setRefus(r.refuses);
            setInfo(r.supprimes.length ? `${r.supprimes.length} compte${r.supprimes.length > 1 ? 's' : ''} supprimé${r.supprimes.length > 1 ? 's' : ''}.` : '');
            await recharger();
          }}
        />
      )}
      {aSupprimer && (
        <SupprimerCompte
          compte={aSupprimer}
          onClose={() => setASupprimer(null)}
          onSupprime={async (c) => { setASupprimer(null); setInfo(`Le compte de ${c.nom} a été supprimé.`); await recharger(); }}
        />
      )}
    </>
  );
}
