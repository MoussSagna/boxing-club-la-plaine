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
  2. *Settings* → *Environment Variables* → `ADMIN_PASSWORD` (12 caractères minimum) ;
  3. redéployer.

Changer `ADMIN_PASSWORD` puis redéployer déconnecte tout le monde. Détails : `docs/08-architecture.md`.

La documentation du projet (source de vérité) se trouve dans [`docs/`](docs/).
