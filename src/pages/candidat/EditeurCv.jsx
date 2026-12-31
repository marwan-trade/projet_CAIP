import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { Badge, Button, Checkbox, ErreurChargement, Field, Modal, Notice, PageSkeleton, Segmented } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import ApercuCv from '../../components/ApercuCv.jsx';
import ChoixFormat from '../../components/ChoixFormat.jsx';
import { MASQUABLES, MODELES_CV, LETTRES, METIERS, PALETTES, compterCrochets, designParId } from '../../cv/catalogue.js';

const DELAI_AUTO = 1500;
const heure = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const lignesVersTexte = (l) => (l || []).join('\n');
const texteVersLignes = (t) => String(t).split('\n');
const nbCrochets = (v) => compterCrochets({ v });

// Lecture et écriture d'un champ par son chemin (« experiences.0.missions.1 »).
const lire = (d, chemin) => chemin.split('.').reduce((o, k) => (o == null ? undefined : o[k]), d);
function ecrire(d, chemin, valeur) {
  const cles = chemin.split('.');
  const copie = Array.isArray(d) ? [...d] : { ...d };
  let o = copie;
  for (let i = 0; i < cles.length - 1; i++) {
    const k = cles[i];
    o[k] = Array.isArray(o[k]) ? [...o[k]] : { ...o[k] };
    o = o[k];
  }
  o[cles.at(-1)] = valeur;
  return copie;
}

// Nom lisible d'un champ, pour la fenêtre de modification sur la page.
const NOMS = { nom: 'Nom et prénom', poste: 'Poste visé', tel: 'Téléphone', email: 'E-mail', ville: 'Adresse', profil: 'Profil', competences: 'Compétences (séparées par des virgules)', outils: 'Outils et logiciels', langues: 'Langues', chiffres: 'Chiffres clés (une ligne : valeur | libellé)', destinataire: 'Nom du recruteur', entreprise: 'Entreprise', adresse: 'Adresse de l’entreprise', lieuDate: 'Lieu et date', objet: 'Objet', appel: 'Formule d’appel', politesse: 'Formule de politesse' };
function nomChamp(chemin, d) {
  if (NOMS[chemin]) return NOMS[chemin];
  const m = chemin.split('.');
  if (m[0] === 'experiences') return `Expérience ${+m[1] + 1} — ${m[2] === 'titre' ? 'poste et entreprise' : m[2] === 'dates' ? 'dates' : `mission ${+m[3] + 1}`}`;
  if (m[0] === 'formations') return `Formation ${+m[1] + 1}`;
  if (m[0] === 'paragraphes') return `Paragraphe ${+m[1] + 1}`;
  if (m[0] === 'extra') return d.extra?.titre || 'Rubrique du métier';
  if (m[0] === 'rubriques') return d.rubriques?.[+m[1]]?.titre || `Rubrique ${+m[1] + 1}`;
  return chemin;
}
// Rubrique du panneau de gauche qui contient un champ.
function rubriqueDe(chemin, type) {
  const k = chemin.split('.')[0];
  if (type === 'lettre') return ['nom', 'tel', 'email', 'ville'].includes(k) ? 'coord' : ['destinataire', 'entreprise', 'adresse', 'lieuDate'].includes(k) ? 'dest' : 'lettre';
  if (['nom', 'poste', 'tel', 'email', 'ville'].includes(k)) return 'coord';
  if (['competences', 'outils', 'langues'].includes(k)) return 'comp';
  if (k === 'rubriques') return `rub-${chemin.split('.')[1]}`;
  return k;
}
// Champ d'une liste (une mission, une formation, un paragraphe) : on peut ajouter ou retirer une ligne.
const LISTE = /^(experiences\.\d+\.missions|formations|paragraphes)\.(\d+)$/;

// Zone de texte qui s'agrandit avec son contenu.
function Zone({ label, value, onChange, hint, rows = 2, chemin, ...rest }) {
  const id = useId();
  return <Field id={id} as="textarea" label={label} hint={hint} rows={Math.max(rows, String(value || '').split('\n').length)} value={value || ''} onChange={(e) => onChange(e.target.value)} data-chemin={chemin} {...rest} />;
}
function Ligne({ label, value, onChange, chemin, ...rest }) {
  const id = useId();
  return <Field id={id} label={label} value={value || ''} onChange={(e) => onChange(e.target.value)} data-chemin={chemin} {...rest} />;
}

// Une rubrique du panneau de gauche : en-tête cliquable, œil pour la masquer, compteur de [ ].
function Rubrique({ id, lettre, titre, ouverte, onOuvrir, crochets = 0, masque, onMasquer, children, actions }) {
  return (
    <section className={`rubrique ${ouverte ? 'is-ouverte' : ''} ${masque ? 'is-masquee' : ''}`} id={`rubrique-${id}`}>
      <div className="rubrique__tete">
        <button type="button" className="rubrique__bouton" onClick={() => onOuvrir(ouverte ? null : id)} aria-expanded={ouverte}>
          <span className="rubrique__lettre" aria-hidden="true">{lettre}</span>
          <span className="rubrique__titre">{titre}</span>
          {masque ? <span className="rubrique__etat">masquée</span> : crochets > 0 ? <span className="rubrique__compte">{crochets} [ ]</span> : <span className="rubrique__ok" aria-label="complète"><Icon name="check" size={14} /></span>}
          <Icon name="chevRight" size={16} className="rubrique__chevron" />
        </button>
        {onMasquer && (
          <button type="button" className="rubrique__oeil" onClick={onMasquer} aria-pressed={masque} aria-label={masque ? `Afficher ${titre} sur le CV` : `Masquer ${titre} du CV`} title={masque ? 'Afficher sur le CV' : 'Masquer du CV'}>
            <Icon name="eye" size={16} />
          </button>
        )}
      </div>
      {ouverte && (
        <div className="rubrique__corps">
          {children}
          {actions && <div className="rubrique__actions">{actions}</div>}
        </div>
      )}
    </section>
  );
}

// ---------- Rubriques d'un CV ----------
function rubriquesCv(d) {
  const exp = d.experiences || [];
  return [
    { id: 'coord', lettre: 'C', titre: 'Coordonnées', crochets: nbCrochets([d.nom, d.poste, d.tel, d.email, d.ville]) },
    { id: 'profil', lettre: 'P', titre: 'Profil', crochets: nbCrochets(d.profil), masquable: 'profil' },
    { id: 'experiences', lettre: 'E', titre: `Expérience (${exp.length})`, crochets: nbCrochets(exp) },
    { id: 'formations', lettre: 'F', titre: 'Formation', crochets: nbCrochets(d.formations), masquable: 'formations' },
    { id: 'comp', lettre: 'S', titre: 'Compétences, outils, langues', crochets: nbCrochets([d.competences, d.outils, d.langues]) },
    { id: 'extra', lettre: 'M', titre: d.extra?.titre || 'Rubrique du métier', crochets: nbCrochets(d.extra?.texte), masquable: 'extra' },
    { id: 'chiffres', lettre: '#', titre: 'Chiffres clés', crochets: nbCrochets(d.chiffres), masquable: 'chiffres' },
    ...(d.rubriques || []).map((r, i) => ({ id: `rub-${i}`, lettre: '+', titre: r.titre || `Rubrique ${i + 1}`, crochets: nbCrochets(r.texte) })),
  ];
}

function FormulaireCv({ d, maj, ouverte, onOuvrir }) {
  const champ = (k) => (v) => maj({ ...d, [k]: v });
  const exp = d.experiences || [];
  const majExp = (i, e) => maj({ ...d, experiences: exp.map((x, j) => (j === i ? e : x)) });
  const deplacer = (liste, cle, i, sens) => {
    const l = [...liste];
    [l[i], l[i + sens]] = [l[i + sens], l[i]];
    maj({ ...d, [cle]: l });
  };
  const rub = d.rubriques || [];
  const majRub = (i, r) => maj({ ...d, rubriques: rub.map((x, j) => (j === i ? r : x)) });
  const masques = d.masquer || [];
  const basculer = (k) => maj({ ...d, masquer: masques.includes(k) ? masques.filter((x) => x !== k) : [...masques, k] });
  const r = Object.fromEntries(rubriquesCv(d).map((x) => [x.id, x]));
  const props = (id) => ({ ...r[id], ouverte: ouverte === id, onOuvrir, ...(r[id].masquable ? { masque: masques.includes(r[id].masquable), onMasquer: () => basculer(r[id].masquable) } : {}) });
  return (
    <>
      <Rubrique {...props('coord')}>
        <Ligne label="Nom et prénom" value={d.nom} onChange={champ('nom')} chemin="nom" />
        <Ligne label="Poste visé" value={d.poste} onChange={champ('poste')} chemin="poste" />
        <Ligne label="Téléphone" value={d.tel} onChange={champ('tel')} inputMode="tel" chemin="tel" />
        <Ligne label="E-mail" value={d.email} onChange={champ('email')} inputMode="email" chemin="email" />
        <Ligne label="Adresse" value={d.ville} onChange={champ('ville')} chemin="ville" />
      </Rubrique>
      <Rubrique {...props('profil')}>
        <Zone label="Résumé en 2 ou 3 lignes" value={d.profil} onChange={champ('profil')} rows={3} chemin="profil" />
      </Rubrique>
      <Rubrique {...props('experiences')} actions={<Button variant="secondary" size="sm" icon="plus" onClick={() => maj({ ...d, experiences: [...exp, { titre: '[Poste] — [Entreprise]', dates: '[Année – Année]', missions: ['[Ce que vous avez fait, avec un chiffre]'] }] })}>Ajouter une expérience</Button>}>
        {exp.map((e, i) => (
          <div key={i} className="rubrique__bloc">
            <div className="rubrique__bloc-tete">
              <strong>Expérience {i + 1}</strong>
              <span className="row" style={{ '--gap': '2px' }}>
                <button type="button" className="icon-btn" aria-label="Monter" disabled={i === 0} onClick={() => deplacer(exp, 'experiences', i, -1)}><Icon name="arrowUp" size={15} /></button>
                <button type="button" className="icon-btn" aria-label="Descendre" disabled={i === exp.length - 1} onClick={() => deplacer(exp, 'experiences', i, 1)}><Icon name="arrowDown" size={15} /></button>
                <button type="button" className="icon-btn" aria-label={`Supprimer l’expérience ${i + 1}`} onClick={() => maj({ ...d, experiences: exp.filter((_, j) => j !== i) })}><Icon name="trash" size={15} /></button>
              </span>
            </div>
            <Ligne label="Poste et entreprise" value={e.titre} onChange={(v) => majExp(i, { ...e, titre: v })} chemin={`experiences.${i}.titre`} />
            <Ligne label="Dates" value={e.dates} onChange={(v) => majExp(i, { ...e, dates: v })} chemin={`experiences.${i}.dates`} />
            <Zone label="Missions" hint="Une mission par ligne. Commencez par un verbe et donnez un chiffre." value={lignesVersTexte(e.missions)} onChange={(v) => majExp(i, { ...e, missions: texteVersLignes(v) })} rows={3} chemin={`experiences.${i}.missions`} />
          </div>
        ))}
      </Rubrique>
      <Rubrique {...props('formations')}>
        <Zone label="Diplômes" hint="Un diplôme par ligne : diplôme · établissement · année." value={lignesVersTexte(d.formations)} onChange={(v) => maj({ ...d, formations: texteVersLignes(v) })} rows={2} chemin="formations" />
      </Rubrique>
      <Rubrique {...props('comp')}>
        <Zone label="Compétences" hint="Séparées par des virgules." value={d.competences} onChange={champ('competences')} chemin="competences" />
        <Zone label="Outils et logiciels" value={d.outils} onChange={champ('outils')} chemin="outils" />
        <Zone label="Langues" hint="Ex. Français (courant), Anglais (intermédiaire)" value={d.langues} onChange={champ('langues')} chemin="langues" />
        <div className="rubrique__oeils">
          {['competences', 'outils', 'langues'].map((k) => (
            <Checkbox key={k} label={`Afficher ${MASQUABLES[k].toLowerCase()}`} checked={!masques.includes(k)} onChange={() => basculer(k)} />
          ))}
        </div>
      </Rubrique>
      <Rubrique {...props('extra')}>
        <Ligne label="Titre de la rubrique" value={d.extra?.titre} onChange={(v) => maj({ ...d, extra: { ...d.extra, titre: v } })} chemin="extra.titre" />
        <Zone label="Contenu" hint="Une ligne par élément." value={d.extra?.texte} onChange={(v) => maj({ ...d, extra: { ...d.extra, texte: v } })} chemin="extra.texte" />
      </Rubrique>
      <Rubrique {...props('chiffres')}>
        <Zone label="Vos résultats en chiffres" hint="Une ligne par chiffre : valeur | libellé. Ex. « 120 | clients par jour ». Trois ou quatre au plus. Affichés par les designs qui ont un bloc de chiffres." value={d.chiffres} onChange={champ('chiffres')} rows={3} chemin="chiffres" />
      </Rubrique>
      {rub.map((x, i) => (
        <Rubrique key={i} {...props(`rub-${i}`)} actions={
          <span className="row" style={{ '--gap': '6px' }}>
            <Button variant="outline" size="sm" disabled={i === 0} onClick={() => deplacer(rub, 'rubriques', i, -1)}>Monter</Button>
            <Button variant="outline" size="sm" disabled={i === rub.length - 1} onClick={() => deplacer(rub, 'rubriques', i, 1)}>Descendre</Button>
            <Button variant="outline" size="sm" icon="trash" onClick={() => maj({ ...d, rubriques: rub.filter((_, j) => j !== i) })}>Retirer</Button>
          </span>
        }>
          <Ligne label="Titre de la rubrique" value={x.titre} onChange={(v) => majRub(i, { ...x, titre: v })} chemin={`rubriques.${i}.titre`} />
          <Zone label="Contenu" hint="Une ligne par élément." value={x.texte} onChange={(v) => majRub(i, { ...x, texte: v })} chemin={`rubriques.${i}.texte`} />
        </Rubrique>
      ))}
      {rub.length < 8 && (
        <button type="button" className="rubrique-ajout" onClick={() => { maj({ ...d, rubriques: [...rub, { titre: 'Nouvelle rubrique', texte: '' }] }); onOuvrir(`rub-${rub.length}`); }}>
          <Icon name="plus" size={16} /> Ajouter une rubrique
          <span className="muted">bénévolat, permis, centres d’intérêt…</span>
        </button>
      )}
    </>
  );
}

// ---------- Rubriques d'une lettre ----------
function rubriquesLettre(d) {
  return [
    { id: 'coord', lettre: 'C', titre: 'Vos coordonnées', crochets: nbCrochets([d.nom, d.tel, d.email, d.ville]) },
    { id: 'dest', lettre: 'D', titre: 'Destinataire', crochets: nbCrochets([d.destinataire, d.entreprise, d.adresse, d.lieuDate]) },
    { id: 'lettre', lettre: 'L', titre: 'Lettre', crochets: nbCrochets([d.objet, d.appel, d.paragraphes, d.politesse]) },
  ];
}
function FormulaireLettre({ d, maj, ouverte, onOuvrir }) {
  const champ = (k) => (v) => maj({ ...d, [k]: v });
  const p = d.paragraphes || [];
  const aides = ['Vous : le poste, où vous avez vu l’offre, pourquoi vous.', 'Eux : ce que vous apportez à l’entreprise, avec un exemple.', 'Nous : disponibilité et demande d’entretien.'];
  const r = Object.fromEntries(rubriquesLettre(d).map((x) => [x.id, { ...x, ouverte: ouverte === x.id, onOuvrir }]));
  return (
    <>
      <Rubrique {...r.coord}>
        <Ligne label="Nom et prénom" value={d.nom} onChange={champ('nom')} chemin="nom" />
        <Ligne label="Téléphone" value={d.tel} onChange={champ('tel')} chemin="tel" />
        <Ligne label="E-mail" value={d.email} onChange={champ('email')} chemin="email" />
        <Ligne label="Adresse" value={d.ville} onChange={champ('ville')} chemin="ville" />
      </Rubrique>
      <Rubrique {...r.dest}>
        <Ligne label="Nom du recruteur" value={d.destinataire} onChange={champ('destinataire')} chemin="destinataire" />
        <Ligne label="Entreprise" value={d.entreprise} onChange={champ('entreprise')} chemin="entreprise" />
        <Ligne label="Adresse de l’entreprise" value={d.adresse} onChange={champ('adresse')} chemin="adresse" />
        <Ligne label="Lieu et date" value={d.lieuDate} onChange={champ('lieuDate')} chemin="lieuDate" />
      </Rubrique>
      <Rubrique {...r.lettre} actions={p.length < 8 && <Button variant="secondary" size="sm" icon="plus" onClick={() => maj({ ...d, paragraphes: [...p, ''] })}>Ajouter un paragraphe</Button>}>
        <Ligne label="Objet" value={d.objet} onChange={champ('objet')} chemin="objet" />
        <Ligne label="Formule d’appel" value={d.appel} onChange={champ('appel')} chemin="appel" />
        {p.map((x, i) => (
          <div key={i} className="stack" style={{ '--gap': '4px' }}>
            <Zone label={`Paragraphe ${i + 1}`} hint={aides[i]} value={x} onChange={(v) => maj({ ...d, paragraphes: p.map((y, j) => (j === i ? v : y)) })} rows={3} chemin={`paragraphes.${i}`} />
            {p.length > 1 && <Button variant="outline" size="sm" icon="trash" onClick={() => maj({ ...d, paragraphes: p.filter((_, j) => j !== i) })}>Retirer ce paragraphe</Button>}
          </div>
        ))}
        <Zone label="Formule de politesse" value={d.politesse} onChange={champ('politesse')} chemin="politesse" />
      </Rubrique>
    </>
  );
}

// ---------- Modification directement sur la page ----------
function EditionSurPage({ chemins, position, d, maj, onFermer, onVoir }) {
  const premier = useRef(null);
  useEffect(() => { premier.current?.focus(); premier.current?.select?.(); }, [chemins.join('|')]);
  const ligne = chemins.length === 1 && chemins[0].match(LISTE);
  const ajouter = () => {
    const [, liste, i] = ligne;
    const l = [...(lire(d, liste) || [])];
    l.splice(+i + 1, 0, '');
    maj(ecrire(d, liste, l), `${liste}.${+i + 1}`);
  };
  const retirer = () => {
    const [, liste, i] = ligne;
    maj(ecrire(d, liste, (lire(d, liste) || []).filter((_, j) => j !== +i)), null);
    onFermer();
  };
  return (
    <div className="edition-page" style={{ top: position.top, left: position.left }} role="dialog" aria-label="Modifier ce texte" onKeyDown={(e) => { if (e.key === 'Escape') onFermer(); }}>
      <div className="edition-page__barre">
        <strong>Modifier sur le CV</strong>
        <button type="button" className="icon-btn" onClick={onFermer} aria-label="Fermer"><Icon name="close" size={16} /></button>
      </div>
      {chemins.slice(0, 4).map((c, i) => {
        const v = lire(d, c);
        const long = String(v || '').length > 60 || /profil|paragraphes|missions|competences|outils|langues|texte/.test(c);
        const Ctl = long ? 'textarea' : 'input';
        return (
          <label key={c} className="edition-page__champ">
            <span>{nomChamp(c, d)}</span>
            <Ctl ref={i === 0 ? premier : undefined} className="field__control" rows={long ? Math.min(6, Math.max(2, Math.ceil(String(v || '').length / 48))) : undefined} value={v || ''} onChange={(e) => maj(ecrire(d, c, e.target.value), c)} />
          </label>
        );
      })}
      <div className="edition-page__actions">
        {ligne && <Button size="sm" variant="outline" icon="plus" onClick={ajouter}>Ligne en dessous</Button>}
        {ligne && <Button size="sm" variant="outline" icon="trash" onClick={retirer}>Retirer la ligne</Button>}
        <button type="button" className="link-arrow" onClick={onVoir}>Voir dans le panneau <Icon name="chevRight" size={14} /></button>
        <Button size="sm" onClick={onFermer}>Terminé</Button>
      </div>
    </div>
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
  const [vue, setVue] = useState('apercu');
  const [gaucheReplie, setGaucheReplie] = useState(false);
  const [ouverte, setOuverte] = useState('coord');
  const [zoom, setZoom] = useState(100);
  const [surligner, setSurligner] = useState(true);
  const [fenetre, setFenetre] = useState(null);
  const [edition, setEdition] = useState(null); // { chemins, top, left }
  const scene = useRef(null);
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
      setStatut({ texte: version ? `Version ${r.numero} enregistrée à ${heure(new Date())}` : `Enregistré à ${heure(new Date())}`, ok: true });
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

  // Clic sur un texte du CV : la petite fenêtre s'ouvre juste en dessous.
  const placer = (el) => {
    const s = scene.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const largeur = Math.min(380, s.width - 16);
    return { top: r.bottom - s.top + scene.current.scrollTop + 8, left: Math.max(8, Math.min(r.left - s.left, s.width - largeur - 8)) };
  };
  const ouvrirEdition = (chemins, el) => {
    setEdition({ chemins, ...placer(el) });
    setOuverte(rubriqueDe(chemins[0], doc.type));
  };
  const voirDansPanneau = () => {
    const c = edition?.chemins[0];
    setEdition(null);
    setGaucheReplie(false);
    setVue('modifier');
    if (!c) return;
    setOuverte(rubriqueDe(c, doc.type));
    setTimeout(() => {
      const base = c.replace(/\.\d+$/, '');
      const champ = document.querySelector(`[data-chemin="${c}"]`) || document.querySelector(`[data-chemin="${base}"]`);
      champ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      champ?.focus({ preventScroll: true });
    }, 80);
  };

  if (erreur) return <ErreurChargement error={erreur} />;
  if (!doc || !donnees || !design) return <PageSkeleton />;

  const enregistrer = () => sauver(true).catch(() => {});
  const rubriques = doc.type === 'cv' ? rubriquesCv(donnees) : rubriquesLettre(donnees);
  const ouvrirRubrique = (r) => { setGaucheReplie(false); setOuverte(r); };

  return (
    <div className="editeur editeur--mixte">
      <div className="editeur-barre">
        <div className="editeur-barre__titre">
          <Link to="/app/documents" className="icon-btn" aria-label="Retour à mes CV et lettres"><Icon name="chevLeft" size={20} /></Link>
          <span className="stack" style={{ '--gap': '0px', minWidth: 0, flex: 1 }}>
            <label className="sr-only" htmlFor="titre-doc">Nom du document</label>
            <input id="titre-doc" className="editeur-titre" value={titre} onChange={(e) => { setTitre(e.target.value); programmer(); }} maxLength={150} />
            <span className={`editeur-statut ${statut.erreur ? 'is-erreur' : ''}`} aria-live="polite">Design {design.nom} · {statut.texte}</span>
          </span>
        </div>
        <div className="editeur-barre__actions">
          {crochets > 0 ? <Badge tone="warn">{crochets} [ ] à compléter</Badge> : <Badge tone="success">Tout est rempli</Badge>}
          <Button variant="secondary" size="sm" icon="chart" onClick={() => setFenetre('analyser')}>{doc.type === 'cv' ? 'Analyser ce CV' : 'Analyser la lettre'}</Button>
          <Button variant="secondary" size="sm" icon="download" onClick={async () => { await sauver(false).catch(() => {}); setFenetre('telecharger'); }}>Télécharger PDF / Word</Button>
          <Button size="sm" icon="check" onClick={enregistrer}>Enregistrer</Button>
        </div>
      </div>

      <div className="editeur-onglets">
        <Segmented stretch label="Affichage" value={vue} onChange={setVue} options={[{ value: 'modifier', label: 'Rubriques' }, { value: 'apercu', label: 'Sur le CV' }, { value: 'design', label: 'Design' }]} />
      </div>

      <div className={`editeur-mixte vue-${vue}${gaucheReplie ? ' gauche-replie' : ''}`}>
        {/* Gauche : les rubriques (repliable) */}
        <aside className="editeur-panneau editeur-panneau--gauche" aria-label="Rubriques">
          {gaucheReplie ? (
            <div className="editeur-rail">
              <button type="button" className="editeur-panneau__plier" onClick={() => setGaucheReplie(false)} aria-expanded="false" aria-label="Déplier les rubriques" title="Déplier les rubriques"><Icon name="chevRight" size={16} /></button>
              {rubriques.map((r) => (
                <button key={r.id} type="button" className={`editeur-rail__bouton ${r.crochets > 0 ? 'a-completer' : ''}`} onClick={() => ouvrirRubrique(r.id)} title={r.titre} aria-label={r.titre}>{r.lettre}</button>
              ))}
            </div>
          ) : (
            <>
              <div className="editeur-panneau__tete">
                <strong>Rubriques</strong>
                <button type="button" className="editeur-panneau__plier" onClick={() => setGaucheReplie(true)} aria-expanded="true" aria-label="Replier les rubriques" title="Replier les rubriques"><Icon name="chevLeft" size={16} /></button>
              </div>
              <div className="editeur-panneau__corps">
                {doc.type === 'cv'
                  ? <FormulaireCv d={donnees} maj={maj} ouverte={ouverte} onOuvrir={setOuverte} />
                  : <FormulaireLettre d={donnees} maj={maj} ouverte={ouverte} onOuvrir={setOuverte} />}
                <div className="editeur-historique">
                  <Icon name="clock" size={16} />
                  <span>{doc.versions?.length || 0} version(s) · « Enregistrer » en crée une nouvelle.</span>
                  <Link to={`/app/documents?historique=${doc.id}`} className="link-arrow">Historique <Icon name="chevRight" size={14} /></Link>
                </div>
              </div>
            </>
          )}
        </aside>

        {/* Centre : la page, cliquable */}
        <main className="editeur-scene" ref={scene} onClick={(e) => { if (e.target === e.currentTarget) setEdition(null); }}>
          <div className="editeur-scene__outils">
            <span className="editeur-zoom" role="group" aria-label="Zoom">
              <button type="button" onClick={() => setZoom((z) => Math.max(50, z - 10))} aria-label="Réduire">−</button>
              <strong>{zoom} %</strong>
              <button type="button" onClick={() => setZoom((z) => Math.min(140, z + 10))} aria-label="Agrandir">+</button>
            </span>
            <span className="editeur-astuce"><Icon name="info" size={15} /> Cliquez sur un texte du CV pour le modifier</span>
            <Checkbox label="Surligner les [ ]" checked={surligner} onChange={(e) => setSurligner(e.target.checked)} />
          </div>
          <div className="editeur-scene__page" style={{ width: `min(100%, ${Math.round(7.94 * zoom)}px)` }}>
            <ApercuCv donnees={donnees} design={design} palette={couleur} surligner={surligner} pageEntiere label="Votre document : cliquez sur un texte pour le modifier" onChamp={ouvrirEdition} selection={edition?.chemins.join('|')} />
          </div>
          {edition && (
            <EditionSurPage
              chemins={edition.chemins}
              position={edition}
              d={donnees}
              maj={(d, nouveau) => {
                maj(d);
                if (nouveau) setEdition((x) => ({ ...x, chemins: [nouveau] }));
              }}
              onFermer={() => setEdition(null)}
              onVoir={voirDansPanneau}
            />
          )}
        </main>

        {/* Droite : design et couleurs */}
        <aside className="editeur-panneau editeur-panneau--droite" aria-label="Design">
          <div className="editeur-panneau__corps">
            <ChoixDesign doc={doc} design={design} couleur={couleur} donnees={donnees} onDesign={(v) => { setDesignId(v); programmer(); }} onCouleur={(v) => { setCouleur(v); programmer(); }} />
            <p className="muted" style={{ fontSize: 13, margin: '12px 0 0' }}>Changer de design ou de couleur ne fait rien perdre : votre texte reste le même.</p>
          </div>
        </aside>
      </div>

      {fenetre === 'telecharger' && <ChoixFormat nom={titre} lien={(f) => api.lienCv(doc.id, f)} onClose={() => setFenetre(null)} onFait={() => api.cv(doc.id).then((d) => setDoc((x) => ({ ...x, versions: d.versions }))).catch(() => {})} />}
      {fenetre === 'analyser' && <Analyser doc={doc} donnees={donnees} onClose={() => setFenetre(null)} avantEnvoi={() => sauver(false)} />}
    </div>
  );
}
