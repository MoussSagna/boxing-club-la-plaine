# Architecture

## Stack
- React
- Vite
- TypeScript
- Tailwind CSS
- shadcn/ui
- GSAP

## Structure recommandée
```text
src/
├── components/
│   └── ui/
├── sections/
├── pages/
├── layouts/
├── hooks/
├── data/
├── lib/
├── types/
└── styles/

public/
└── assets/
    ├── logo/
    ├── images/
    ├── icons/
    └── fonts/
```

## Principes
- Les pages composent des sections.
- Les sections composent des composants.
- Les données répétitives sont externalisées.
- Les animations complexes disposent de hooks ou fonctions dédiées.
- Les types métier sont centralisés.

## GSAP
Encapsuler les animations dans des composants/hooks et nettoyer correctement les contextes GSAP.

## Imports
Préférer des imports cohérents et des aliases TypeScript si le projet les configure.

## Espace admin (Sprint 11)
```text
api/                  fonctions Vercel
├── documents.ts      liste publique (page Inscription)
├── document.ts       PDF public : /documents/<id>.pdf
├── admin/            session, documents, file — connexion obligatoire (sauf ouverture de session)
└── _lib/             session, base (db), liste des documents, stockage, PDF, HTTP
db/                   migrations SQL, appliquées par `npm run db:migrate`
dev/api-plugin.ts     sert api/ avec `npm run dev`
src/data/documents.ts liste de départ, partagée par le site et par api/
```

- **Stockage :** Vercel Blob privé, désigné par `BCLP_STORE_ID` (préfixe choisi dans Vercel) ou `BLOB_STORE_ID`. `index.json` contient les documents modifiés ou ajoutés ; ceux qui n'y figurent pas viennent de `src/data/documents.ts`. En local : `.data/`.
- **Écritures simultanées :** `index.json` n'est écrit que s'il n'a pas changé depuis sa lecture (ETag), sinon la modification est rejouée.
- **Base Postgres (Neon) :** si `DATABASE_URL` est définie, la table `documents` remplace `index.json`. L'ancienne liste est reprise au premier enregistrement. Production et essais ont chacun leur branche Neon.
- **Fichiers des aperçus Vercel :** l'espace Blob est commun. Un aperçu écrit dans `dev/` et ne modifie jamais un fichier de production ; sans `DATABASE_URL`, il refuse les enregistrements.
- **Connexion :** mot de passe partagé `ADMIN_PASSWORD`, cookie signé `HttpOnly`, `SameSite=Strict`, sept jours.
- **Cache :** une minute pour la liste et les PDF publics ; aucun pour l'espace admin.
- **Limites :** PDF de 4 Mo au plus (une requête Vercel est limitée à 4,5 Mo). Le dépôt GitHub est public : aucun document interne n'y entre.
- Les fichiers partagés avec `api/` utilisent des imports relatifs en `.js`, sans l'alias `@/`.
- `vercel.json` renvoie toutes les autres adresses vers `index.html` : une page ouverte directement fonctionne.

## Comptes des adhérents (/connexion)
- **Création :** par le club. La personne choisit son mot de passe avec un lien à usage unique, `/connexion#acces=<jeton>`. La table `access_links` ne garde que l'empreinte SHA-256 du jeton et une date d'expiration.
- **Connexion :** `api/account.ts` et `api/password.ts`, logique dans `api/_lib/accounts.ts`. Mot de passe haché avec scrypt ; connexions dans la table `sessions`, cookie `bcp-compte` `HttpOnly`, `SameSite=Strict`, trente jours.
- **Essais :** dix par adresse e-mail et par quart d'heure, que le compte existe ou non.
- **Limite Vercel :** l'offre Hobby accepte 12 fonctions par déploiement (10 utilisées). Regrouper les nouvelles routes.

## Espace adhérent (/espace)
- **Données :** `api/space.ts` renvoie les personnes du compte, leurs inscriptions et les cours annulés des quatorze prochains jours. Tables `members`, `registrations` (une ligne par personne et par saison) et `cancellations`.
- **Cours :** les horaires restent dans `src/data/schedule.ts` ; `src/lib/calendar.ts` en fait des séances datées, à l'heure de Paris, selon la formule de chacun.
- **Cadre :** `SpaceShell` n'affiche dans le menu que les pages déjà construites.

## Tableau de bord (/admin)
- N'enregistre rien et n'a pas de fonction à lui : il compte ce que renvoient déjà les fonctions Adhérents, Documents et Planning, pour la saison en cours.
- Un nombre ouvre la page concernée, déjà filtrée (`/admin/inscriptions?filtre=licence` ou `payment`).

## Admin Adhérents (/admin/adherents)
- **API :** `api/admin/members.ts` (liste, ajout, modification, suppression, nouveau lien d'accès). Le jeton d'un lien n'est renvoyé qu'à sa création.
- **Adresse e-mail :** elle désigne le compte. Deux personnes avec la même adresse partagent un compte ; changer l'adresse d'une personne seule corrige son compte, sinon la personne passe sur un autre compte.
- **Statut :** « Actif » quand la licence est validée et la cotisation entièrement réglée pour la saison (`src/lib/members.ts`).
- **Documents :** déplacés de `/admin` à `/admin/documents`, dans le même cadre (`SpaceShell`).

## Admin Inscriptions (/admin/inscriptions)
- Numéro et validation de la licence, montant de la cotisation et versements reçus, pour la saison choisie. Le bureau note les versements à la main ; aucun paiement en ligne.
- **Versements :** table `payments`, un ou plusieurs par inscription. Le reste à payer n'est pas enregistré : `getBalance` (`src/lib/members.ts`) le calcule. Le total versé ne peut pas dépasser la cotisation.
- `registrations.paid_on` ne sert plus ; la colonne est à supprimer dans une migration ultérieure.
- Même fonction que la page Adhérents (`PUT /api/admin/members`), même liste (`src/hooks/useMembers.ts`).

## Admin Planning (/admin/planning)
- **Source :** le planning officiel reste dans `src/data/schedule.ts`. La base ne garde que les changements : `cancellations` (une séance, un jour, une raison) et `courses` (cours ajoutés, une fois ou chaque semaine).
- **Calcul :** `getDatedSessions` (`src/lib/calendar.ts`) réunit les deux. `WeekCalendar` affiche la semaine, en grille ou en liste.
- **Visible par :** les adhérents connectés, sur `/espace` et `/espace/planning` (`GET /api/space?from=…&to=…`, une semaine). La page publique `/planning` ne montre pas ces changements.

## Actualités (/admin/actualites et /actualites)
- **Table :** `posts`. Un brouillon a `published = false`. La date affichée est celle de la première publication.
- **API :** `api/admin/posts.ts` (bureau) et `api/posts.ts` (public : la liste, ou une photo avec `?photo=<id>`). Avec elles, le site a 12 fonctions, le maximum de l'offre Vercel gratuite : une nouvelle fonction demande d'en réunir deux.
- **Photos :** réduites à 1600 px et converties en JPEG dans le navigateur (`src/lib/photo.ts`), ce qui efface aussi le lieu de la prise de vue. Rangées dans Vercel Blob sous `posts/`, une par actualité.
- **Texte :** sans mise en forme ; les retours à la ligne sont gardés.

## Tests (tests/)
- **Outil :** Vitest. `tests/api` appelle les fonctions de `api/` ; `tests/pages` affiche les pages et clique comme un visiteur.
- **Sans rien simuler d'autre que l'extérieur :** `tests/support/setup.ts` remplace `pg` par un Postgres en mémoire (PGlite, avec les migrations de `db/`) et Vercel Blob par un tableau. Une page testée appelle les vraies fonctions, qui lisent cette base.
- **Droits :** `tests/api/access.test.ts` parcourt toutes les méthodes des fonctions du bureau. Une nouvelle fonction s'ajoute à sa liste `OFFICE`.
- **Pages publiques :** `tests/pages/site.test.tsx` visite chaque adresse de `public/sitemap.xml` avec le vrai routeur (titre, description, liens, images). Une nouvelle page est testée dès qu'elle y est ajoutée ; une page volontairement absente du plan s'ajoute à `HIDDEN`.
- **Attention :** `vitest.config.ts` ne reprend pas `vite.config.ts`, dont le greffon local lirait `.env.local` et donc la vraie base.
