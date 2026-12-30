import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useSession } from '../../session.jsx';
import { Button, Card, Chips, ErreurChargement, Modal, Notice, PageHeader, Segmented } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import ApercuCv from '../../components/ApercuCv.jsx';
import ChoixFormat from '../../components/ChoixFormat.jsx';
import { MODELES_CV, LETTRES, METIERS, MISES, designsDuMetier, estVitrine, nouveauCV, nouvelleLettre } from '../../cv/catalogue.js';

const profilDe = (u) => ({ nom: u?.nom, email: u?.email, telephone: u?.telephone, poste: u?.posteVise });
const exemple = (design, profil) => (design.metier ? nouveauCV(design.metier, profil) : nouvelleLettre(profil));
const sousTitre = (d) => (d.metier ? `${METIERS[d.metier].nom} · ${d.accroche || MISES[d.mise]}` : d.detail);

// Créer un document à partir d'un modèle, puis ouvrir l'éditeur.
function useCreer() {
  const navigate = useNavigate();
  const [enCours, setEnCours] = useState(null);
  const [erreur, setErreur] = useState(null);
  const creer = async (design) => {
    setEnCours(design.id);
    setErreur(null);
    try {
      const { id } = await api.creerCv(design.metier ? 'cv' : 'lettre', design.id);
      navigate(`/app/cv/${id}`);
    } catch (e) {
      setErreur(e.message);
      setEnCours(null);
    }
  };
  return { creer, enCours, erreur };
}

// Aperçu agrandi : le modèle en grand, les autres designs du même métier au-dessus.
function Agrandi({ design, profil, onChoisir, onClose, creation }) {
  const [telecharger, setTelecharger] = useState(false);
  const memeMetier = design.metier ? designsDuMetier(design.metier) : LETTRES;
  const autres = design.metier ? MODELES_CV.filter((d) => d.metier !== design.metier) : [];
  const donnees = useMemo(() => exemple(design, profil), [design, profil]);
  return (
    <Modal
      titre={`${design.metier ? 'CV' : 'Lettre'} « ${design.nom} »`}
      onClose={onClose}
      large
      actions={
        <>
          <Button variant="secondary" icon="download" onClick={() => setTelecharger(true)}>Télécharger tel quel</Button>
          <Button icon="docLines" onClick={() => creation.creer(design)} disabled={!!creation.enCours}>{creation.enCours ? 'Ouverture…' : 'Modifier ce modèle'}</Button>
        </>
      }
    >
      {creation.erreur && <Notice tone="danger" icon="alert">{creation.erreur}</Notice>}
      <div className="galerie-agrandi">
        <div className="galerie-agrandi__autres" aria-label="Autres designs">
          <span className="eyebrow">{design.metier ? `Autres designs pour ${METIERS[design.metier].nom.toLowerCase()}` : 'Autres lettres'}</span>
          <div className="galerie-agrandi__bande">
            {memeMetier.map((d) => (
              <button key={d.id} type="button" className={`galerie-mini ${d.id === design.id ? 'is-actif' : ''}`} onClick={() => onChoisir(d)} aria-pressed={d.id === design.id}>
                <ApercuCv donnees={exemple(d, profil)} design={d} largeur={92} label={`Design ${d.nom}`} />
                <span>{d.nom}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="galerie-agrandi__page">
          <ApercuCv donnees={donnees} design={design} label={`Aperçu du modèle ${design.nom}`} />
        </div>
        <p className="muted galerie-agrandi__note">
          Vos nom et coordonnées sont déjà placés. Le texte entre [crochets] est à remplacer : cliquez sur « Modifier ce modèle » pour le faire ici, sur la plateforme.
        </p>
        {autres.length > 0 && (
          <div className="galerie-agrandi__autres">
            <span className="eyebrow">Autres modèles</span>
            <div className="galerie-agrandi__bande">
              {autres.map((d) => (
                <button key={d.id} type="button" className="galerie-mini" onClick={() => onChoisir(d)}>
                  <ApercuCv donnees={exemple(d, profil)} design={d} largeur={78} label={`Modèle ${d.nom}`} />
                  <span>{d.nom}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {telecharger && <ChoixFormat nom={`Modèle ${design.nom}, avec vos coordonnées`} lien={(f) => api.lienModeleCv(design.id, f)} onClose={() => setTelecharger(false)} />}
    </Modal>
  );
}

// Anciens modèles texte ajoutés par l'équipe (rubrique Contenus de l'administration).
function ModelesEquipe({ type }) {
  const { data } = useAsync(api.modeles);
  const [ouvert, setOuvert] = useState(null);
  const liste = (data?.modeles || []).filter((m) => m.type === type);
  const detail = useAsync(() => (ouvert ? api.modele(ouvert) : Promise.resolve(null)), [ouvert]);
  if (!liste.length) return null;
  return (
    <section className="stack" style={{ '--gap': '12px' }}>
      <h2 className="card__title">Modèles ajoutés par l’équipe</h2>
      <div className="grid-auto" style={{ '--min': '220px' }}>
        {liste.map((m) => (
          <Card key={m.id} className="row" style={{ justifyContent: 'space-between', '--gap': '8px' }}>
            <span className="stack" style={{ '--gap': '2px' }}>
              <strong>{m.nom}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{m.secteur}</span>
            </span>
            <Button variant="secondary" size="sm" onClick={() => setOuvert(m.id)}>Aperçu</Button>
          </Card>
        ))}
      </div>
      {ouvert && (
        <Modal
          titre={detail.data?.nom || 'Aperçu'}
          onClose={() => setOuvert(null)}
          large
          actions={<Button href={api.lienModele(ouvert)} icon="download" download>Télécharger (Word)</Button>}
        >
          {!detail.data ? <div className="skeleton" style={{ height: 300 }} /> : (
            <div className={`template-preview template-preview--${detail.data.style}`}>
              {detail.data.contenu.split('\n').map((l, i) =>
                l.startsWith('# ') ? <h3 key={i}>{l.slice(2)}</h3> : l.startsWith('- ') ? <p key={i} className="template-preview__item">{l.slice(2)}</p> : l ? <p key={i}>{l}</p> : <br key={i} />,
              )}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}

export default function Modeles() {
  const { utilisateur } = useSession();
  const profil = useMemo(() => profilDe(utilisateur), [utilisateur]);
  const [type, setType] = useState('cv');
  const [metier, setMetier] = useState('Tous');
  const [agrandi, setAgrandi] = useState(null);
  const creation = useCreer();
  const mes = useAsync(api.mesCv);

  const nomsMetiers = Object.values(METIERS).map((m) => m.nom);
  const idMetier = Object.keys(METIERS).find((k) => METIERS[k].nom === metier);
  const liste = type === 'lettre' ? LETTRES : MODELES_CV.filter((d) => metier === 'Tous' || d.metier === idMetier);
  const nbMes = mes.data?.documents.length || 0;

  return (
    <>
      <PageHeader
        eyebrow="Porte 1 et 2"
        title="Modèles de CV et de lettres"
        subtitle="Choisissez un modèle, modifiez-le ici, puis téléchargez-le en PDF ou en Word."
        actions={<Button to="/app/documents" variant="secondary" icon="docLines">Mes CV et lettres{nbMes ? ` (${nbMes})` : ''}</Button>}
      />

      <div className="row" style={{ '--gap': '12px' }}>
        <Segmented label="Type de document" value={type} onChange={setType} options={[{ value: 'cv', label: 'CV' }, { value: 'lettre', label: 'Lettres de motivation' }]} />
        {type === 'cv' && <Chips label="Métier" options={['Tous', ...nomsMetiers]} value={metier} onChange={setMetier} />}
      </div>

      {creation.erreur && !agrandi && <Notice tone="danger" icon="alert">{creation.erreur}</Notice>}
      {mes.error && <ErreurChargement error={mes.error} onRetry={mes.recharger} />}

      <p className="muted" aria-live="polite">{liste.length} modèle{liste.length > 1 ? 's' : ''}{type === 'cv' && metier === 'Tous' ? ` · 5 métiers, dont ${MODELES_CV.length - 15} modèles premium` : ''}</p>

      <div className="galerie">
        {liste.map((d, i) => (
          <Card key={d.id} className="galerie-carte rise" style={{ '--i': i % 8 }}>
            <button type="button" className="galerie-carte__vignette" onClick={() => setAgrandi(d)} aria-label={`Agrandir le modèle ${d.nom}`}>
              <ApercuCv donnees={exemple(d, profil)} design={d} label={`Modèle ${d.nom}`} />
              {estVitrine(d) ? <span className="galerie-carte__badge galerie-carte__badge--premium">Premium</span> : d.mise === 'mosaique' && <span className="galerie-carte__badge">Structure complexe</span>}
            </button>
            <div className="stack" style={{ '--gap': '2px' }}>
              <strong>{d.nom}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{sousTitre(d)}</span>
            </div>
            <div className="galerie-carte__actions">
              <Button variant="secondary" size="sm" icon="eye" onClick={() => setAgrandi(d)}>Aperçu</Button>
              <Button size="sm" onClick={() => creation.creer(d)} disabled={!!creation.enCours}>{creation.enCours === d.id ? 'Ouverture…' : 'Modifier'}</Button>
            </div>
          </Card>
        ))}
      </div>

      <Card tone="tint" className="row" style={{ '--gap': '12px', justifyContent: 'space-between' }}>
        <span className="row" style={{ '--gap': '12px' }}>
          <Icon name="chart" size={24} />
          <span>Vous avez déjà un CV ? <strong>Déposez-le pour une analyse</strong> : note sur 100 et propositions de correction.</span>
        </span>
        <Link to="/app/analyse/nouvelle" className="link-arrow">Déposer un fichier <Icon name="chevRight" size={16} /></Link>
      </Card>

      <ModelesEquipe type={type} />

      {agrandi && <Agrandi design={agrandi} profil={profil} onChoisir={setAgrandi} onClose={() => setAgrandi(null)} creation={creation} />}
    </>
  );
}
