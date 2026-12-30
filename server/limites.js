// Limites de fréquence, en mémoire (un seul serveur) : freinent les robots
// qui essaient des mots de passe, créent des comptes ou envoient des fichiers.

const seaux = new Map();

// Compte une action pour une clé ; renvoie false si la limite est dépassée.
export function compter(cle, max, fenetreMs) {
  const maintenant = Date.now();
  let s = seaux.get(cle);
  if (!s || s.fin < maintenant) {
    s = { n: 0, fin: maintenant + fenetreMs };
    seaux.set(cle, s);
  }
  s.n += 1;
  return s.n <= max;
}

// La limite est-elle déjà atteinte (sans compter une action de plus) ?
export function atteinte(cle, max) {
  const s = seaux.get(cle);
  return !!s && s.fin >= Date.now() && s.n >= max;
}

export const effacer = (cle) => seaux.delete(cle);

// Minutes restantes avant la fin du blocage.
export function minutesRestantes(cle) {
  const s = seaux.get(cle);
  return s ? Math.max(1, Math.ceil((s.fin - Date.now()) / 60000)) : 1;
}

// Nettoyage des compteurs périmés.
setInterval(() => {
  const maintenant = Date.now();
  for (const [cle, s] of seaux) if (s.fin < maintenant) seaux.delete(cle);
}, 10 * 60 * 1000).unref();

// Adresse du visiteur. Le site passe par Cloudflare puis Render : on prend
// l'adresse transmise par Cloudflare, sinon la première de X-Forwarded-For.
export function adresseIp(req) {
  const h = req.headers;
  const brut = h['cf-connecting-ip'] || h['true-client-ip'] || String(h['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '';
  return String(brut).split(',')[0].trim().slice(0, 64) || 'inconnue';
}
