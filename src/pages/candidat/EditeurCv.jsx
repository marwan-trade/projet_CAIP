import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { Badge, Button, Card, Checkbox, ErreurChargement, Field, Modal, Notice, PageSkeleton, Segmented } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import ApercuCv from '../../components/ApercuCv.jsx';
import ChoixFormat from '../../components/ChoixFormat.jsx';
import { MODELES_CV, LETTRES, METIERS, PALETTES, compterCrochets, designParId } from '../../cv/catalogue.js';

const DELAI_AUTO = 1500;
const heure = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const lignesVersTexte = (l) => (l || []).join('\n');
const texteVersLignes = (t) => String(t).split('\n');

// Zone de texte qui s'agrandit avec son contenu.
function Zone({ label, value, onChange, hint, rows = 2, ...rest }) {
  const id = useId();
  return <Field id={id} as="textarea" label={label} hint={hint} rows={Math.max(rows, String(value || '').split('\n').length)} value={value || ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}
function Ligne({ label, value, onChange, ...rest }) {
  const id = useId();
  return <Field id={id} label={label} value={value || ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}
function Section({ titre, ouvert = true, children, actions }) {
  return (
    <details className="editeur-section" open={ouvert}>
      <summary><span>{titre}</span><Icon name="chevRight" size={18} /></summary>
      <div className="editeur-section__corps">{children}</div>
      {actions && <div className="editeur-section__actions">{actions}</div>}
    </details>
  );
}

// ---------- Formulaire d'un CV ----------
function FormulaireCv({ d, maj }) {
  const champ = (k) => (v) => maj({ ...d, [k]: v });
  const exp = d.experiences || [];
  const majExp = (i, e) => maj({ ...d, experiences: exp.map((x, j) => (j === i ? e : x)) });
  const deplacer = (i, sens) => {
    const l = [...exp];
    [l[i], l[i + sens]] = [l[i + sens], l[i]];
    maj({ ...d, experiences: l });
  };
  const rub = d.rubriques || [];
  const majRub = (i, r) => maj({ ...d, rubriques: rub.map((x, j) => (j === i ? r : x)) });
  return (
    <>
      <Section titre="Coordonnées">
        <div className="editeur-grille">
          <Ligne label="Nom et prénom" value={d.nom} onChange={champ('nom')} />
          <Ligne label="Poste visé" value={d.poste} onChange={champ('poste')} />
          <Ligne label="Téléphone" value={d.tel} onChange={champ('tel')} inputMode="tel" />
          <Ligne label="E-mail" value={d.email} onChange={champ('email')} inputMode="email" />
          <Ligne label="Adresse" value={d.ville} onChange={champ('ville')} />
        </div>
      </Section>
      <Section titre="Profil">
        <Zone label="Résumé en 2 ou 3 lignes" value={d.profil} onChange={champ('profil')} rows={3} />
      </Section>
      <Section
        titre={`Expérience professionnelle (${exp.length})`}
        actions={<Button variant="secondary" size="sm" icon="plus" onClick={() => maj({ ...d, experiences: [...exp, { titre: '[Poste] — [Entreprise]', dates: '[Année – Année]', missions: ['[Ce que vous avez fait, avec un chiffre]'] }] })}>Ajouter une expérience</Button>}
      >
        {exp.map((e, i) => (
          <Card key={i} className="editeur-bloc">
            <div className="editeur-bloc__tete">
              <strong>Expérience {i + 1}</strong>
              <span className="row" style={{ '--gap': '4px' }}>
                <button type="button" className="icon-btn" aria-label="Monter" disabled={i === 0} onClick={() => deplacer(i, -1)}><Icon name="arrowUp" size={16} /></button>
                <button type="button" className="icon-btn" aria-label="Descendre" disabled={i === exp.length - 1} onClick={() => deplacer(i, 1)}><Icon name="arrowDown" size={16} /></button>
                <button type="button" className="icon-btn" aria-label={`Supprimer l’expérience ${i + 1}`} onClick={() => maj({ ...d, experiences: exp.filter((_, j) => j !== i) })}><Icon name="trash" size={16} /></button>
              </span>
            </div>
            <div className="editeur-grille">
              <Ligne label="Poste et entreprise" value={e.titre} onChange={(v) => majExp(i, { ...e, titre: v })} />
              <Ligne label="Dates" value={e.dates} onChange={(v) => majExp(i, { ...e, dates: v })} />
            </div>
            <Zone label="Missions" hint="Une mission par ligne. Commencez par un verbe et donnez un chiffre." value={lignesVersTexte(e.missions)} onChange={(v) => majExp(i, { ...e, missions: texteVersLignes(v) })} rows={3} />
          </Card>
        ))}
      </Section>
      <Section titre="Formation">
        <Zone label="Diplômes" hint="Un diplôme par ligne : diplôme · établissement · année." value={lignesVersTexte(d.formations)} onChange={(v) => maj({ ...d, formations: texteVersLignes(v) })} rows={2} />
      </Section>
      <Section titre="Compétences, outils et langues">
        <Zone label="Compétences" hint="Séparées par des virgules." value={d.competences} onChange={champ('competences')} />
        <Zone label="Outils et logiciels" value={d.outils} onChange={champ('outils')} />
        <Zone label="Langues" value={d.langues} onChange={champ('langues')} />
      </Section>
      <Section titre={d.extra?.titre || 'Rubrique du métier'}>
        <Ligne label="Titre de la rubrique" value={d.extra?.titre} onChange={(v) => maj({ ...d, extra: { ...d.extra, titre: v } })} />
        <Zone label="Contenu" hint="Une ligne par élément." value={d.extra?.texte} onChange={(v) => maj({ ...d, extra: { ...d.extra, texte: v } })} />
      </Section>
      {rub.map((r, i) => (
        <Section key={i} titre={r.titre || `Rubrique ${i + 1}`} actions={<Button variant="outline" size="sm" icon="trash" onClick={() => maj({ ...d, rubriques: rub.filter((_, j) => j !== i) })}>Retirer cette rubrique</Button>}>
          <Ligne label="Titre de la rubrique" value={r.titre} onChange={(v) => majRub(i, { ...r, titre: v })} />
          <Zone label="Contenu" hint="Une ligne par élément." value={r.texte} onChange={(v) => majRub(i, { ...r, texte: v })} />
        </Section>
      ))}
      {rub.length < 8 && (
        <Button variant="secondary" icon="plus" block onClick={() => maj({ ...d, rubriques: [...rub, { titre: 'Nouvelle rubrique', texte: '' }] })}>Ajouter une rubrique (bénévolat, permis, centres d’intérêt…)</Button>
      )}
    </>
  );
}

// ---------- Formulaire d'une lettre ----------
function FormulaireLettre({ d, maj }) {
  const champ = (k) => (v) => maj({ ...d, [k]: v });
  const p = d.paragraphes || [];
  const aides = ['Vous : le poste, où vous avez vu l’offre, pourquoi vous.', 'Eux : ce que vous apportez à l’entreprise, avec un exemple.', 'Nous : disponibilité et demande d’entretien.'];
  return (
    <>
      <Section titre="Vos coordonnées">
        <div className="editeur-grille">
          <Ligne label="Nom et prénom" value={d.nom} onChange={champ('nom')} />
          <Ligne label="Téléphone" value={d.tel} onChange={champ('tel')} />
          <Ligne label="E-mail" value={d.email} onChange={champ('email')} />
          <Ligne label="Adresse" value={d.ville} onChange={champ('ville')} />
        </div>
      </Section>
      <Section titre="Destinataire">
        <div className="editeur-grille">
          <Ligne label="Nom du recruteur" value={d.destinataire} onChange={champ('destinataire')} />
          <Ligne label="Entreprise" value={d.entreprise} onChange={champ('entreprise')} />
          <Ligne label="Adresse de l’entreprise" value={d.adresse} onChange={champ('adresse')} />
          <Ligne label="Lieu et date" value={d.lieuDate} onChange={champ('lieuDate')} />
        </div>
      </Section>
      <Section titre="Lettre">
        <Ligne label="Objet" value={d.objet} onChange={champ('objet')} />
        <Ligne label="Formule d’appel" value={d.appel} onChange={champ('appel')} />
        {p.map((x, i) => (
          <div key={i} className="stack" style={{ '--gap': '4px' }}>
            <Zone label={`Paragraphe ${i + 1}`} hint={aides[i]} value={x} onChange={(v) => maj({ ...d, paragraphes: p.map((y, j) => (j === i ? v : y)) })} rows={3} />
            {p.length > 1 && <Button variant="outline" size="sm" icon="trash" onClick={() => maj({ ...d, paragraphes: p.filter((_, j) => j !== i) })}>Retirer ce paragraphe</Button>}
          </div>
        ))}
        {p.length < 8 && <Button variant="secondary" size="sm" icon="plus" onClick={() => maj({ ...d, paragraphes: [...p, ''] })}>Ajouter un paragraphe</Button>}
        <Zone label="Formule de politesse" value={d.politesse} onChange={champ('politesse')} />
      </Section>
    </>
  );
}

// ---------- Choix du design et des couleurs ----------
function ChoixDesign({ doc, design, couleur, donnees, onDesign, onCouleur }) {
  const liste = doc.type === 'lettre' ? LETTRES : [...MODELES_CV.filter((x) => x.metier === doc.metier), ...MODELES_CV.filter((x) => x.metier !== doc.metier)];
  const [tous, setTous] = useState(false);
  const visibles = tous || doc.type === 'lettre' ? liste : liste.filter((x) => x.metier === doc.metier);
  return (
    <div className="stack" style={{ '--gap': '12px' }}>
      <div>
        <span className="eyebrow">Design {doc.type === 'cv' && !tous ? `· ${METIERS[doc.metier]?.nom || ''}` : ''}</span>
        <div className="editeur-designs">
          {visibles.map((x) => (
            <button key={x.id} type="button" className={`galerie-mini ${x.id === design.id ? 'is-actif' : ''}`} onClick={() => onDesign(x.id)} aria-pressed={x.id === design.id}>
              <ApercuCv donnees={donnees} design={x} palette={couleur} largeur={74} label={`Design ${x.nom}`} />
              <span>{x.nom}</span>
            </button>
          ))}
        </div>
        {doc.type === 'cv' && <button type="button" className="link-arrow" onClick={() => setTous(!tous)}>{tous ? 'Voir les designs du métier' : `Voir les ${MODELES_CV.length} designs`} <Icon name="chevRight" size={14} /></button>}
      </div>
      <div>
        <span className="eyebrow">Couleurs</span>
        <div className="editeur-couleurs" role="radiogroup" aria-label="Couleurs">
          <button type="button" role="radio" aria-checked={!couleur} className={`pastille-couleur ${!couleur ? 'is-actif' : ''}`} onClick={() => onCouleur(null)} title="Couleurs du design">
            <span style={{ background: `linear-gradient(135deg, ${design.couleurs.fonce} 50%, ${design.couleurs.accent} 50%)` }} />
            <small>Design</small>
          </button>
          {Object.entries(PALETTES).map(([id, p]) => (
            <button key={id} type="button" role="radio" aria-checked={couleur === id} className={`pastille-couleur ${couleur === id ? 'is-actif' : ''}`} onClick={() => onCouleur(id)} title={p.nom}>
              <span style={{ background: `linear-gradient(135deg, ${p.couleurs.fonce} 50%, ${p.couleurs.accent} 50%)` }} />
              <small>{p.nom}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Envoi à l'analyse ----------
function Analyser({ doc, donnees, onClose, avantEnvoi }) {
  const navigate = useNavigate();
  const [poste, setPoste] = useState(doc.type === 'cv' ? donnees.poste : '');
  const [offre, setOffre] = useState('');
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState({});
  const envoyer = async () => {
    setEtat({ envoi: true });
    try {
      await avantEnvoi();
      const { id } = await api.analyserCv(doc.id, { poste, offre, consentement: accord });
      navigate(`/app/analyse/rapport?id=${id}`);
    } catch (e) {
      setEtat({ erreur: e.message, champs: e.champs });
    }
  };
  return (
    <Modal
      titre={doc.type === 'cv' ? 'Analyser ce CV' : 'Analyser cette lettre'}
      onClose={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button icon="chart" onClick={envoyer} disabled={!accord || etat.envoi}>{etat.envoi ? 'Analyse en cours…' : 'Lancer l’analyse'}</Button>
        </>
      }
    >
      <div className="stack" style={{ '--gap': '12px' }}>
        <p className="muted" style={{ margin: 0 }}>Le document est envoyé tel qu’il est en ce moment. Vous recevez une note sur 100 et des propositions de correction, comme pour un fichier déposé.</p>
        {compterCrochets(donnees) > 0 && <Notice tone="warn" icon="alert">Il reste {compterCrochets(donnees)} passage(s) entre [crochets] : la note sera plus basse tant qu’ils ne sont pas remplis.</Notice>}
        <Field label="Poste visé" value={poste} onChange={(e) => setPoste(e.target.value)} error={etat.champs?.poste} />
        <Field as="textarea" rows={4} label="Offre d’emploi (facultatif)" hint="Collez le texte de l’annonce pour comparer votre document avec elle." value={offre} onChange={(e) => setOffre(e.target.value)} />
        <Checkbox label="J’accepte que ce document soit analysé par la plateforme." checked={accord} onChange={(e) => setAccord(e.target.checked)} />
        {etat.erreur && <Notice tone="danger" icon="alert">{etat.erreur}</Notice>}
      </div>
    </Modal>
  );
}

export default function EditeurCv() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [donnees, setDonnees] = useState(null);
  const [designId, setDesignId] = useState(null);
  const [couleur, setCouleur] = useState(null);
  const [titre, setTitre] = useState('');
  const [statut, setStatut] = useState({ texte: 'Tout est enregistré' });
  const [vue, setVue] = useState('modifier');
  // Ordinateur : le panneau de gauche (formulaire) se replie pour agrandir l'aperçu.
  const [formReplie, setFormReplie] = useState(false);
  const [surligner, setSurligner] = useState(true);
  const [fenetre, setFenetre] = useState(null);
  const sale = useRef(false);
  const minuteur = useRef(null);
  const etatRef = useRef({});
  etatRef.current = { donnees, design: designId, couleur, titre };

  useEffect(() => {
    let actif = true;
    api.cv(id).then((d) => {
      if (!actif) return;
      setDoc(d);
      setDonnees(d.donnees);
      setDesignId(d.design);
      setCouleur(d.couleur);
      setTitre(d.titre);
    }).catch((e) => actif && setErreur(e));
    return () => { actif = false; };
  }, [id]);

  // Enregistrement automatique (sans créer de version), peu après chaque frappe.
  const sauver = useCallback(async (version = false) => {
    clearTimeout(minuteur.current);
    if (!version && !sale.current) return null;
    sale.current = false;
    setStatut({ texte: 'Enregistrement…' });
    try {
      const r = await api.enregistrerCv(id, { ...etatRef.current, version });
      setStatut({ texte: version ? `Version ${r.numero} enregistrée à ${heure(new Date())}` : `Enregistré automatiquement à ${heure(new Date())}`, ok: true });
      if (r.versions) setDoc((d) => ({ ...d, versions: r.versions }));
      return r;
    } catch (e) {
      sale.current = true;
      setStatut({ texte: `Non enregistré : ${e.message}`, erreur: true });
      throw e;
    }
  }, [id]);
  const programmer = () => {
    sale.current = true;
    setStatut({ texte: 'Modifications en cours…' });
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => sauver(false).catch(() => {}), DELAI_AUTO);
  };
  useEffect(() => () => { if (sale.current) sauver(false).catch(() => {}); }, [sauver]);
  useEffect(() => {
    const avant = (e) => { if (sale.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', avant);
    return () => window.removeEventListener('beforeunload', avant);
  }, []);

  const maj = (d) => { setDonnees(d); programmer(); };
  const design = useMemo(() => designParId(designId), [designId]);
  const crochets = useMemo(() => (donnees ? compterCrochets(donnees) : 0), [donnees]);

  if (erreur) return <ErreurChargement error={erreur} />;
  if (!doc || !donnees || !design) return <PageSkeleton />;

  const enregistrer = () => sauver(true).catch(() => {});
  const avantTelechargement = async () => { await sauver(false); };

  return (
    <div className="editeur">
      <div className="editeur-barre">
        <div className="editeur-barre__titre">
          <Link to="/app/documents" className="icon-btn" aria-label="Retour à mes CV et lettres"><Icon name="chevLeft" size={20} /></Link>
          <label className="sr-only" htmlFor="titre-doc">Nom du document</label>
          <input id="titre-doc" className="editeur-titre" value={titre} onChange={(e) => { setTitre(e.target.value); programmer(); }} maxLength={150} />
          <span className={`editeur-statut ${statut.erreur ? 'is-erreur' : ''}`} aria-live="polite">{statut.texte}</span>
        </div>
        <div className="editeur-barre__actions">
          {crochets > 0 ? <Badge tone="warn">{crochets} [ ] à compléter</Badge> : <Badge tone="success">Tout est rempli</Badge>}
          <Button variant="secondary" size="sm" icon="chart" onClick={() => setFenetre('analyser')}>{doc.type === 'cv' ? 'Analyser ce CV' : 'Analyser la lettre'}</Button>
          <Button variant="secondary" size="sm" icon="download" onClick={async () => { await avantTelechargement().catch(() => {}); setFenetre('telecharger'); }}>Télécharger</Button>
          <Button size="sm" icon="check" onClick={enregistrer}>Enregistrer</Button>
        </div>
      </div>

      <div className="editeur-onglets">
        <Segmented stretch label="Affichage" value={vue} onChange={setVue} options={[{ value: 'modifier', label: 'Modifier' }, { value: 'design', label: 'Design' }, { value: 'apercu', label: 'Aperçu' }]} />
      </div>

      <div className={`editeur-corps vue-${vue}${formReplie ? ' form-replie' : ''}`}>
        {formReplie && (
          <button type="button" className="editeur-deplier" onClick={() => setFormReplie(false)} aria-expanded="false" aria-label="Déplier le panneau de modification">
            <Icon name="chevRight" size={18} />
            <span>Modifier</span>
          </button>
        )}
        <div className="editeur-form">
          <button type="button" className="editeur-plier" onClick={() => setFormReplie(true)} aria-expanded="true">
            <Icon name="chevLeft" size={16} /> Replier le panneau
          </button>
          <Card className="editeur-design-carte">
            <ChoixDesign doc={doc} design={design} couleur={couleur} donnees={donnees} onDesign={(v) => { setDesignId(v); programmer(); }} onCouleur={(v) => { setCouleur(v); programmer(); }} />
          </Card>
          <div className="editeur-champs">
            <p className="muted" style={{ margin: 0 }}>Changer de design ou de couleur ne fait rien perdre : votre texte reste le même.</p>
            {doc.type === 'cv' ? <FormulaireCv d={donnees} maj={maj} /> : <FormulaireLettre d={donnees} maj={maj} />}
            <Card tone="tint" className="stack" style={{ '--gap': '6px' }}>
              <strong>Historique</strong>
              <span className="muted" style={{ fontSize: 14 }}>
                {doc.versions?.length || 0} version(s). « Enregistrer » crée une version que vous pouvez restaurer à tout moment.
              </span>
              <Link to={`/app/documents?historique=${doc.id}`} className="link-arrow">Voir l’historique <Icon name="chevRight" size={14} /></Link>
            </Card>
          </div>
        </div>
        <div className="editeur-apercu">
          <div className="editeur-apercu__tete">
            <span className="muted">{design.nom}{couleur ? ` · ${PALETTES[couleur].nom}` : ''}</span>
            <Checkbox label="Surligner les [ ]" checked={surligner} onChange={(e) => setSurligner(e.target.checked)} />
          </div>
          <ApercuCv donnees={donnees} design={design} palette={couleur} surligner={surligner} pageEntiere className="editeur-apercu__page" label="Aperçu de votre document" />
        </div>
      </div>

      {fenetre === 'telecharger' && <ChoixFormat nom={titre} lien={(f) => api.lienCv(doc.id, f)} onClose={() => setFenetre(null)} onFait={() => api.cv(doc.id).then((d) => setDoc((x) => ({ ...x, versions: d.versions }))).catch(() => {})} />}
      {fenetre === 'analyser' && <Analyser doc={doc} donnees={donnees} onClose={() => setFenetre(null)} avantEnvoi={() => sauver(false)} />}
    </div>
  );
}
