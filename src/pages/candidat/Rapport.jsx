import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { dateCourte, jourMois } from '../../format.js';
import { useAsync } from '../../hooks/useAsync.js';
import { Badge, Button, Card, Chips, Notice, PageHeader, PageSkeleton, Segmented } from '../../components/ui.jsx';
import { ScoreGauge, VersionBars } from '../../components/Progressions.jsx';
import { Swoosh } from '../../components/Brand.jsx';
import Icon from '../../components/Icon.jsx';

const NOM_DOC = { cv: 'CV', lettre: 'Lettre' };
const A_COMPLETER = /\[[^\]]{2,30}\]/;

function Liste({ items, icon, tone }) {
  return (
    <ul className="bullet-list">
      {items.map((t) => (
        <li key={t}><Icon name={icon} size={18} stroke={2.5} className={`text-${tone}`} />{t}</li>
      ))}
    </ul>
  );
}

// Le texte proposé, avec les éléments à compléter ([nombre]…) mis en évidence.
function TexteAvecTrous({ texte }) {
  const morceaux = String(texte).split(/(\[[^\]]{2,30}\])/g);
  return morceaux.map((m, i) => (A_COMPLETER.test(m) ? <mark key={i} className="trou">{m}</mark> : <span key={i}>{m}</span>));
}

// Détail de la note : un critère par ligne, points obtenus sur le maximum.
function Grille({ criteres }) {
  return (
    <ul className="grille">
      {criteres.map((c) => (
        <li key={c.nom} className={c.ok ? 'is-ok' : c.points === 0 ? 'is-ko' : 'is-mid'}>
          <span className="grille__nom">{c.nom}</span>
          <span className="grille__barre" aria-hidden="true"><span style={{ width: `${(c.points / c.max) * 100}%` }} /></span>
          <span className="grille__pts">{c.points}<span className="muted">/{c.max}</span></span>
        </li>
      ))}
    </ul>
  );
}

function Proposition({ p, onChange }) {
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState(p.texteFinal || p.apres || '');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [copie, setCopie] = useState(false);
  const aTrous = A_COMPLETER.test(texte);

  useEffect(() => { setTexte(p.texteFinal || p.apres || ''); }, [p.texteFinal, p.apres]);

  const envoyer = async (champs) => {
    setErreur('');
    setEnvoi(true);
    try {
      const maj = await api.majProposition(p.id, champs);
      onChange(maj);
      setEdition(false);
    } catch (e) {
      setErreur(e.message);
    } finally {
      setEnvoi(false);
    }
  };
  const accepter = () => (A_COMPLETER.test(texte) ? setEdition(true) : envoyer({ statut: 'acceptee', texte }));
  const copier = async () => {
    try { await navigator.clipboard.writeText(p.texteFinal); setCopie(true); setTimeout(() => setCopie(false), 1800); } catch { /* presse-papiers indisponible */ }
  };

  return (
    <li className={`prop prop--${p.statut}`}>
      <div className="prop__tete">
        <Badge tone={p.statut === 'acceptee' ? 'success' : p.statut === 'refusee' ? 'neutral' : 'warn'}>
          {p.statut === 'acceptee' ? 'Acceptée' : p.statut === 'refusee' ? 'Refusée' : p.statut === 'proposee' ? 'Proposition' : 'À réécrire'}
        </Badge>
        <span className="muted prop__raison">{p.raison}</span>
      </div>

      <p className="prop__avant"><span className="prop__label">Votre phrase</span>{p.avant}</p>

      {p.statut === 'a_proposer' && <p className="muted prop__attente">Pas encore de proposition pour cette phrase.</p>}

      {p.apres && p.statut !== 'a_proposer' && !edition && (
        <p className="prop__apres">
          <span className="prop__label">{p.statut === 'acceptee' ? 'Nouvelle phrase' : 'Proposition'}</span>
          <TexteAvecTrous texte={p.statut === 'acceptee' ? p.texteFinal : p.apres} />
        </p>
      )}

      {edition && (
        <div className="prop__edition">
          <label className="prop__label" htmlFor={`prop-${p.id}`}>Votre version</label>
          <textarea id={`prop-${p.id}`} className="field__control" rows={2} value={texte} onChange={(e) => setTexte(e.target.value)} />
          {aTrous && <span className="field__hint">Remplacez les éléments entre crochets par votre vraie information, par exemple [nombre] → 120.</span>}
        </div>
      )}

      {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}

      <div className="prop__actions">
        {p.statut === 'proposee' && !edition && (
          <>
            <Button size="sm" icon="check" onClick={accepter} disabled={envoi}>{A_COMPLETER.test(p.apres) ? 'Compléter et accepter' : 'Accepter'}</Button>
            <Button size="sm" variant="secondary" onClick={() => setEdition(true)} disabled={envoi}>Modifier</Button>
            <Button size="sm" variant="secondary" onClick={() => envoyer({ statut: 'refusee' })} disabled={envoi}>Refuser</Button>
          </>
        )}
        {edition && (
          <>
            <Button size="sm" icon="check" onClick={() => envoyer({ statut: 'acceptee', texte })} disabled={envoi || !texte.trim() || aTrous}>Valider ma version</Button>
            <Button size="sm" variant="secondary" onClick={() => { setEdition(false); setTexte(p.texteFinal || p.apres); setErreur(''); }}>Annuler</Button>
          </>
        )}
        {p.statut === 'acceptee' && !edition && (
          <>
            <Button size="sm" variant="secondary" onClick={() => setEdition(true)}>Modifier</Button>
            <button type="button" className="lien-discret" onClick={copier}>{copie ? 'Copiée' : 'Copier la phrase'}</button>
            <button type="button" className="lien-discret" onClick={() => envoyer({ statut: 'proposee' })}>Annuler mon choix</button>
          </>
        )}
        {p.statut === 'refusee' && (
          <button type="button" className="lien-discret" onClick={() => envoyer({ statut: 'proposee' })}>Revoir la proposition</button>
        )}
      </div>
    </li>
  );
}

export default function Rapport() {
  const [params] = useSearchParams();
  const id = params.get('id') || 'derniere';
  const { data: r, loading, error, setData } = useAsync(() => api.rapport(id), [id]);
  const [filtre, setFiltre] = useState('Toutes');
  const [onglet, setOnglet] = useState('phrases'); // utilisé sur mobile
  const [doc, setDoc] = useState(null);
  const [erreur, setErreur] = useState('');
  const [demande, setDemande] = useState(false);

  if (error && !r) return <Notice tone="danger" icon="alert">{error.message}</Notice>;
  if (loading || !r) return <PageSkeleton />;
  if (r.vide) {
    return (
      <>
        <PageHeader back={{ to: '/app', label: 'Tableau de bord' }} title="Rapport d’analyse" />
        <Card className="empty">
          <strong>Vous n’avez pas encore d’analyse.</strong>
          <span className="muted">Déposez votre CV, votre lettre, ou les deux : votre rapport s’affichera ici en moins d’une minute.</span>
          <Button to="/app/analyse/nouvelle" icon="upload">Analyser mes documents</Button>
        </Card>
      </>
    );
  }

  const docs = ['cv', 'lettre'].filter((d) => (d === 'cv' ? r.scoreCv !== null : r.scoreLettre !== null));
  const courant = doc && docs.includes(doc) ? doc : docs[0];
  const detail = r.detail?.[courant] || null;
  const score = courant === 'lettre' ? r.scoreLettre : r.scoreCv;
  const fichier = r.fichiers?.[courant];
  const props = r.propositions.filter((p) => p.document === courant);
  const aProposer = props.filter((p) => p.statut === 'a_proposer').length;
  const acceptees = props.filter((p) => p.statut === 'acceptee').length;
  const recosDoc = r.recommandations.filter((x) => x.document === courant || docs.length === 1);
  const recos = recosDoc.filter((x) => filtre === 'Toutes' || x.priorite === filtre);
  const nbCorrige = recosDoc.filter((x) => x.corrigee).length;
  const ecart = r.scorePrecedent === null ? null : r.score - r.scorePrecedent;
  const nom = NOM_DOC[courant].toLowerCase();

  const maj = async (reco, champs) => {
    setErreur('');
    setData((d) => ({ ...d, recommandations: d.recommandations.map((x) => (x.id === reco.id ? { ...x, ...champs } : x)) }));
    try {
      await api.majRecommandation(reco.id, champs);
    } catch (e) {
      setErreur(e.message);
      setData((d) => ({ ...d, recommandations: d.recommandations.map((x) => (x.id === reco.id ? reco : x)) }));
    }
  };
  const noter = async (note) => {
    setData((d) => ({ ...d, note }));
    await api.noterAnalyse(r.id, note).catch((e) => setErreur(e.message));
  };
  const majProposition = (p) => setData((d) => ({ ...d, propositions: d.propositions.map((x) => (x.id === p.id ? p : x)) }));
  const proposer = async () => {
    setErreur('');
    setDemande(true);
    try {
      const res = await api.proposerReecritures(r.id, courant);
      setData((d) => ({ ...d, propositions: res.propositions, ia: { ...d.ia, restantes: Math.max(0, d.ia.restantes - 1) } }));
    } catch (e) {
      setErreur(e.message);
    } finally {
      setDemande(false);
    }
  };

  return (
    <>
      <PageHeader
        back={{ to: '/app', label: 'Tableau de bord' }}
        title="Rapport d’analyse"
        subtitle={`${r.documents} · ${r.poste} · ${dateCourte(r.date)}`}
        actions={
          <>
            <Button to="/app/accompagnement" variant="secondary">Demander l’avis d’un conseiller</Button>
            <Button to="/app/analyse/nouvelle" icon="upload">Nouvelle version</Button>
          </>
        }
      />

      {docs.length > 1 && (
        <Segmented
          label="Document analysé"
          value={courant}
          onChange={setDoc}
          options={docs.map((d) => ({ value: d, label: `${NOM_DOC[d]} · ${d === 'cv' ? r.scoreCv : r.scoreLettre}/100` }))}
        />
      )}

      <div className="split report">
        <div className="stack report__side" style={{ flex: '1 1 300px' }}>
          <Card tone="night" className="score-card rise" style={{ '--i': 1 }}>
            <Swoosh />
            <div className="row" style={{ '--gap': '18px' }}>
              <ScoreGauge score={score} />
              <div className="stack" style={{ '--gap': '8px' }}>
                <span className="eyebrow eyebrow--light">Note {courant === 'cv' ? 'du CV' : 'de la lettre'}</span>
                <strong className="score-card__verdict">{detail?.verdict || r.verdict}</strong>
                {docs.length > 1 && <span className="score-card__global">Note globale : {r.score}/100</span>}
                {ecart !== null && <Badge tone="glow">{ecart >= 0 ? '+' : ''}{ecart} depuis la v{r.version - 1}</Badge>}
              </div>
            </div>
            {r.versions.length > 1 && <VersionBars onDark items={r.versions.map((v) => ({ label: `${v.label} · ${jourMois(v.date)}`, value: v.score }))} />}
          </Card>

          <div className="report__mobile-tabs">
            <Segmented
              stretch
              size="sm"
              label="Sections du rapport"
              value={onglet}
              onChange={setOnglet}
              options={[
                { value: 'phrases', label: 'Phrases' },
                { value: 'reco', label: 'Conseils' },
                { value: 'note', label: 'Détail' },
              ]}
            />
          </div>

          {detail?.criteres?.length > 0 && (
            <Card className={`rise report__panel${onglet === 'note' ? ' is-shown' : ''}`} style={{ '--i': 2 }}>
              <h2 className="card__title">Détail de la note</h2>
              <Grille criteres={detail.criteres} />
              <span className="muted grille__legende">La note vient d’une grille fixe : le même document obtient toujours la même note.</span>
            </Card>
          )}

          {r.detail?.offre && (
            <Card className={`rise report__panel${onglet === 'note' ? ' is-shown' : ''}`} style={{ '--i': 3 }}>
              <div className="card__head">
                <h2 className="card__title">Comparaison avec l’offre</h2>
                <Badge tone={r.detail.offre.taux >= 70 ? 'success' : r.detail.offre.taux >= 50 ? 'warn' : 'danger'}>{r.detail.offre.taux} %</Badge>
              </div>
              {r.detail.offre.manquants.length > 0 && (
                <div className="stack" style={{ '--gap': '8px' }}>
                  <span className="prop__label">Absents de vos documents</span>
                  <div className="mots">{r.detail.offre.manquants.map((m) => <span key={m} className="mot mot--manque">{m}</span>)}</div>
                </div>
              )}
              {r.detail.offre.presents.length > 0 && (
                <div className="stack" style={{ '--gap': '8px' }}>
                  <span className="prop__label">Déjà présents</span>
                  <div className="mots">{r.detail.offre.presents.map((m) => <span key={m} className="mot mot--ok">{m}</span>)}</div>
                </div>
              )}
              <span className="muted grille__legende">N’ajoutez que les compétences que vous avez réellement.</span>
            </Card>
          )}

          <Card className={`rise report__panel${onglet === 'note' ? ' is-shown' : ''}`} style={{ '--i': 4 }}>
            <h2 className="card__title">Points forts</h2>
            <Liste items={detail?.forts?.length ? detail.forts : r.pointsForts} icon="check" tone="success" />
            {(detail?.faibles || r.aCorriger).length > 0 && (
              <>
                <h2 className="card__title">Points à corriger</h2>
                <Liste items={detail?.faibles || r.aCorriger} icon="alert" tone="warn" />
              </>
            )}
          </Card>
        </div>

        <div className="stack" style={{ flex: '2 1 440px' }}>
          <Card className={`rise report__panel${onglet === 'phrases' ? ' is-shown' : ''}`} style={{ '--i': 2 }}>
            <div className="card__head">
              <div className="stack" style={{ '--gap': '4px' }}>
                <h2 className="card__title">Phrases à améliorer <span className="muted">({acceptees} / {props.length} acceptées)</span></h2>
                <span className="muted" style={{ fontSize: 14 }}>Vous gardez la main : acceptez, modifiez ou refusez chaque proposition.</span>
              </div>
              {aProposer > 0 && r.ia.active && (
                <Button size="sm" icon="shuffle" onClick={proposer} disabled={demande || r.ia.restantes === 0}>
                  {demande ? 'Réécriture en cours…' : `Proposer des réécritures (${aProposer})`}
                </Button>
              )}
            </div>

            {aProposer > 0 && !r.ia.active && (
              <Notice tone="info" icon="info">Les propositions de réécriture automatiques seront bientôt disponibles. En attendant, suivez les conseils ci-dessous ou demandez l’avis d’un conseiller.</Notice>
            )}
            {aProposer > 0 && r.ia.active && r.ia.restantes === 0 && (
              <Notice tone="warn" icon="clock">Vous avez utilisé toutes vos demandes de réécriture pour aujourd’hui. Réessayez demain.</Notice>
            )}

            {props.length === 0 ? (
              <p className="muted">Aucune phrase faible repérée dans votre {nom} : vos missions commencent par un verbe d’action et donnent des résultats.</p>
            ) : (
              <ol className="props">
                {props.map((p) => <Proposition key={p.id} p={p} onChange={majProposition} />)}
              </ol>
            )}

            {erreur && <Notice tone="danger" icon="alert">{erreur}</Notice>}

            {fichier?.corrigeable && props.length > 0 && (
              <div className="telecharger">
                <div className="stack" style={{ '--gap': '2px' }}>
                  <strong>{courant === 'cv' ? 'Votre CV corrigé' : 'Votre lettre corrigée'}</strong>
                  <span className="muted">Même fichier Word, même mise en page : seules les phrases acceptées changent.</span>
                </div>
                {acceptees > 0 ? (
                  <Button href={api.lienCorrige(r.id, courant)} download icon="download">Télécharger (Word)</Button>
                ) : (
                  <Button icon="download" disabled>Acceptez une phrase pour télécharger</Button>
                )}
              </div>
            )}
            {fichier && !fichier.corrigeable && props.length > 0 && (
              <Notice tone="info" icon="doc" title="Votre document est un PDF">
                Un PDF ne peut pas être modifié proprement. Copiez les phrases acceptées dans votre fichier d’origine, ou déposez la version Word pour la recevoir corrigée automatiquement.
              </Notice>
            )}
          </Card>

          <Card className={`rise report__panel${onglet === 'reco' ? ' is-shown' : ''}`} style={{ '--i': 3 }}>
            <div className="card__head">
              <h2 className="card__title">
                Conseils <span className="muted">({nbCorrige} / {recosDoc.length} corrigés)</span>
              </h2>
              <Chips label="Filtrer par priorité" options={['Toutes', 'Haute', 'Moyenne', 'Basse']} value={filtre} onChange={setFiltre} />
            </div>

            <ol className="recos">
              {recos.length === 0 && <li className="muted">Aucun conseil de cette priorité.</li>}
              {recos.map((x) => {
                const fait = x.corrigee;
                return (
                  <li key={x.id} className={`reco${fait ? ' is-done' : ''}`}>
                    <div className="reco__body">
                      <div className="row" style={{ '--gap': '10px' }}>
                        <Badge tone={x.priorite}>Priorité {x.priorite}</Badge>
                        <span className="muted" style={{ fontSize: 13 }}>Section : {x.section}</span>
                      </div>
                      <strong className="reco__title">{x.titre}</strong>
                      <p className="muted">{x.detail}</p>
                      <button type="button" className="reco__report" onClick={() => maj(x, { signalee: !x.signalee })} aria-pressed={x.signalee}>
                        {x.signalee ? 'Signalé comme inadapté · annuler' : 'Ce conseil ne me correspond pas'}
                      </button>
                    </div>
                    <button type="button" className="reco__toggle" aria-pressed={fait} onClick={() => maj(x, { corrigee: !fait })}>
                      {fait && <Icon name="check" size={16} stroke={3} />}
                      {fait ? 'Corrigé' : 'Marquer comme corrigé'}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="rating">
              <span id="note-label">Ce rapport vous a-t-il aidé ?</span>
              <div className="rating__stars" role="radiogroup" aria-labelledby="note-label">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={r.note === n} aria-label={`${n} sur 5`} className={`rating__star${r.note >= n ? ' is-on' : ''}`} onClick={() => noter(n)}>
                    ★
                  </button>
                ))}
              </div>
              {r.note && <span className="muted">Merci pour votre avis.</span>}
            </div>

            <Notice tone="info" icon="info">
              Cette analyse est une aide pour améliorer votre candidature. Elle ne garantit ni un entretien ni un emploi.
            </Notice>
          </Card>
        </div>
      </div>
    </>
  );
}
