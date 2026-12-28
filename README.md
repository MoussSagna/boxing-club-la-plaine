# boxing-club-la-plaine

Refonte du site du Boxing Club de la Plaine (Paris 15).

Stack : React, Vite, TypeScript, Tailwind CSS, shadcn/ui, GSAP.

```bash
npm install
npm run dev
npm run build
npm run lint
```

## Espace admin

`/admin` permet au bureau de gérer les documents du club (PDF publics et documents internes).

- **En local :** `npm run dev`, puis http://localhost:5173/admin. Mot de passe : `boxe-en-local`.
  Les fichiers déposés vont dans `.data/`, ignoré par Git.
- **Sur Vercel, à faire une fois :**
  1. *Storage* → *Create* → *Blob* → accès **Private**, puis relier l'espace au projet
     (préfixe `BCLP` ou `BLOB`) ;
  2. *Settings* → *Environment Variables* → `ADMIN_PASSWORD` (12 caractères minimum), pour
     *Production* et pour *Preview* : sans elle, les pages admin des aperçus restent fermées ;
  3. redéployer.

### Base de données (Neon)

La liste des documents peut aller dans une base Postgres Neon ; les PDF restent dans Vercel Blob.
Sans `DATABASE_URL`, rien ne change : la liste reste dans `index.json`.

1. Copier `.env.example` en `.env.local`, avec les adresses de la branche Neon `dev`.
2. `npm run db:migrate` crée ou met à jour les tables.
3. `npm run dev` utilise alors cette base.

Sur Vercel, `DATABASE_URL` vise la branche Neon `production` pour l'environnement *Production*, et la
branche `dev` pour *Preview*. Le nom doit être exactement `DATABASE_URL`, et un changement
ne vaut que pour les déploiements suivants. Migrer la base **avant** de déployer le code qui en dépend.

Les comptes des adhérents (`/connexion`) ont besoin de cette base.

### Tests

- `npm test` lance tous les tests ; `npm run test:watch` les relance à chaque modification ;
  `npm run test:coverage` mesure la part du code couverte.
- Ils n'ont besoin ni de réseau, ni de base : Postgres tourne en mémoire, avec les vraies migrations.
- GitHub les lance à chaque pull request (`.github/workflows/ci.yml`).

Git : `dev` reçoit les pull requests ; `main` est la production.

Changer `ADMIN_PASSWORD` puis redéployer déconnecte tout le monde. Détails : `docs/08-architecture.md`.

La documentation du projet (source de vérité) se trouve dans [`docs/`](docs/).
