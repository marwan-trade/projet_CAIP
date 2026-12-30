// Accès à l'API du serveur CAIP (server/). Toutes les pages passent par ici.
// Le cookie de session est envoyé automatiquement (même origine).

export const API_URL = import.meta.env?.VITE_API_URL ?? '';

export class ErreurApi extends Error {
  constructor(status, message, champs) {
    super(message);
    this.status = status;
    this.champs = champs || {};
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ErreurApi(0, 'Connexion impossible. Vérifiez votre réseau et réessayez.');
  }
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('caip:deconnecte'));
    throw new ErreurApi(res.status, data.erreur || `Erreur ${res.status}`, data.champs);
  }
  return data;
}

const get = (p) => request(p);
const post = (p, body = {}) => request(p, { method: 'POST', body });
const patch = (p, body = {}) => request(p, { method: 'PATCH', body });
const put = (p, body = {}) => request(p, { method: 'PUT', body });
const del = (p, body = {}) => request(p, { method: 'DELETE', body });

// Lit un fichier choisi par l'utilisateur et le renvoie en base64.
export function fichierEnBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ nom: file.name, contenu: String(r.result).split(',')[1] || '' });
    r.onerror = () => reject(new ErreurApi(0, `Impossible de lire « ${file.name} ».`));
    r.readAsDataURL(file);
  });
}

export const api = {
  // Comptes
  moi: () => get('/api/auth/moi'),
  connexion: (email, password) => post('/api/auth/connexion', { email, password }),
  inscription: (donnees) => post('/api/auth/inscription', donnees),
  deconnexion: () => post('/api/auth/deconnexion'),
  motDePasseOublie: (email) => post('/api/auth/mot-de-passe-oublie', { email }),
  reinitialiser: (jeton, password) => post('/api/auth/reinitialiser', { jeton, password }),
  partenaires: () => get('/api/partenaires'),

  // Candidat
  tableauDeBord: () => get('/api/candidat/tableau-de-bord'),
  analyses: () => get('/api/candidat/analyses'),
  rapport: (id = 'derniere') => get(`/api/candidat/analyses/${id}`),
  lancerAnalyse: (donnees) => post('/api/candidat/analyses', donnees),
  majRecommandation: (id, champs) => patch(`/api/candidat/recommandations/${id}`, champs),
  noterAnalyse: (id, note) => post(`/api/candidat/analyses/${id}/note`, { note }),
  proposerReecritures: (id, document) => post(`/api/candidat/analyses/${id}/propositions`, { document }),
  majProposition: (id, champs) => patch(`/api/candidat/propositions/${id}`, champs),
  lienCorrige: (id, document) => `${API_URL}/api/candidat/analyses/${id}/corrige/${document}`,
  modeles: () => get('/api/modeles'),
  modele: (id) => get(`/api/modeles/${id}`),
  lienModele: (id) => `${API_URL}/api/modeles/${id}/telecharger`,

  // CV et lettres créés dans la plateforme
  mesCv: () => get('/api/cv/documents'),
  cv: (id) => get(`/api/cv/documents/${id}`),
  creerCv: (type, design) => post('/api/cv/documents', { type, design }),
  enregistrerCv: (id, champs) => put(`/api/cv/documents/${id}`, champs),
  dupliquerCv: (id) => post(`/api/cv/documents/${id}/dupliquer`),
  supprimerCv: (id) => del(`/api/cv/documents/${id}`, { confirmation: 'SUPPRIMER' }),
  restaurerCv: (id, numero) => post(`/api/cv/documents/${id}/restaurer/${numero}`),
  analyserCv: (id, champs) => post(`/api/cv/documents/${id}/analyser`, champs),
  lienCv: (id, format) => `${API_URL}/api/cv/documents/${id}/telecharger?format=${format}`,
  lienVersionCv: (id, numero, format = 'pdf') => `${API_URL}/api/cv/documents/${id}/versions/${numero}/telecharger?format=${format}`,
  lienModeleCv: (design, format) => `${API_URL}/api/cv/modeles/${design}/telecharger?format=${format}`,
  entretiens: () => get('/api/entretiens'),
  formations: () => get('/api/formations'),
  formation: (id) => get(`/api/formations/${id}`),
  sInscrire: (id, donnees) => post(`/api/formations/${id}/inscription`, donnees),
  annulerInscription: (id) => del(`/api/inscriptions/${id}`),
  commencerEnLigne: (id) => post(`/api/formations/${id}/en-ligne`),
  leconVue: (id) => post(`/api/lecons/${id}/vue`),
  mesInscriptions: () => get('/api/candidat/inscriptions'),
  accompagnement: () => get('/api/candidat/accompagnement'),
  nouvelleDemande: (donnees) => post('/api/candidat/accompagnement', donnees),
  messages: (demandeId) => get(`/api/demandes/${demandeId}/messages`),
  envoyerMessage: (demandeId, texte) => post(`/api/demandes/${demandeId}/messages`, { texte }),
  profil: () => get('/api/candidat/profil'),
  majProfil: (champs) => patch('/api/candidat/profil', champs),
  partagerDocument: (id, partage) => patch(`/api/documents/${id}`, { partage }),
  supprimerDocument: (id) => del(`/api/documents/${id}`),
  lienDocument: (id) => `${API_URL}/api/documents/${id}/fichier`,
  lienExport: () => `${API_URL}/api/candidat/export`,
  supprimerCompte: (password) => del('/api/candidat/compte', { password }),

  // Conseiller
  demandesConseiller: () => get('/api/conseiller/demandes'),
  changerStatut: (id, statut) => patch(`/api/conseiller/demandes/${id}`, { statut }),

  // Centre partenaire
  centreTableau: () => get('/api/centre/tableau-de-bord'),
  centreFormation: (id) => get(`/api/centre/formations/${id}`),
  creerFormation: (donnees) => post('/api/centre/formations', donnees),
  majFormation: (id, donnees) => patch(`/api/centre/formations/${id}`, donnees),
  ajouterSession: (id, donnees) => post(`/api/centre/formations/${id}/sessions`, donnees),
  majSession: (id, donnees) => patch(`/api/centre/sessions/${id}`, donnees),
  supprimerSession: (id) => del(`/api/centre/sessions/${id}`),
  majInscription: (id, champs) => patch(`/api/centre/inscriptions/${id}`, champs),
  ajouterLecon: (id, donnees) => post(`/api/centre/formations/${id}/lecons`, donnees),
  majLecon: (id, champs) => patch(`/api/centre/lecons/${id}`, champs),
  supprimerLecon: (id) => del(`/api/centre/lecons/${id}`),

  // Administrateur
  adminFormations: () => get('/api/admin/formations'),
  decisionFormation: (id, decision, motif) => post(`/api/admin/formations/${id}/decision`, { decision, motif }),
  creerCentre: (donnees) => post('/api/admin/centres', donnees),
  indicateurs: (periode = 30) => get(`/api/admin/indicateurs?periode=${periode}`),
  demandesAdmin: () => get('/api/admin/demandes'),
  assigner: (id, conseillerId) => post(`/api/admin/demandes/${id}/assigner`, { conseillerId }),
  comptes: (q = '', role = '') => get(`/api/admin/comptes?q=${encodeURIComponent(q)}&role=${role}`),
  creerCompte: (donnees) => post('/api/admin/comptes', donnees),
  majCompte: (id, champs) => patch(`/api/admin/comptes/${id}`, champs),
  lienReinitialisation: (id) => post(`/api/admin/comptes/${id}/lien-reinitialisation`),
  supprimerCompteAdmin: (id, confirmation) => del(`/api/admin/comptes/${id}`, { confirmation }),
  supprimerComptes: (ids, confirmation) => post('/api/admin/comptes/suppression', { ids, confirmation }),
  contenus: () => get('/api/admin/contenus'),
  creerModele: (donnees) => post('/api/admin/modeles', donnees),
  publierModele: (id, publie) => patch(`/api/admin/modeles/${id}`, { publie }),
  supprimerModele: (id) => del(`/api/admin/modeles/${id}`),
  creerQuestion: (donnees) => post('/api/admin/questions-entretien', donnees),
  supprimerQuestion: (id) => del(`/api/admin/questions-entretien/${id}`),
  creerPartenaire: (donnees) => post('/api/admin/partenaires', donnees),
  afficherPartenaire: (id, visible) => patch(`/api/admin/partenaires/${id}`, { visible }),
  supprimerPartenaire: (id) => del(`/api/admin/partenaires/${id}`),
  audit: (action = '') => get(`/api/admin/audit?action=${encodeURIComponent(action)}`),
};
