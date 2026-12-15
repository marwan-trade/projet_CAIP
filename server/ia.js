// Réécriture des phrases faibles par l'IA (API Claude d'Anthropic).
//
// L'IA ne donne JAMAIS la note : elle ne fait que proposer une nouvelle
// formulation pour les phrases repérées par les règles. Le candidat accepte,
// modifie ou refuse chaque proposition.
//
// Configuration (variables d'environnement) :
//   ANTHROPIC_API_KEY  clé de l'API ; sans clé, la fonction est désactivée
//   IA_MODELE          modèle utilisé (par défaut claude-haiku-4-5)
//   IA_MAX_PAR_JOUR    nombre maximal de demandes par candidat et par jour (5)

export const iaActive = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const IA_MAX_PAR_JOUR = Number(process.env.IA_MAX_PAR_JOUR || 5);

const CONSIGNES = `Tu aides des candidats à l'emploi à Djibouti à améliorer leur CV et leur lettre de motivation.
On te donne des phrases repérées comme faibles, avec la raison. Réécris chaque phrase pour la rendre plus forte.

Règles strictes :
- Garde la même langue que la phrase (français ou anglais) et le même sens.
- N'invente AUCUN fait : ni chiffre, ni nom d'entreprise, ni date, ni diplôme, ni outil qui n'est pas dans la phrase.
  Quand un chiffre rendrait la phrase meilleure, écris [nombre] ; pour une durée, [durée] ; pour un nom, [entreprise].
- Pour un CV : commence par un verbe d'action au participe passé (Géré, Organisé, Installé…), phrase courte, pas de « je ».
- Pour une lettre : phrase naturelle à la première personne, concrète, sans formule toute faite.
- La nouvelle phrase ne dépasse pas une fois et demie la longueur de l'ancienne.
- Garde le tiret ou la puce du début s'il y en a un.

Réponds uniquement avec un tableau JSON, sans texte autour :
[{"id": <id reçu>, "apres": "<phrase réécrite>"}]`;

// Les chiffres absents de la phrase d'origine sont remplacés par [nombre] :
// l'IA ne peut pas inventer un résultat à la place du candidat.
export function sansChiffreInvente(avant, apres) {
  const connus = new Set(String(avant).match(/\d+(?:[.,]\d+)?/g) || []);
  return String(apres).replace(/\d+(?:[.,]\d+)?/g, (n) => (connus.has(n) ? n : '[nombre]'));
}

export async function reecrire(phrases, { poste }) {
  if (!iaActive()) throw Object.assign(new Error('Les propositions de l’IA ne sont pas encore activées sur la plateforme.'), { statut: 503 });
  const entree = phrases.map((p, i) => ({ id: i, document: p.document === 'cv' ? 'CV' : 'lettre', raison: p.raison, phrase: p.avant }));
  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), 45000);
  let reponse;
  try {
    reponse = await fetch(process.env.IA_URL || 'https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controleur.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.IA_MODELE || 'claude-haiku-4-5',
        max_tokens: 2000,
        system: CONSIGNES,
        messages: [{ role: 'user', content: `Poste visé : ${poste}\n\nPhrases :\n${JSON.stringify(entree, null, 1)}` }],
      }),
    });
  } catch {
    throw Object.assign(new Error('Le service de propositions ne répond pas. Réessayez dans un moment.'), { statut: 502 });
  } finally {
    clearTimeout(minuterie);
  }
  if (!reponse.ok) {
    console.error('IA :', reponse.status, (await reponse.text()).slice(0, 300));
    throw Object.assign(new Error('Le service de propositions est indisponible. Réessayez plus tard.'), { statut: 502 });
  }
  const json = await reponse.json();
  const texte = (json.content || []).map((c) => c.text || '').join('');
  const debut = texte.indexOf('[');
  const fin = texte.lastIndexOf(']');
  let liste = [];
  try {
    liste = JSON.parse(texte.slice(debut, fin + 1));
  } catch {
    throw Object.assign(new Error('Réponse inattendue du service de propositions. Réessayez.'), { statut: 502 });
  }
  const sortie = [];
  for (const x of liste) {
    const p = phrases[Number(x?.id)];
    const apres = String(x?.apres || '').replace(/\s+/g, ' ').trim();
    if (!p || !apres || apres === p.avant) continue;
    sortie.push({ ...p, apres: sansChiffreInvente(p.avant, apres).slice(0, 600) });
  }
  return sortie;
}
