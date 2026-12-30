# CAIP — plateforme d'accompagnement vers l'emploi

Modèles de CV et de lettres, analyse de candidature, préparation aux entretiens, formation
et suivi par un conseiller. Trois espaces : **candidat**, **conseiller**, **administrateur**.

Branche `v1` : application complète — interface React + Vite, serveur Node.js et base **MySQL**.

## Démarrer en local

```bash
npm install
npm run dev:api    # serveur sur http://localhost:3000 (base SQLite locale, sans MySQL)
npm run dev        # interface sur http://localhost:5173 (les appels /api vont au serveur)
```

Avec MySQL : définir `MYSQL_URL` (voir `.env.example`), puis `npm run build && npm start`.
Au premier démarrage sur une base vide, le serveur crée les tables
(`database/mysql/schema.sql`) et ajoute les données de démonstration.

Node.js 20 ou plus récent (22 pour le mode SQLite local).

## Comptes de démonstration

Mot de passe commun : `Caip2026!` (variable `DEMO_PASSWORD`). **À changer avant une vraie mise en service.**

| Rôle | E-mail |
|---|---|
| Candidate | `amina@exemple.com` |
| Conseiller | `ali@caip.dj` (et `deka@caip.dj`) |
| Administrateur | `admin@caip.dj` |
| Centre partenaire (CFAT) | `cfat@exemple.com` |

Les comptes des centres partenaires sont créés par l'administrateur (*Administration → Formations*).

## Analyse des CV et des lettres (hybride)

Le candidat dépose son CV, sa lettre de motivation, ou les deux, et peut coller une offre d'emploi.

- **La note** vient uniquement d'une grille fixe (`server/analyse.js`) : une note sur 100 pour le CV, une autre pour la lettre. Le même document obtient toujours la même note, et chaque point est expliqué critère par critère.
- **Les phrases faibles** (missions sans verbe d'action ni résultat, phrases génériques de lettre) sont repérées par les mêmes règles.
- **La réécriture** de ces phrases est proposée par l'IA (`server/ia.js`). L'IA ne reçoit que ces phrases, jamais le document entier, et n'a pas le droit d'inventer un chiffre : elle laisse `[nombre]` à compléter par le candidat.
- Le candidat accepte, modifie ou refuse chaque proposition. Pour un fichier Word, il télécharge ensuite **le même fichier, avec la même mise en page**, où seules les phrases acceptées ont changé (`server/docx.js`). Pour un PDF, il copie les phrases acceptées.

Variables d'environnement :

| Variable | Rôle |
|---|---|
| `ANTHROPIC_API_KEY` | Clé de l'API Claude. Sans clé, la note et les conseils fonctionnent ; seul le bouton « Proposer des réécritures » est désactivé. |
| `IA_MODELE` | Modèle utilisé (par défaut `claude-haiku-4-5`). |
| `IA_MAX_PAR_JOUR` | Demandes de réécriture par candidat et par jour (par défaut 5). |

Exemples de démonstration : Amina (CV + lettre, deux versions), Omar (CV + offre d'emploi), Fatouma (lettre seule), Ibrahim (CV très bon), Ilyas (CV en PDF).

## Modèles de CV et de lettres, éditeur

- **Galerie** (`/app/modeles`) : 15 modèles de CV (5 métiers × 3 designs, dont « Précision » en mosaïque, une structure complexe) et 4 lettres. L’aperçu agrandi montre les autres designs du même métier au-dessus des autres modèles. Les coordonnées du candidat sont déjà placées.
- **Éditeur** (`/app/cv/:id`) : un seul éditeur pour tous les designs. Changer de design ou de couleur ne fait rien perdre. Rubriques personnelles (« + Ajouter une rubrique »), compteur des passages entre [crochets] restant à remplir, enregistrement automatique, bouton « Enregistrer » qui crée une version, « Analyser ce CV » qui envoie le document à l’analyse.
- **Mes CV et lettres** (`/app/documents`) : documents, historique filtrable de chaque document (rien n’est effacé, « Restaurer » crée une nouvelle version), copie, suppression, fichiers déposés pour analyse.
- **Téléchargement en PDF ou en Word** : `src/cv/mise-en-page.js` décrit chaque design en zones (bandeau, colonnes, encadrés, frise, pied de page). Trois rendus la dessinent : l’aperçu (`src/cv/rendu-html.js`), le PDF vectoriel avec pdf-lib (`server/cv/rendu-pdf.js`, texte sélectionnable, page suivante si le contenu dépasse) et le Word (`server/cv/rendu-docx.js`, tableaux sans bordure modifiables).
- **Vitrine de la page d’accueil** : 6 CV très travaillés (`VITRINE` et `EXEMPLES_VITRINE` dans `src/cv/catalogue.js`, mises en page `v-…`) avec filigranes, formes décoratives, bandes verticales, en-têtes en biseau, titres en pastille et barres de compétences. Exemples fictifs. Ils ne sont pas dans la galerie des candidats.
- **50 designs générés** (`src/cv/generes.js`) : 25 CV (5 par métier) et 25 lettres (dont colonne à droite, carte, bandeau deux couleurs, pied de page, accroche), dessinés par les mises en page réglables `g-cv` et `g-lettre` (structure, en-tête, style des titres, compétences en barres, points, étiquettes ou liste, police, formes, filigrane, bandes verticales). Total : 46 CV et 29 lettres.
- **Éditeur** : rubriques à gauche (repliables, œil pour masquer une rubrique), page au centre où l'on clique sur un texte pour le modifier, design et couleurs à droite, zoom.
- Menu latéral repliable (replié automatiquement dans l'éditeur), logo toujours visible, barre de défilement discrète.
- Ajouter un design : une entrée dans `DESIGNS` (`src/cv/catalogue.js`) avec une mise en page existante, ou une nouvelle fonction dans `MISES` (`src/cv/mise-en-page.js`).
- Base : migration 8 (`database/mysql/008_cv_editeur.sql`), tables `document_cv` et `version_cv`. Exemples : Amina a deux CV et une lettre avec un historique.

## Super administrateur

Seul le super administrateur peut supprimer, désactiver ou changer le rôle d'un autre administrateur. Les autres administrateurs ne voient pas quel compte l'est.

Pour rattacher ce rôle à une adresse personnelle (gardée hors du code), définissez sur l'hébergeur :

| Variable | Rôle |
|---|---|
| `SUPER_ADMIN_EMAIL` | Adresse du compte super administrateur. S'il existe déjà, il devient administrateur et super administrateur. |
| `SUPER_ADMIN_PASSWORD` | Seulement si le compte n'existe pas encore : mot de passe de départ (10 caractères minimum). Vous pouvez retirer la variable une fois le compte créé. |
| `SUPER_ADMIN_NOM` | Nom affiché du compte créé (facultatif). |

Sans ces variables, le super administrateur est `admin@caip.dj`.

## Hébergement gratuit : Render + TiDB Cloud

Le site tourne sur **Render** (service web gratuit) et la base sur **TiDB Cloud Starter** (gratuit, compatible MySQL). Le fichier `render.yaml` décrit le service.

1. **TiDB Cloud** : créez une base « Starter », puis dans *Connect* choisissez « General » et copiez la chaîne de connexion (`mysql://utilisateur:motdepasse@gateway…tidbcloud.com:4000/test`).
2. **Render** : *New → Blueprint*, choisissez le dépôt `projet_caip` (branche `v1`). Collez la chaîne dans `MYSQL_URL`. Laissez `DEMO_PASSWORD` et `ANTHROPIC_API_KEY` vides si vous n'en avez pas besoin.
3. Au premier démarrage, le serveur crée les tables et les données de démonstration.

À savoir : une instance gratuite Render se met en veille après 15 minutes sans visite ; la visite suivante la réveille en une minute environ. Les fichiers déposés sont enregistrés dans la base, donc rien n'est perdu pendant la veille.

## Mise en ligne (Railway)

1. Nouveau projet → *Deploy from GitHub repo* → `projet_CAIP`, branche `v1`.
2. Ajouter une base **MySQL** au projet.
3. Dans le service de l'application, variable `MYSQL_URL` = `${{MySQL.MYSQL_URL}}`.
4. *Settings → Networking → Generate Domain*. Build : `npm run build`, démarrage : `npm start` (détectés automatiquement).

## Serveur

```
server/
  index.js        serveur HTTP : API sous /api, interface (dist/) pour le reste
  db.js           accès MySQL (mysql2) ou SQLite en local ; création du schéma au 1er démarrage
  seed.js         données de démonstration
  securite.js     mots de passe (scrypt), jetons de session, cookies
  analyse.js      analyse du CV et de la lettre par règles explicables (score sur 100)
  extraction.js   lecture du texte des PDF et DOCX
  routes/         auth.js, candidat.js, equipe.js (conseiller + administrateur)
```

- Sessions : cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production ; 5 essais de connexion puis blocage 15 min.
- Mot de passe oublié : tant qu'aucun service d'e-mail n'est branché, le lien s'affiche à l'écran
  (désactivé par défaut : `LIEN_REINITIALISATION_A_L_ECRAN=oui` ne sert qu'à une démonstration privée, et jamais pour les comptes de l'équipe). En attendant l'envoi d'e-mails, l'administrateur crée un lien depuis « Comptes » (icône cadenas) et le transmet à la personne.
- Documents : PDF ou DOCX, 5 Mo max, type vérifié sur le contenu ; le conseiller ne voit que les documents partagés.

| Adresse | Écran |
|---|---|
| `/` | Accueil visiteur |
| `/connexion` | Connexion, création de compte (`?mode=inscription`), mot de passe oublié (`?mode=oubli`) |
| `/reinitialiser?jeton=…` | Nouveau mot de passe |
| `/app` … | Candidat : tableau de bord, modèles, analyse, rapport, entretiens, formation, accompagnement, profil |
| `/conseiller` … | Conseiller : demandes, messages, ressources |
| `/admin` … | Administrateur : indicateurs, contenus, comptes, assignations, journal d'audit |

## Organisation

```
src/
  main.jsx            point d'entrée (routeur, langue, styles)
  App.jsx             routes — chaque page est chargée à la demande
  i18n.jsx            français / anglais (navigation et libellés communs)
  styles/
    tokens.css        couleurs, typographie, espacements, dégradés
    base.css          bases, accessibilité, utilitaires
    animations.css    mouvements (désactivés si l'utilisateur le demande)
    components.css    boutons, cartes, jauge, porte, timeline…
    layout.css        barre latérale / barre haute / barre basse
    pages.css         styles propres à chaque page
  components/         Icon, ui (Button, Card, Badge…), Brand (Logo, Swoosh, Doorway), Progressions
  layouts/AppLayout   coque de l'application selon le rôle
  pages/              public/, candidat/, conseiller/, admin/
  services/api.js     appels à l'API du serveur
  session.jsx         utilisateur connecté et accès par rôle
  format.js           dates et tailles
  data/mock.js        exemples de partenaires (affichés pendant le chargement)
```

## Identité visuelle

Tout part du logo : **une porte qui s'ouvre sur la lumière**.

- **Palette** : bleu électrique `#1A4BFF` (actions), bleu royal `#0A2FB8`, nuit `#05103F`,
  lumière cyan `#38C6FF` réservée aux fonds foncés. Contrastes conformes WCAG AA.
- **La métaphore des portes** : le parcours du candidat compte cinq portes (CV, lettre,
  analyse, entretien, formation). Elles s'illuminent à mesure qu'on les franchit.
- **Mouvements** : la porte du hero pivote et laisse passer un faisceau, l'arc lumineux du
  logo se dessine, les jauges et barres se remplissent, l'étape en cours « respire ».
  Tout est coupé si le système demande moins d'animations.
- **Typographie** : Plus Jakarta Sans (titres) et Inter (texte).

## Adaptation aux écrans

| Largeur | Navigation |
|---|---|
| moins de 768 px (téléphone) | barre en bas de l'écran, sous le pouce |
| 768 à 1023 px (tablette) | onglets en haut de l'écran |
| 1024 px et plus (ordinateur) | barre latérale |

## Performance

- Une page = un fichier JavaScript chargé à la demande (`React.lazy`).
- Pas de bibliothèque d'interface : CSS natif avec variables, quelques Ko.
- Seules dépendances : `react`, `react-dom`, `react-router-dom`.

## Brancher l'API

Dans `src/services/api.js`, remplacer chaque fonction par un appel réel, par exemple :

```js
analyses: () => request('/api/analyses'),
```

et définir l'adresse de l'API dans un fichier `.env` :

```
VITE_API_URL=http://localhost:3000
```

## Prochaines étapes

- Brancher l'authentification et l'API Express.
- Remplir en ligne un modèle (éditeur de CV).
- Comparaison détaillée de deux versions d'une analyse.
- Messagerie conseiller, gestion des contenus et des comptes côté administrateur.
- Traduire en anglais le contenu des pages (la navigation l'est déjà).

## Sécurité

- Connexion : 5 essais ratés par adresse internet et par compte, 20 par adresse internet (15 minutes de pause). Le compte n'est bloqué qu'après 30 échecs : un tiers ne peut plus bloquer votre compte en se trompant exprès.
- Inscriptions : 5 par heure et par adresse internet. « Mot de passe oublié » : 5 par heure et par adresse, 3 par adresse e-mail. Analyses : 20 par heure et par candidat.
- Fichiers déposés : décompression limitée (20 Mo par partie, 40 Mo au total) contre les fichiers piégés ; un fichier sans texte lisible est refusé avec un message clair.
- Une adresse mal formée reçoit une erreur 400 au lieu d'arrêter le serveur.
- En-têtes : Content-Security-Policy, Strict-Transport-Security (en production), Permissions-Policy, X-Frame-Options, X-Content-Type-Options.
