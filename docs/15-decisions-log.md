# Decisions Log

Ce fichier conserve les décisions structurantes du projet.

## Format
Chaque décision doit contenir :
- date
- décision
- raison
- impact
- statut

## 2026-10-04 — Initial setup
**Décision :** utiliser React + Vite + TypeScript + Tailwind CSS + shadcn/ui + GSAP.

**Raison :** obtenir une base moderne, performante et adaptée à une expérience fortement animée.

**Direction visuelle :** sport éditorial, cinématique, brut, premium et parisien.

**Palette :** noir `#0A0A0A`, crème `#F1EDE3`, rouge `#C8102E`.

**Typographie :** Anton pour le display, Inter/Geist Sans pour le texte.

**Statut :** validé pour le setup.

---

## 2026-10-04 — Sprint 0 : décisions de setup

### Périmètre du Sprint 0 élargi
**Décision :** poser dès le Sprint 0 les tokens, la typographie, le layout, le routing et les composants fondamentaux, alors que `12-sprints.md` les plaçait au Sprint 1.
**Raison :** conflit entre le brief de setup (qui les demande) et le plan de sprints. Le brief étant la consigne la plus récente, il a été suivi.
**Impact :** le Sprint 1 devient un sprint de validation, d'ajustement et de complétion des composants de base.
**Statut :** à valider.

### Projet créé à partir de zéro
**Décision :** générer le projet avec le template officiel Vite `react-ts`.
**Raison :** le dépôt ne contenait aucun code (docs, logo, favicon, maquette et PDF uniquement).
**Impact :** React 19, Vite 8, TypeScript 6, npm. Aucun fichier existant supprimé ni déplacé.
**Statut :** appliqué.

### Tailwind CSS 4, configuration en CSS
**Décision :** Tailwind 4 via `@tailwindcss/vite`, sans `tailwind.config.js`. Les tokens vivent dans `src/styles/tokens.css` (`@theme`).
**Raison :** une seule source de vérité, directement exploitable en utilitaires (`bg-red`, `text-cream`, `text-display-xl`…).
**Impact :** la palette Tailwind par défaut est désactivée (`--color-*: initial`) : seules les 6 couleurs du projet existent.
**Statut :** appliqué.

### Tokens sémantiques et thèmes de section
**Décision :** ajouter des tokens sémantiques (`background`, `foreground`, `primary`, `border`, `ring`, `accent-text`…) et un attribut `data-theme="dark" | "cream"` par section.
**Raison :** convention shadcn/ui ; un même composant fonctionne sur fond noir et sur fond crème sans variante dédiée.
**Impact :** les composants utilisent les tokens sémantiques plutôt que les couleurs brutes.
**Statut :** appliqué.

### Contraste du rouge sur noir
**Décision :** le rouge `#C8102E` sur noir `#0A0A0A` est réservé au grand texte (titres display) et aux éléments graphiques. Les petits textes accentués sur fond noir sont en crème avec un trait rouge.
**Raison :** ratio rouge/noir = 3,4:1 (insuffisant pour du petit texte, AA = 4,5:1). Rouge/crème = 5:1 et blanc/rouge = 5,9:1 sont conformes.
**Impact :** écart avec `maquette.png`, où les sur-titres sont en petit rouge sur noir. À arbitrer.
**Statut :** à valider.

### shadcn/ui en installation manuelle
**Décision :** `components.json` + `cn()` + `Button` écrits à la main, sans `shadcn init`.
**Raison :** `init` injecte un thème neutre, des radius et des dépendances contraires à la direction artistique. Le CLI reste utilisable (`npx shadcn add …`) pour les composants futurs.
**Impact :** dépendances limitées à `class-variance-authority`, `clsx`, `tailwind-merge`, `@radix-ui/react-slot`, `lucide-react`.
**Statut :** appliqué.

### Polices auto-hébergées
**Décision :** Anton via `@fontsource/anton`, Inter via `@fontsource-variable/inter`.
**Raison :** pas d'appel à Google Fonts (performance, RGPD), versions figées par npm.
**Impact :** les fichiers de police sont émis par le build ; `public/assets/fonts/` reste vide pour l'instant.
**Statut :** appliqué.

### Échelle typographique fluide
**Décision :** tailles en `clamp()` : Display XL 51→160px, Display L 40→110px, Display M 32→64px, Body 16→20px, Small 12→14px.
**Raison :** respecter les plages desktop de `03-typography.md` tout en gardant « DE LA PLAINE » sur une ligne à 375px.
**Impact :** pas de changement de taille par breakpoint à gérer dans les composants.
**Statut :** appliqué, à ajuster au Sprint 1 si besoin.

### Routing
**Décision :** React Router 8 (`createBrowserRouter`), routes centralisées dans `src/data/navigation.ts`, page 404 ajoutée.
**Raison :** aucun routeur présent ; 8 pages à servir.
**Impact :** site en SPA : l'hébergement devra rediriger toutes les URL vers `index.html`.
**Statut :** appliqué.

### GSAP
**Décision :** `gsap` + `@gsap/react`. Plugins enregistrés une seule fois dans `src/lib/gsap.ts`. Hooks `useReducedMotion`, `useScrollReveal`, `useParallax`. Eases et durées dans `src/lib/motion.ts`.
**Raison :** `useGSAP` gère le contexte et le nettoyage ; pas de hook `useGsap` maison redondant.
**Impact :** en reduced motion, pas de parallax ni de clip-path, uniquement des fades courts.
**Statut :** appliqué.

### Menu mobile en `<dialog>` natif
**Décision :** le menu mobile est un `<dialog>` ouvert avec `showModal()`, animé par GSAP.
**Raison :** piège de focus, touche Échap, fond inerte et retour du focus fournis par le navigateur, sans dépendance supplémentaire.
**Impact :** animation finale à affiner au Sprint 2.
**Statut :** appliqué.

### Métadonnées SEO
**Décision :** métadonnées par défaut en statique dans `index.html`, mises à jour par page via le hook `usePageMeta`. `robots.txt`, `sitemap.xml` et JSON-LD `SportsClub` minimal (nom, URL, logo).
**Raison :** les robots de partage social n'exécutent pas le JavaScript ; aucune donnée factuelle inventée.
**Impact :** en SPA, les métadonnées par page ne sont vues que par les robots qui exécutent le JS. Un pré-rendu est à évaluer au Sprint 12. Le domaine `www.boxingclubdelaplaine.com` est supposé conservé.
**Statut :** appliqué, pré-rendu à décider.

### Lint et formatage
**Décision :** conserver oxlint (fourni par le template Vite). Pas de Prettier.
**Raison :** aucun outil de formatage n'était présent ; ne rien ajouter d'inutile.
**Impact :** `npm run lint` = oxlint.
**Statut :** appliqué.

### Logo
**Décision :** logo officiel utilisé tel quel, seulement redimensionné (256 / 512px, favicons 32 / 180 / 192px). Un masque circulaire CSS cache les coins du fichier, qui n'a pas de transparence.
**Raison :** les fichiers fournis font 1254px et 1,2 Mo ; aucune modification du dessin.
**Impact :** une version SVG ou PNG transparente est à demander au club.
**Statut :** appliqué.

### Maquette non considérée comme source de données
**Décision :** `maquette.png` sert de référence visuelle uniquement. Ses contenus (« Depuis 1991 », noms de coachs, horaires, tranches d'âge, textes) ne sont pas repris.
**Raison :** règle « ne pas inventer » ; ces informations ne figurent dans aucun document validé.
**Impact :** `coaches`, `schedule`, `news`, `history` sont vides ; les descriptions des pratiques valent `TODO`.
**Statut :** en attente des données du club.

---

## 2026-10-04 — Sprint 1 : décisions

### Contraste du rouge sur noir — tranché
**Décision :** le rouge reste la couleur de marque, mais jamais en petit texte sur noir. Petits textes sur noir en crème ou blanc ; le rouge passe dans les grands titres, chiffres, traits, bordures et CTA.
**Raison :** arbitrage du client sur le point ouvert au Sprint 0 (ratio 3,4:1).
**Impact :** règle écrite dans `02-colors.md`, portée par le token `accent-text`. Écart assumé avec `maquette.png`.
**Statut :** validé.

### Périmètre du Sprint 0 — validé
**Décision :** l'élargissement du Sprint 0 est accepté ; le Sprint 1 a consolidé ces fondations.
**Statut :** validé.

### Hiérarchie typographique à 8 niveaux
**Décision :** Display XL, L, M, Heading, Body, Small, Label, Micro. `Label` s'ajoute aux 7 niveaux demandés : c'est le Small en uppercase espacé, utilisé par la navigation, les boutons et les sur-titres.
**Raison :** éviter de répéter uppercase + letter-spacing dans chaque composant.
**Impact :** utilitaires `display`, `label`, `micro` et tailles `text-display-*`, `text-heading`, `text-body`, `text-small`.
**Statut :** appliqué.

### Boutons : variantes plutôt que composants séparés
**Décision :** PrimaryButton, SecondaryButton et TextButton sont les variantes `primary`, `secondary`, `text` d'un seul `Button`. `IconButton` est un composant à part.
**Raison :** convention shadcn/ui, une seule source pour les états et les tailles. `IconButton` est séparé pour rendre `aria-label` obligatoire.
**Impact :** la variante `link` du Sprint 0 est renommée `text`.
**Statut :** appliqué.

### `AppLink` plutôt que `Link`
**Décision :** le composant de lien s'appelle `AppLink`.
**Raison :** éviter la collision de nom avec le `Link` de React Router.
**Impact :** `06-components.md` mis à jour.
**Statut :** appliqué.

### Composants prévus couverts par des utilitaires
**Décision :** pas de composant `DisplayTitle`, `BodyText` ni `Divider`.
**Raison :** `SectionTitle`, les utilitaires de texte et `border-t border-border` couvrent ces besoins ; des composants seraient des enveloppes vides.
**Impact :** à créer plus tard seulement si un besoin réel apparaît.
**Statut :** appliqué.

### Une base de carte unique
**Décision :** `EditorialCard` avec deux variantes (`overlay`, `stacked`) sert de base aux cartes pratiques, coachs et actualités.
**Raison :** structure commune (image, numéro, titre, description, CTA, survol).
**Impact :** les cartes métier seront de fines spécialisations aux Sprints 5, 7 et 8.
**Statut :** appliqué.

### Traitements d'image par props
**Décision :** `MediaFrame` porte `ratio`, `treatment`, `grain`, `vignette` ; aucun effet par défaut. Les traitements sont des filtres CSS.
**Raison :** effets contrôlables image par image, sans retoucher les fichiers.
**Impact :** le dégradé sombre sous le texte des cartes `overlay` est fonctionnel (lisibilité), pas décoratif.
**Statut :** appliqué.

### Tokens d'animation renommés
**Décision :** `DURATION.fast / normal / slow / slower`, `EASE`, `DISTANCE`, `STAGGER`, `SCROLL_START`.
**Raison :** convention par vitesse plutôt que par usage ; ajout des distances et des cascades.
**Impact :** remplace `micro / reveal / image / page` du Sprint 0.
**Statut :** appliqué.

### Corrections GSAP issues de l'audit
**Décision :** `revertOnUpdate` sur la transition de page et le menu mobile ; recalcul de ScrollTrigger après chargement des polices ; `ignoreMobileResize` ; pas d'animation lancée sur une sélection vide.
**Raison :** éviter l'accumulation d'animations au fil des navigations, des positions de déclenchement fausses et des avertissements GSAP.
**Impact :** après 13 navigations enchaînées, le nombre d'animations actives reste celui de la page affichée.
**Statut :** appliqué.

### `tailwind-merge` étendu
**Décision :** déclarer les tailles de texte du projet à `tailwind-merge`.
**Raison :** sans cela, `text-display-l` était pris pour une couleur et supprimé face à `text-primary`.
**Impact :** toute nouvelle taille de texte doit être ajoutée dans `src/lib/utils.ts`.
**Statut :** appliqué.

### Page `/design-system`
**Décision :** page interne chargée à la demande, hors navigation et hors sitemap, avec `noindex` et `Disallow` dans `robots.txt`. La 404 est aussi en `noindex`.
**Raison :** référence visuelle pour les sprints suivants, sans impact sur le bundle principal ni sur le référencement.
**Impact :** la page reste accessible à qui connaît l'URL ; à retirer du build de production si le client le souhaite.
**Statut :** appliqué, retrait en production à décider.

### Baseline de performance
**Décision :** bundle principal de référence = 481 Ko (161 Ko gzip). Aucune dépendance ajoutée au Sprint 1.
**Raison :** suivre l'évolution sans optimiser prématurément.
**Impact :** découpage par route à étudier au Sprint 13.
**Statut :** documenté.

### Logo
**Décision :** le PNG actuel est accepté pour le Sprint 1.
**Impact :** TODO : obtenir une version SVG ou PNG transparent haute qualité.
**Statut :** en attente du club.

---

## 2026-10-04 — Sprint 2 : décisions

### Header sticky à deux états
**Décision :** le header reste sticky et prend le thème (dark ou light) de la section qui passe sous lui, par un fondu de couleurs de 0,5s. En haut de page, il prend le thème de la première section.
**Raison :** deux états demandés, sans transition agressive. Le comportement sticky du Sprint 0 est conservé.
**Impact :** hook `useHeaderTheme`, une lecture de layout par frame pendant le scroll uniquement. Un header transparent posé sur l'image du hero reste à décider au Sprint 3.
**Statut :** appliqué.

### Navigation centrée
**Décision :** grille à 3 colonnes (logo, navigation, CTA) : la navigation est centrée sur la page, pas entre le logo et le CTA.
**Raison :** alignement stable quelle que soit la largeur du logo et du bouton.
**Statut :** appliqué.

### Page active et survol
**Décision :** trait rouge sous le lien (fixe pour la page active, animé au survol). Dans le menu mobile, le lien actif est en rouge.
**Raison :** indication éditoriale, sans fond ni pastille. Le rouge en texte n'est utilisé que sur les grands liens du menu (règle de contraste).
**Statut :** appliqué.

### Menu mobile
**Décision :** overlay noir plein écran avec le nom du club, les 5 liens numérotés, le CTA et une ligne secondaire (Contact, localisation). Une timeline GSAP unique, inversée à la fermeture.
**Raison :** la timeline inversée garantit l'absence d'état résiduel après des ouvertures et fermetures répétées.
**Impact :** « Contact » passe de la liste principale à la ligne secondaire ; les coordonnées s'y afficheront quand elles seront fournies.
**Statut :** appliqué.

### Transition de page par rideau
**Décision :** rideau noir portant « BOXING CLUB / DE LA PLAINE », 0,9s au total.
**Raison :** direction éditoriale et cinématique, rappel de l'affiche de combat ; aucun filtre, flou, canvas ou vidéo.
**Statut :** appliqué.

### Interception des clics plutôt que blocage du routeur
**Décision :** la sortie de page est déclenchée par un écouteur de clics unique sur les liens internes ; le routeur navigue une fois le rideau en place. L'historique (précédent / suivant) n'est jamais intercepté.
**Raison :** bloquer le routeur (`useBlocker`) retarderait aussi le bouton retour et fragiliserait l'historique. Ici, le routing reste intact dans tous les cas, et tous les liens du site sont couverts sans modification.
**Impact :** sur précédent / suivant, il n'y a pas de phase de sortie : le rideau est posé d'un coup puis levé.
**Statut :** appliqué.

### Restauration du défilement
**Décision :** utiliser `ScrollRestoration` de React Router.
**Raison :** haut de page sur un nouveau lien, position retrouvée sur précédent / suivant. Remplace le `scrollTo(0, 0)` systématique du Sprint 0.
**Statut :** appliqué.

### Performance
**Décision :** aucune dépendance ajoutée. Bundle principal : 489 Ko (163 Ko gzip), contre 481 Ko au Sprint 1.
**Statut :** documenté.

### Audit du dépôt public
**Décision :** aucun fichier supprimé ni déplacé. Recommandations remises dans le rapport du Sprint 2.
**Statut :** en attente de validation.

---

## 2026-10-04 — Sprint 3 : décisions

### Composition du hero
**Décision :** photographie plein cadre, titre posé dessus en bas, CTA à droite de la dernière ligne (desktop) ou sous le titre (mobile, tablet).
**Raison :** logique d'affiche de combat ; hiérarchie identité → image → CTA.
**Impact :** la moitié basse de la photographie est couverte par le titre : le sujet doit être cadré dans le tiers supérieur.
**Statut :** appliqué, à confirmer avec la vraie photographie.

### Titre
**Décision :** « BOXING CLUB » en très grand, « DE LA » en petit et empilé, « PLAINE » seul en rouge. 2 lignes à partir de 768px, 3 lignes en mobile. Taille bornée par la largeur et la hauteur de l'écran.
**Raison :** vraie hiérarchie plutôt qu'un nom sur une ligne ; rouge ponctuel ; le hero tient dans un écran bas (1280×720).
**Statut :** appliqué.

### Photographie : placeholder abstrait
**Décision :** aucun visuel figuratif. Un placeholder abstrait (lumière latérale, repère de point focal, mention « PLACEHOLDER — PHOTOGRAPHIE À FOURNIR »).
**Raison :** aucune photographie du club n'est validée ; une image générée ou de banque pourrait passer pour une photo du club.
**Impact :** le rendu final du hero ne peut être jugé pleinement qu'avec la vraie photographie.
**Statut :** en attente de la photographie.

### Contenu du hero
**Décision :** mentions « Paris 15 — Club de boxe », marquées PROVISOIRE dans `src/data/home.ts`. La signature de travail « La boxe, sans compromis. » n'est pas utilisée dans le hero.
**Raison :** pas de slogan définitif tant qu'il n'est pas validé ; mentions purement fonctionnelles.
**Statut :** en attente de l'accroche validée.

### Header transparent
**Décision :** troisième état du header existant, déclenché par `data-header="transparent"` sur une section. Transparent uniquement en haut de cette section ; fond plein dès que la page défile. Le header reste sticky ; le hero passe dessous par une marge négative égale à `--header-height`.
**Raison :** un seul header pour tout le site ; le contenu ne défile jamais à nu sous la navigation.
**Statut :** appliqué.

### CTA du header en contour au-dessus du hero
**Décision :** tant que le header est transparent, son CTA « Inscription » passe en variante `secondary` (contour). Il redevient rouge dès que la page défile.
**Raison :** le hero porte déjà un CTA « Inscription » rouge ; deux aplats rouges identiques à l'écran affaiblissaient la hiérarchie.
**Impact :** écart avec la consigne « CTA visible » du header : il reste visible et cliquable, mais moins prioritaire. À arbitrer.
**Statut :** à valider.

### Pas de `HeroContent` en composant
**Décision :** le bloc de contenu est une `div` dans `Hero` ; `HeroContent` est le nom du type de données.
**Raison :** un composant de plus n'aurait rien encapsulé.
**Statut :** appliqué.

### Aperçus du hero dans `/design-system`
**Décision :** le hero est montré dans deux cadres (iframe sur `/`) aux dimensions desktop et mobile.
**Raison :** sa composition dépend de la taille de l'écran ; c'est le seul moyen de montrer fidèlement les deux versions sur une même page.
**Impact :** le reduced motion y est décrit, pas démontré (il dépend du réglage du système).
**Statut :** appliqué.

### Restauration du défilement durcie
**Décision :** une URL saisie ou un lien externe ouvre toujours la page en haut ; rechargement, précédent et suivant retrouvent la position. `ScrollTrigger.refresh()` est encapsulé pour ne plus déplacer la page.
**Raison :** deux défauts trouvés à l'audit : un chargement direct héritait de la position de la page précédente, et « suivant » perdait la position restaurée.
**Impact :** corrige aussi un défaut latent des Sprints 1 et 2.
**Statut :** appliqué.

### Section histoire temporaire conservée
**Décision :** l'aperçu crème « Plus qu'une salle. Une histoire. » reste sous le hero, marqué temporaire.
**Raison :** il permet de vérifier la bascule du header (transparent → dark → light) ; il sera remplacé au Sprint 4.
**Statut :** temporaire.

---

## 2026-10-04 — Sprint 3 : finalisation avec la photographie réelle

### Photographie du hero
**Décision :** la photographie fournie remplace le placeholder, sans retouche. Seuls le format et les dimensions des fichiers servis changent (AVIF + JPEG, 960 / 1400 / 1838px).
**Raison :** consigne du client ; 94 Ko en AVIF contre 2,3 Mo pour le PNG d'origine.
**Impact :** le placeholder du hero est supprimé. `MediaFrame` accepte désormais `srcSet`, `sizes` et `sources` (aucun nouveau système média).
**Statut :** appliqué.

### Image en bandeau sous 1024px
**Décision :** en mobile et tablet, l'image occupe les 56 % supérieurs du hero au lieu du plein cadre.
**Raison :** la photo est en 2,15:1 ; en plein cadre vertical, on n'en verrait que 21 à 35 %. En bandeau, 38 à 62 %.
**Impact :** remplace la décision « plein cadre partout » prise avec le placeholder.
**Statut :** appliqué.

### Voile renforcé sous la dernière ligne du titre
**Décision :** en plein cadre, voile presque noir sous « PLAINE », dissipé à partir du milieu de l'image.
**Raison :** mesuré sur l'image réelle, le rouge tombait à 2,1:1 sur le sol clair. Le rouge de marque exige un fond très sombre.
**Impact :** le bas de la photo (sol, pieds) est assombri ; la moitié haute (visages, gestes) reste intacte.
**Statut :** appliqué.

### Pas de filtre ni de grain supplémentaire
**Décision :** `treatment="none"`, pas de grain propre à l'image.
**Raison :** la photo est déjà en noir et blanc contrasté ; le grain global du site suffit.
**Statut :** appliqué.

### CTA du header en contour au-dessus du hero
**Décision :** validée par le client.
**Statut :** validé.

### Original sorti de `public/`
**Décision :** l'original de la photographie (2,3 Mo) est déplacé dans `sources/`, dossier ignoré par Git.
**Raison :** il n'était chargé par aucune page mais était copié dans le build.
**Impact :** seules les déclinaisons AVIF / JPEG sont publiées. L'original reste disponible en local.
**Statut :** appliqué, validé par le client.

### Nettoyage du dépôt public
**Décision :** `maquette.png`, `logo.png`, `favicon.png` (racine) et `download/` ne sont plus suivis par Git ; ils restent en local et sont ignorés (`.gitignore`).
**Raison :** recommandations de l'audit du Sprint 2, validées par le client.
**Impact :** ces fichiers restent visibles dans l'historique du commit du Sprint 0 : l'historique n'a pas été réécrit, à la demande du client.
**Statut :** appliqué.

---

## 2026-10-05 — Sprint 4 : décisions

### Histoire officielle intégrée
**Décision :** la section « Histoire du club » reprend tels quels les textes communiqués par le club : création le 13 mai 1991, ouverture à la boxe amateur et éducative d'assaut en 2000, modernisation en 2019, phrase sur le club familial.
**Raison :** informations officielles reçues ; elles remplacent les contenus provisoires envisagés.
**Impact :** `src/data/history.ts` est renseigné. Rien n'a été ajouté ni reformulé.
**Statut :** appliqué.

### Titre de la section
**Décision :** « Une salle. Une histoire. », seconde ligne en rouge.
**Raison :** composition proposée par le client. C'est un choix de design, pas un slogan officiel : c'est noté dans les données.
**Statut :** appliqué.

### Section sur fond crème
**Décision :** `theme="cream"` sur la homepage (le composant accepte aussi `dark`).
**Raison :** respiration après le hero sombre, et registre papier / archive. Le header passe alors en light.
**Statut :** appliqué.

### Timeline en liste, pas en colonnes
**Décision :** trois lignes superposées (filet, année en très grand, événement), décalées à droite du texte.
**Raison :** éviter trois colonnes ou trois cartes identiques ; la même structure fonctionne en mobile ; l'asymétrie vient du décalage.
**Statut :** appliqué.

### Texte et timeline tous deux présents
**Décision :** les paragraphes et la timeline coexistent, bien que 2000 et 2019 apparaissent dans les deux.
**Raison :** demande du client. Les paragraphes racontent, la timeline donne les repères.
**Statut :** appliqué.

### Phrase de clôture mise en avant
**Décision :** la phrase sur le club familial est composée en Anton, « club familial » en rouge.
**Raison :** en faire un élément typographique, comme demandé. Le rouge reste un accent sur deux mots.
**Statut :** appliqué.

### Zone média vide tant qu'il n'y a pas de photographie
**Décision :** `HistoryMedia` n'affiche rien sans photographie. Pas de cadre « à venir », pas de réemploi de la photo du hero.
**Raison :** la section doit fonctionner sans seconde photographie ; le contenu officiel suffit à l'occuper.
**Impact :** remplace la zone hachurée « Photographie à venir » de la première version du sprint.
**Statut :** en attente de la photographie.

### Encadrants : données seulement
**Décision :** les sept encadrants sont enregistrés dans `src/data/coaches.ts` avec leurs diplômes, fonctions et titres ; ils ne sont affichés nulle part. Le type `Coach` gagne `qualifications` et `achievements`.
**Raison :** consigne du client ; la page `/coachs` fera l'objet d'un sprint dédié.
**Impact :** les noms présents sur `maquette.png` sont désormais confirmés par une source officielle.
**Statut :** appliqué.

### Date de création dans les données structurées
**Décision :** `foundingDate: 1991-05-13` ajouté au JSON-LD de `index.html`.
**Raison :** donnée officielle, utile au référencement.
**Statut :** appliqué.

### Hero inchangé
**Décision :** les mentions provisoires du hero (« Paris 15 — Club de boxe ») ne sont pas modifiées.
**Raison :** le hero est hors périmètre de ce sprint. « Depuis 1991 » pourrait désormais y figurer : à décider.
**Statut :** à valider.

### Correctifs avant commit (2026-10-05)
**Décision :** la première entrée de la timeline affiche la date complète « 13 MAI 1991 » ; le hero gagne la mention « Depuis 1991 » au-dessus de « Paris 15 — Club de boxe ».
**Raison :** demandes du client ; les deux informations sont officielles.
**Impact :**
- `HistoryEvent` gagne un champ `date` ; `HeroContent` gagne un champ `since`.
- Dans la timeline, les événements passent à droite, alignés sur le bord droit : avec une date trois fois plus large que les autres, une colonne de gauche commune n'était plus possible. C'est le seul changement de mise en page de la timeline.
- À 1024px, « Création du club » passe sur deux lignes.
- Aucune nouvelle animation : la date suit celle de l'année, la mention suit celle des mentions du hero.
**Statut :** appliqué, validé par le client pour le principe.

---

## 2026-10-05 — Sprint 5 : décisions

### Planning officiel intégré
**Décision :** les dix séances communiquées par le club sont reprises telles quelles dans `src/data/schedule.ts`.
**Raison :** informations officielles ; elles remplacent la liste vide du Sprint 0.
**Impact :** contrôle automatisé : les dix séances affichées sont identiques à la liste fournie.
**Statut :** appliqué.

### Encadrants référencés par identifiant
**Décision :** une séance porte des identifiants d'encadrants ; le nom vient de `coaches.ts`.
**Raison :** une seule orthographe par personne dans tout le site.
**Impact :** « Manuel Tavares » partout, alors que les données reçues contiennent aussi « Tavarès ». À confirmer par le club.
**Statut :** appliqué, orthographe à confirmer.

### Appellations conservées
**Décision :** BEA, BA, Technique, Cardio, Sparing, Préparation physique, Passage de gants sont affichés tels quels.
**Raison :** consigne du client. « Sparing » n'est pas corrigé en « sparring ».
**Statut :** appliqué.

### Rien n'est déduit pour les séances jeunes
**Décision :** les deux séances du mercredi après-midi affichent leur tranche d'âge, sans discipline.
**Raison :** aucune discipline n'a été communiquée pour elles.
**Statut :** appliqué.

### Titre de la section
**Décision :** « À chaque jour, son round. », seconde ligne en rouge.
**Raison :** proposition graphique du client, choisie parce qu'elle annonce la lecture jour par jour. Marquée PROVISOIRE dans les données ; alternative factuelle : « Les entraînements ».
**Statut :** à valider.

### Feuille plutôt que cartes
**Décision :** une liste de sept jours, le jour en très grand à gauche, ses créneaux à droite sur trois colonnes, un filet par jour.
**Raison :** direction « feuille de combat » ; pas de sept cartes identiques ; la hauteur de chaque jour suit son contenu.
**Statut :** appliqué.

### Pas de navigation par jour en mobile
**Décision :** liste verticale simple.
**Raison :** dix créneaux se parcourent en un geste ; un filtre ajouterait une interaction sans gain de lisibilité.
**Statut :** appliqué.

### Repère chiffré calculé
**Décision :** « 7 jours — 10 séances par semaine » sous le titre.
**Raison :** réponse immédiate à « quand puis-je venir ? ». Les deux nombres sont calculés à partir des données, pas saisis.
**Statut :** appliqué.

### Jour en cours
**Décision :** le jour de la semaine du visiteur est signalé par un point rouge et la mention « Aujourd'hui ».
**Raison :** « état actif » en rouge ; aide à trouver la prochaine séance.
**Impact :** non demandé explicitement ; à retirer si le client ne le souhaite pas.
**Statut :** à valider.

### Signification de BEA et BA non affichée
**Décision :** pas de légende.
**Raison :** aucun libellé officiel n'a été communiqué pour ces sigles.
**Impact :** un visiteur débutant peut ne pas les comprendre. À ajouter quand le club aura fourni la formulation.
**Statut :** en attente.

### Image du planning non utilisée
**Décision :** aucune image dans la section.
**Raison :** l'image jointe aux informations vient d'une URL externe dont la licence n'est pas confirmée.
**Statut :** appliqué.

### Correctif commun : fin de `once: true`
**Décision :** tous les reveals au scroll passent par `revealTrigger()` au lieu de `once: true`.
**Raison :** défaut trouvé à l'audit — en revenant sur l'accueil déjà défilée loin (précédent), la page plantait : `once: true` détruisait des déclencheurs pendant que ScrollTrigger recalculait les autres.
**Impact :** `ClubHistory`, `ImageReveal` et `useScrollReveal` sont modifiés sur ce seul point. Le défaut était latent depuis le Sprint 4 et s'est révélé avec le nombre de déclencheurs du planning.
**Statut :** appliqué.

### Bibliothèques dans leurs propres fichiers
**Décision :** au build, React et GSAP sont séparés du code du site (`vite.config.ts`).
**Raison :** avec la section planning, le fichier unique dépassait 500 Ko et le build émettait un avertissement. Le poids total ne change pas (509 Ko, 169 Ko gzip), mais les bibliothèques restent en cache chez le visiteur quand seul le code du site change.
**Impact :** code du site 80 Ko (25 Ko gzip), GSAP 114 Ko, React et routeur 314 Ko. Vérifié sur le build de production.
**Statut :** appliqué.

### Correctifs finaux du Sprint 5 (2026-10-05)
**Décision :**
- Le marquage automatique du jour en cours (« Aujourd'hui », point rouge) est retiré. Le planning reste statique et éditorial.
- Le titre « À chaque jour, son round. » est validé comme titre éditorial du site. Il n'est pas un slogan officiel du club.
**Raison :** arbitrages du client sur les deux points laissés à valider.
**Impact :** la logique de date (`getToday`) est supprimée ; plus aucun rendu ne dépend de l'heure du visiteur. Données, mise en page et animations inchangées.
**Statut :** validé.

---

## 2026-10-05 — Sprint 6 : décisions

### Christophe Tiozzo retiré des coachs actuels et du planning
**Décision :** sa fiche passe en `status: 'former'` ; il n'apparaît plus sur `/coachs` ni sur le créneau du mercredi 18h — 20h, désormais encadré par Manuel Tavares seul.
**Raison :** information du client : il n'est plus présent dans la salle.
**Impact :** c'est la seule modification des données du planning du Sprint 5. À confirmer : le créneau est-il bien assuré par Manuel Tavares seul ? L'intro « Six coachs » reste exacte.
**Statut :** appliqué, créneau à confirmer.

### Un profil par coach, six compositions
**Décision :** pas de grille de cartes ; chaque coach a sa composition desktop, attribuée par `CoachesList`.
**Raison :** direction éditoriale demandée.
**Statut :** appliqué.

### Photos en noir et blanc par filtre
**Décision :** les photos couleur (Paul, Jean-Paul) sont affichées en noir et blanc par un filtre CSS ; les fichiers ne sont pas retouchés.
**Raison :** unifier six sources très différentes et rester cohérent avec le hero.
**Impact :** réversible en une ligne si le client préfère la couleur.
**Statut :** à valider.

### Originaux conservés, copies servies
**Décision :** `public/assets/coach/` n'est pas modifié. Les fichiers affichés sont des copies renommées dans `public/assets/images/coaches/`.
**Raison :** consigne du client ; les originaux n'ont pas d'extension et deux sont des PNG de 2 Mo.
**Impact :** les originaux restent copiés dans le build (4,3 Mo) sans être chargés. À déplacer dans `sources/` si le client l'accepte.
**Statut :** à valider.

### AVIF aux dimensions impaires
**Décision :** la photo en situation de Jean-Paul est rognée d'un pixel (928 × 1692).
**Raison :** son AVIF en 929 × 1693 s'affichait entièrement noir.
**Statut :** appliqué.

### Page `/design-system` non étendue
**Décision :** pas de bloc Coachs ajouté.
**Raison :** non demandé pour ce sprint ; la page `/coachs` fait référence.
**Statut :** à faire si souhaité.

### Jean-Paul Guinvanna : une seule photo
**Décision :** seule la photo en situation (`jp1`) est utilisée ; le portrait en extérieur (`jp2`) est retiré de la page.
**Raison :** demande du client.
**Impact :** son profil reprend une composition à une image. La composition à deux photos reste disponible dans le code si un coach en a deux. L'original `jp2.png` n'est pas supprimé.
**Statut :** appliqué.

---

## 2026-10-05 — Sprint 7 : décisions

### Page Cours typographique
**Décision :** aucune image sur `/cours`.
**Raison :** le brief le permet ; les photos disponibles sont déjà utilisées sur l'accueil et sur `/coachs`.
**Statut :** appliqué.

### Coachs associés en texte, un seul lien
**Décision :** chaque approche cite ses coachs en texte ; un seul lien « Rencontrer les coachs » clôt la séquence.
**Raison :** six liens identiques vers la même page alourdiraient la navigation au clavier.
**Statut :** appliqué.

### Ordre des questions « Pour qui ? »
**Décision :** commencer, progresser, reprendre, boxer.
**Raison :** associer chaque question au profil qui lui correspond (« Tu veux progresser ? » avec « Progresser »). Le brief listait « Tu reprends ? » en deuxième.
**Statut :** à valider.

### Note sur les assauts
**Décision :** « Les assauts ne concernent pas tous les pratiquants. » sous l'approche 03.
**Raison :** consigne de ne pas les présenter comme obligatoires, sans inventer de règle d'accès.
**Statut :** à valider.

### `src/data/practices.ts` conservé mais inutilisé
**Décision :** le fichier du Sprint 0 (quatre pratiques aux descriptions `TODO`) n'est ni utilisé ni supprimé.
**Raison :** la page est construite sur les approches fournies ; la suppression n'a pas été demandée.
**Statut :** à nettoyer sur décision du client.

---

## 2026-10-05 — Sprint 9 : décisions

### Sprint 8 (/club) en attente
**Décision :** la page `/club` n'est pas développée.
**Raison :** le client attend des témoignages de membres.
**Statut :** en attente.

### Un seul planning : `ScheduleSheet`
**Décision :** la feuille et son reveal sont extraits dans `ScheduleSheet`, utilisé par l'accueil et par `/planning`.
**Raison :** ne pas avoir deux systèmes de planning.
**Impact :** `TrainingSchedule` (accueil, validé) est modifié pour déléguer la feuille ; rendu et animation vérifiés identiques (10 séances, mêmes textes, pas de numéro sur l'accueil).
**Statut :** appliqué.

### Jours numérotés sur la page seulement
**Décision :** 01 à 07 au-dessus du nom du jour, sur `/planning` uniquement.
**Raison :** demandé pour la page ; l'aperçu de l'accueil reste tel que validé.
**Statut :** appliqué.

### Ouverture compacte, CTA en contour
**Décision :** l'ouverture n'occupe pas tout l'écran, et « Voir les cours » est un bouton en contour.
**Raison :** page pratique : la feuille doit s'annoncer tout de suite ; le seul bouton rouge de la page est « Inscription », en clôture.
**Statut :** à valider.

### Repères calculés, source affichée
**Décision :** chaque repère liste ses séances d'après les mentions exactes du planning et écrit cette mention.
**Raison :** aider à lire le planning sans créer de filtres ni de catégories officielles.
**Impact :** « Assaut » regroupe « Sparing » et « Passage de gants », ce que le planning ne dit pas lui-même. À valider par le club.
**Statut :** à valider.

### Format des horaires
**Décision :** « 18h — 20h30 », comme sur l'accueil (le brief montrait aussi « 18:00 — 20:30 » à titre conceptuel).
**Raison :** conserver le format validé au Sprint 5.
**Statut :** appliqué.

---

## 2026-10-05 — Sprint 10 : décisions

### Onglet « Actualités » retiré
**Décision :** l'entrée disparaît de la navigation (header, menu mobile, pied de page) et du sitemap ; la route reste.
**Raison :** demande du client, « pour le moment ».
**Impact :** modification de la navigation validée, sur instruction explicite. La navigation reste centrée.
**Statut :** appliqué.

### Documents officiels publiés
**Décision :** les formulaires du dossier local `download/` sont copiés dans `public/assets/documents/` sous des noms simples et proposés au téléchargement.
**Raison :** le brief demande d'utiliser les fichiers officiels présents dans le projet. Les fichiers identiques entre les deux pratiques ne sont publiés qu'une fois.
**Impact :** ces PDF redeviennent publics (ils avaient été retirés du dépôt au nettoyage du Sprint 3, comme fichiers de travail). `download/` reste ignoré.
**Statut :** à valider.

### « Engagement amateur » non publié
**Décision :** listé pour la pratique BA avec la mention « Document à fournir », sans lien.
**Raison :** le fichier fourni nomme des coachs qui ne sont plus à jour, dont Christophe Tiozzo.
**Statut :** en attente d'une version à jour.

### Une seule adresse e-mail
**Décision :** `bclaplaine@gmail.com` pour le dossier comme pour le cours d'essai.
**Raison :** consigne du brief, bien qu'une seconde adresse figure dans les informations d'origine.
**Statut :** à confirmer par le club.

### RIB par lien externe
**Décision :** bouton vers le PDF officiel hébergé sur le site actuel du club ; aucun IBAN ni BIC dans le site.
**Raison :** consigne du client.
**Impact :** dépendance au site actuel ; à rapatrier avant sa fermeture.
**Statut :** appliqué.

### Cours d'essai avant l'inscription, sans réservation
**Décision :** section distincte placée avant le parcours d'inscription ; formulaire à télécharger puis e-mail. Aucun créneau à choisir.
**Raison :** procédure du club ; éviter que le visiteur croie devoir prendre sa licence avant d'essayer.
**Statut :** appliqué.

### Pratiques et tarifs répartis dans les étapes
**Décision :** pas de section « Pratiques » séparée : les deux pratiques structurent l'étape 02 (documents) et l'étape 03 (tarifs).
**Raison :** éviter d'afficher trois fois les mêmes tarifs ; aucune différence entre pratiques n'a été fournie hors documents.
**Statut :** à valider.

### Correctifs communs
- `AppLink` : prise en charge des fichiers (PDF) ; sans cela le routeur les prenait pour des pages.
- `RootLayout` : la clé de restauration du défilement tient compte de l'ancre.

---

## 2026-10-05 — Sprint Coordonnées : décisions

### Source unique des coordonnées
**Décision :** `src/data/contact.ts`. Le bloc `contact` vide de `site.ts` est supprimé ; la page Inscription lit son e-mail dans la nouvelle source.
**Raison :** coordonnées officielles fournies par le club.
**Impact :** les données structurées de `index.html` reprennent ces valeurs en dur (fichier statique).
**Statut :** appliqué.

### Lien de carte
**Décision :** lien externe vers Google Maps, construit à partir de l'adresse. Aucune carte embarquée, aucune dépendance.
**Raison :** consigne du client.
**Statut :** appliqué ; service à changer sur demande.

### Clôture de la page Inscription
**Décision :** le titre « Écrivez au club. » devient « Contactez le club. », et le téléphone est ajouté au-dessus de l'e-mail.
**Raison :** avec un numéro de téléphone, « Écrivez » ne convenait plus.
**Impact :** retouche d'une page validée, limitée à ce bloc.
**Statut :** à valider.

### Menu mobile inchangé
**Décision :** les coordonnées n'y sont pas ajoutées.
**Raison :** non demandé ; le menu tient sans défilement tel quel.
**Statut :** appliqué.

### Mention « Aucun avis »
**Décision :** non affichée ; aucun avis ni note sur le site ou dans les données structurées.
**Statut :** appliqué.

---

## 2026-10-05 — Sprint Mentions légales : décisions

### Hébergeur marqué « À confirmer »
**Décision :** « Wix » est affiché, suivi de [À confirmer] ; ses coordonnées sont [À confirmer].
**Raison :** Wix est l'hébergeur du site actuel du club. Le nouveau site n'est pas un site Wix : son hébergeur réel devra figurer ici, avec sa raison sociale, son adresse et son téléphone.
**Impact :** à régler avant la mise en ligne.
**Statut :** en attente.

### Politique de confidentialité limitée aux traitements réels
**Décision :** le texte décrit l'absence de collecte par le site, l'usage des e-mails envoyés au club, le stockage de la position de défilement, les liens sortants et les droits des personnes.
**Raison :** consigne du client ; état vérifié (aucun cookie, aucune requête tierce).
**Impact :** les durées de conservation ne sont pas indiquées (non fournies).
**Statut :** à faire relire par le club.

### Pas de page Cookies ni de bandeau
**Décision :** une rubrique « Cookies » dans la politique de confidentialité indique qu'aucun cookie n'est déposé.
**Raison :** aucun cookie ni traceur ; la mémorisation de la position de défilement est purement technique.
**Statut :** appliqué.

### Adresse issue de la source unique
**Décision :** l'adresse affichée est celle de `contact.ts` (« 13 Rue du Général Guillaumat »), et non la graphie « 13, rue du Général Guillaumat » du brief juridique.
**Raison :** une seule source pour tout le site.
**Statut :** à valider.

### Indexation
**Décision :** pages juridiques indexables et présentes dans le sitemap.
**Raison :** cohérence avec le système existant, où seules la 404 et `/design-system` sont en `noindex`.
**Statut :** appliqué.


---

## 2026-11-09 — Page Club : décisions

### Page développée sans attendre les témoignages
**Décision :** `/club` est construite ; la section témoignages existe dans le code mais ne s'affiche pas tant que `CLUB_PAGE.testimonials.items` est vide.
**Raison :** brief du client (« prévoir l'architecture », « pas de section vide ni de placeholder »).
**Statut :** appliqué.

### Photographies de la salle
**Décision :** les trois photographies du dossier « la salle » sont utilisées ; originaux copiés dans `sources/la-salle/` (ignoré par Git), fichiers servis dans `public/assets/images/club/` (AVIF + JPEG, 720 et 1086px ; 6,6 Mo → environ 300 Ko en AVIF).
**Raison :** le dossier se trouvait dans `dist/assets/`, vidé à chaque build ; il est mis à l'abri avant le premier build.
**Impact :** aucune photo n'est associée à une date passée. Les deux détails recadrés (coin du ring, sac) ont été retirés à la demande du client ; la séquence garde deux photos : « Les rings » (la salle en compte deux) et « Les sacs de frappe ».
**Statut :** à valider.

### Photographie « photo de boxe/11.JPG » non utilisée
**Décision :** non utilisée ; copiée dans `sources/photo-de-boxe/`.
**Raison :** hors du dossier « la salle » ; personnes identifiables (dont un mineur), filigrane d'un photographe, salle différente.
**Statut :** à décider par le client (droits, autorisations).

### Hero en deux colonnes
**Décision :** texte à gauche, photographie verticale à droite jusqu'au bord de l'écran (desktop) ; photo en bandeau puis texte (mobile).
**Raison :** les photographies sont verticales (3:4) et font 1086px de large : en plein écran horizontal, elles seraient recadrées à l'excès et agrandies.
**Statut :** appliqué.

### Histoire : textes officiels, sans photographie
**Décision :** chaque date officielle reçoit le paragraphe officiel correspondant (1991, 2000, 2019). Aucune image dans cette section.
**Raison :** ne pas présenter les photos actuelles comme des archives.
**Statut :** appliqué.

### Renvois avec des textes déjà validés
**Décision :** le bloc Coachs reprend le titre et la phrase de `/coachs`, le bloc Cours ceux de `/cours`, la clôture la phrase « Il ne reste plus qu'à pousser la porte. » de `/planning`.
**Raison :** ne rien inventer.
**Statut :** appliqué.

### Intitulés ajoutés, à valider
« Trois dates, une salle. » (histoire), « Les rings. Les sacs. Le sol rouge. » (la salle), « Nous trouver » (lien secondaire de la clôture), « Les membres / Ils racontent le club. » (témoignages, non affichés).
**Statut :** à valider.


---

## 2026-11-09 — Sprint Photos de boxe : décisions (branche `feature/boxing-photos-integration`)

### Hero de l'accueil inchangé
**Décision :** la « photo 05 » a été essayée dans le hero, puis retirée à la demande du client : le hero garde sa photographie d'origine, son cadrage et son voile `strong`. Les fichiers générés pour l'essai et le voile `lowkey` ont été supprimés ; l'original reste dans `sources/photo-de-boxe/05.jpg`.
**Statut :** validé par le client.

### Autres photographies intégrées
| Photo | Fichier servi | Emplacement |
|---|---|---|
| 01 — montée sur le ring | `boxe/boxe-ring` | Accueil, zone média de la section Histoire (prévue au Sprint 4) |
| 10 — au bord du ring | `boxe/boxe-coin` | `/club`, « L'esprit du club », légende « Au bord du ring » |
| 03 — pattes d'ours | `boxe/boxe-technique` | `/cours`, introduction, légende « Technique » |
| 07 — échange en assaut | `boxe/boxe-assaut` | `/cours`, introduction, légende « Assauts » |

**Non utilisées :** 02, 04, 05 (essayée dans le hero, retirée), 06, 08, 09, 11.
**Raison :** la qualité plutôt que la quantité ; ces photos viennent d'une soirée d'assauts dans une autre salle : elles ne vont donc pas dans « La salle » du club.
**Statut :** à valider.

### Page Cours avec photographies
**Décision :** la page n'est plus entièrement typographique (décision du Sprint 7) : deux photos sous l'introduction.
**Raison :** brief du client (« montrer la pratique, les entraînements et les assauts »).
**Statut :** à valider.

### Coachs non modifiés
**Décision :** aucune photo ajoutée sur `/coachs`.
**Raison :** l'entraîneur des photos 03, 08 et 10 ressemble à Jean-Paul Guinvanna, mais son identité n'est pas confirmée. Les personnes ne sont nommées nulle part.
**Statut :** à confirmer par le club.

### Crédit photographique
Plusieurs photos portent le filigrane « M7S Production ». Le filigrane n'est ni retiré ni masqué volontairement ; certains cadrages le coupent. Un crédit dans le pied de page ou les mentions légales reste à décider.
**Statut :** à décider.

### Pas de tests Vitest
Le projet ne contient ni Vitest ni script `test` : aucun test n'a été lancé, aucune dépendance ajoutée.

---

## 2026-12-27 — Sprint 11 : espace admin

### Vercel Blob privé plutôt que Supabase
**Décision :** les fichiers sont stockés dans un espace Vercel Blob privé, sans base de données.
**Raison :** les documents changent une fois par an ; le client a jugé Supabase trop lourd, et son offre gratuite se met en pause après une semaine sans activité. Le site est déjà chez Vercel.
**Impact :** 1 Go inclus dans l'offre gratuite. Au-delà des quotas, l'accès au stockage est suspendu 30 jours : la page Inscription revient alors aux PDF livrés avec le site.
**Statut :** appliqué, mise en service à faire.

### Mot de passe partagé
**Décision :** un seul mot de passe pour le bureau, au lieu du lien par e-mail montré sur la maquette.
**Raison :** l'envoi d'e-mails demanderait un service et un domaine configuré en plus.
**Impact :** pas de suivi de qui a fait quoi. Changer le mot de passe déconnecte tout le monde.
**Statut :** à valider.

### Une seule version conservée
**Décision :** remplacer un fichier supprime la version précédente.
**Raison :** ne pas garder de documents inutiles.
**Impact :** le bureau garde ses originaux ; les PDF livrés avec le site restent dans le dépôt.
**Statut :** à valider.

### Pas de dossiers d'adhérents
**Décision :** l'espace ne prévoit ni certificats médicaux remplis, ni dossiers d'inscription.
**Raison :** ce sont des données de santé, avec des obligations propres.
**Statut :** à valider.


---

## 2026-12-27 — Neon, branches dev et production

### Neon plutôt que Supabase
**Décision :** la base de données est un projet Postgres Neon, avec une branche `dev` et une branche `production`. Remplace « Vercel Blob privé plutôt que Supabase » pour la liste des documents ; les PDF restent dans Vercel Blob.
**Raison :** choix du client. Le site va gérer des comptes adhérents, un planning et un suivi des paiements, et le client n'avait plus de projet Supabase gratuit disponible.
**Impact :** offre gratuite : 1 Go, retour en arrière de 6 heures, aucune sauvegarde programmée.
**Statut :** codé et essayé sur un Postgres local ; reste à relier au projet Neon.

### Connexion par `pg`
**Décision :** pilote `pg` avec un groupe de connexions, fermé par `attachDatabasePool`.
**Raison :** recommandation de Neon pour les fonctions Vercel ; fonctionne aussi avec un Postgres local.
**Statut :** appliqué.

### Branches Git
**Décision :** `dev` reçoit les pull requests, `main` est la production.
**Raison :** demande du client ; `main` déploie déjà le site en ligne.
**Statut :** appliqué.


---

## 2026-12-27 — Connexion des adhérents

### Une page à la fois
**Décision :** chaque page de la maquette a sa pull request vers `dev`, vue par le client avant la suivante.
**Raison :** demande du client.
**Statut :** appliqué, en commençant par `/connexion`.

### Lien à usage unique, sans envoi d'e-mail par le site
**Décision :** le bureau transmet lui-même le lien d'accès ; un mot de passe oublié se règle en demandant un nouveau lien.
**Raison :** envoyer des e-mails demanderait un service et un domaine configuré en plus.
**Statut :** à valider ; les liens se créent dans `/admin/adherents` et sont valables 14 jours.

### Un compte, plusieurs adhérents
**Décision :** l'adresse e-mail identifie un compte, qui pourra suivre plusieurs personnes (un parent et ses enfants).
**Raison :** les cours 6/11 ans et 12/16 ans concernent des mineurs.
**Statut :** à valider.

---

## 2026-12-28 — Actualités

### Une seule page pour tous les articles
**Décision :** `/actualites` affiche chaque article en entier, du plus récent au plus ancien.
**Raison :** textes courts et peu nombreux ; une page par article pourra venir plus tard.
**Statut :** à valider.

### Onglet « Actualités » remis
**Décision :** la page revient dans le menu, le pied de page et le plan du site.
**Raison :** demande du client, maintenant que le bureau peut y publier. Remplace le retrait décidé auparavant.
**Statut :** appliqué.

---

## 2026-12-28 — Thème clair et sombre

### Deux thèmes, d'abord dans les espaces adhérent et bureau
**Décision :** `data-theme="light"` (fond crème, cartes blanches) ou `"dark"` (l'apparence d'origine) sur le cadre des espaces. Le site public suivra dans sa propre pull request.
**Raison :** demande du client, maquette validée le 2026-12-28 ; une page à la fois.
**Statut :** appliqué.

### Réglage de l'appareil, puis choix mémorisé
**Décision :** sans choix, le thème suit l'appareil ; le choix « Clair / Sombre » est ensuite gardé dans le navigateur (`localStorage`, clé `theme`).
**Raison :** aucun compte ni appel au serveur n'est nécessaire.
**Impact :** le choix vaut pour un navigateur, pas pour tous les appareils d'une personne.
**Statut :** appliqué.

### Un seul thème par page sur le site public et la connexion
**Décision :** toutes les sections suivent le thème choisi, au lieu d'alterner noir et crème ; un filet sépare les sections. Le bouton lune / soleil est dans l'en-tête, qui ne change plus de couleur d'une section à l'autre. Le pied de page reste noir dans les deux thèmes.
**Raison :** maquette validée ; un thème sombre avec de grands blocs crème n'en serait pas un.
**Statut :** appliqué.

### Accueil clair : la photo en bandeau
**Décision :** en clair, la photo est un bandeau sous l'en-tête et le titre se lit dessous, en noir sur crème. En sombre, elle reste plein cadre.
**Raison :** le titre noir ne serait pas lisible sur la photo.
**Statut :** appliqué.

### Thème posé avant le premier affichage
**Décision :** un petit script dans `index.html` pose `data-mode` sur `<html>` ; `src/lib/theme.ts` prend le relais. Un test vérifie que les deux donnent le même résultat.
**Raison :** éviter un éclair noir au chargement pour qui a choisi le thème clair.
**Statut :** appliqué.

---

## 2026-12-28 — Paiement en plusieurs fois

### Des versements au lieu d'une case « Virement reçu »
**Décision :** le bureau note chaque versement (montant et date) dans le dossier d'inscription ; le site le déduit de la cotisation. L'adhérent voit ses versements et le reste à payer dans son espace.
**Raison :** demande du client, certains adhérents règlent en plusieurs fois.
**Impact :** un dossier n'est « Complet » que lorsque le reste à payer est nul. Migration `0006_payments.sql`, à appliquer avant la mise en ligne.
**Statut :** à valider.

---

## 2026-12-28 — Photos sur tout le site

### Photographies ajoutées
**Décision :** 02 (clôture de `/club`), 04 (cours d'essai, `/inscription`), 05 (ouverture de `/actualites`), 06 (clôture de `/planning`), 08 et 09 (clôture de l'accueil) ; la photo des sacs de la salle ouvre `/contact`.
**Raison :** demande du client (« des photos un peu partout »). Remplace la liste « Non utilisées » du 2026-11-09.
**Impact :** 11 reste écartée (un enfant y est reconnaissable). `/coachs`, le hero de l'accueil et « La salle » restent inchangés.
**Statut :** à valider ; accord des personnes reconnaissables et crédit « M7S Production » à confirmer.

### Photos sans légende
**Décision :** les légendes et numéros sous les photos sont retirés ; le texte alternatif reste.
**Raison :** demande du client.
**Statut :** appliqué.
