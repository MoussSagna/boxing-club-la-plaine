/*
 * Types métier — référence : docs/07-content.md
 */

export type Practice = {
  id: string
  title: string
  shortDescription: string
  image: string
  ageRange?: string
  href: string
}

export type CoachPhoto = {
  /** `portrait` : le coach seul. `action` : en situation dans la salle ou au bord du ring. */
  kind: 'portrait' | 'action'
  /** Image de repli (JPEG). */
  src: string
  srcSet?: string
  /** Formats modernes (AVIF). */
  sources?: { type: string; srcSet: string }[]
  width: number
  height: number
  alt: string
  /** Point d'intérêt de l'image, en % : il reste dans le cadre au recadrage. */
  focalPoint?: { x: number; y: number }
}

export type Coach = {
  id: string
  name: string
  /** `former` : n'encadre plus actuellement ; n'apparaît ni parmi les coachs ni au planning. */
  status: 'current' | 'former'
  role?: string
  specialty?: string
  /** Diplômes et fonctions, tels que communiqués par le club. */
  qualifications: string[]
  /** Titres sportifs, tels que communiqués par le club. */
  achievements?: string[]
  /** Style de cours : un intitulé court et une phrase de description. */
  style?: {
    label: string
    description: string
  }
  /** Photographies réelles uniquement. Liste vide : un état « Photo à venir » est affiché. */
  photos: CoachPhoto[]
  bio?: string
}

export type CoachesPageContent = {
  eyebrow: string
  title: {
    lines: string[]
    accent: string
  }
  text: string
}

/** Actualité du club, écrite par le bureau. */
export type Post = {
  id: string
  title: string
  body: string
  /** Faux : brouillon, visible du bureau seulement. */
  published: boolean
  /** Jour de la première publication (AAAA-MM-JJ). */
  day: string | null
  /** Adresse de la photo. */
  photo: string | null
}

export type DayId =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

/** Un créneau d'entraînement. */
export type TrainingSession = {
  id: string
  day: DayId
  /** Heure de début, au format 24 h `HH:MM`. */
  start: string
  /** Heure de fin, au format 24 h `HH:MM`. */
  end: string
  /** Tranche d'âge, telle que communiquée par le club (ex. « 6/11 ans »). */
  ageRange?: string
  /** Identifiants des encadrants (voir `src/data/coaches.ts`). */
  coachIds: string[]
  /** Disciplines, telles que communiquées par le club (BEA, BA). */
  disciplines: string[]
  /** Contenu de la séance, tel que communiqué par le club (Technique, Cardio…). */
  tags?: string[]
}

export type ScheduleDay = {
  id: DayId
  /** Nom complet, ex. « Lundi ». */
  label: string
  /** Abréviation, ex. « Lun ». */
  short: string
  sessions: TrainingSession[]
}

export type TrainingScheduleContent = {
  eyebrow: string
  title: {
    lines: string[]
    accent: string
  }
  days: ScheduleDay[]
  action: NavItem
}

export type HistoryEvent = {
  id: string
  year: string
  /** Date complète (AAAA-MM-JJ) quand elle est connue : elle est alors affichée à la place de l'année. */
  date?: string
  title: string
  description?: string
  image?: string
}

export type ClubHistoryContent = {
  eyebrow: string
  title: {
    /** Lignes du titre, en très grand. */
    lines: string[]
    /** Dernière ligne, accentuée en rouge. */
    accent: string
  }
  paragraphs: string[]
  events: HistoryEvent[]
  /** Phrase de clôture, traitée comme un élément typographique. */
  philosophy: {
    text: string
    /** Passage de `text` mis en avant. */
    highlight?: string
  }
  action: NavItem
  /** Photographie d'archive ou du club. Absente : la section s'en passe. */
  media?: {
    src: string
    srcSet?: string
    sizes?: string
    /** Formats modernes (AVIF). */
    sources?: { type: string; srcSet: string }[]
    alt: string
    width?: number
    height?: number
    treatment?: 'none' | 'monochrome' | 'contrast' | 'red'
  }
}

export type NavItem = {
  label: string
  href: string
}

export type HeroContent = {
  title: {
    /** Mots principaux, en très grand. */
    lead: string[]
    /** Mots de liaison, en petit, empilés. */
    connector: string[]
    /** Mot accentué en rouge. */
    accent: string
  }
  /** Repère historique, affiché en tête des mentions (ex. « Depuis 1991 »). */
  since?: string
  /** Mentions courtes affichées au-dessus du titre. */
  meta: string[]
  primaryCta: NavItem
  secondaryCta?: NavItem
  media: {
    /** Image de repli (JPEG). */
    src: string
    srcSet?: string
    sizes?: string
    /** Formats modernes (AVIF, WebP). */
    sources?: { type: string; srcSet: string }[]
    width?: number
    height?: number
    alt: string
    /** Point d'intérêt de l'image, en % (0–100), conservé au recadrage. */
    focalPoint?: { x: number; y: number }
    /** Point d'intérêt en cadrage vertical (mobile), si différent. */
    focalPointMobile?: { x: number; y: number }
    /** Thème clair, à partir de 1024px. */
    focalPointLight?: { x: number; y: number }
    treatment?: 'none' | 'monochrome' | 'contrast' | 'red'
    /** Voile de lisibilité sous le titre et le header. */
    overlay?: 'none' | 'soft' | 'strong'
    grain?: boolean
    vignette?: boolean
  }
}

/** Une dimension du travail en cours (technique, préparation physique, assauts…). */
export type CourseApproach = {
  id: string
  title: string
  /** Phrase courte sous le titre. */
  intro: string
  /** Dimensions travaillées, quand elles sont listées. */
  points?: string[]
  description?: string
  /** Précision affichée telle quelle sous le contenu. */
  note?: string
  /** Coachs particulièrement associés (identifiants de `src/data/coaches.ts`). */
  coachIds: string[]
}

/** Un profil de pratiquant dans lequel le visiteur peut se reconnaître. */
export type CourseProfile = {
  id: string
  question: string
  label: string
  description: string
}

export type CoursesPageContent = {
  hero: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    text: string
    primaryCta: NavItem
    secondaryCta: NavItem
  }
  intro: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    text: string[]
    /** Photographies facultatives sous le texte (pratique réelle au club). */
    photos?: ClubFrame[]
  }
  approaches: {
    eyebrow: string
    title: string
    items: CourseApproach[]
    action: NavItem
  }
  spotlight: {
    eyebrow: string
    title: string
    coachId: string
    quote: string
    points: string[]
  }
  profiles: {
    eyebrow: string
    title: string
    items: CourseProfile[]
  }
  outro: {
    eyebrow: string
    /** Dernière ligne du titre ; les deux premières sont calculées à partir du planning. */
    closing: string
    primaryCta: NavItem
    secondaryCta: NavItem
  }
}

/** Repère de lecture du planning : regroupe les séances qui portent certaines mentions. */
export type ScheduleMarker = {
  id: string
  label: string
  /** Mentions du planning (contenus de séance) qui rattachent une séance à ce repère. */
  tags?: string[]
  /** Rattache les séances qui portent une tranche d'âge. */
  youth?: boolean
}

export type PlanningPageContent = {
  hero: {
    eyebrow: string
    /** Fin du sous-titre ; le début (« 7 jours. 10 séances. ») est calculé. */
    closing: string
    primaryCta: NavItem
    secondaryCta: NavItem
  }
  sheetTitle: string
  markers: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    text: string
    items: ScheduleMarker[]
    action: NavItem
  }
  coaches: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    text: string
    action: NavItem
  }
  outro: {
    title: { lines: string[]; accent: string }
    text: string
    primaryCta: NavItem
    secondaryCta: NavItem
    /** Photographie facultative, à droite du texte. */
    photo?: ClubFrame
  }
}

/** Pratique pour laquelle on s'inscrit (appellations du club). */
export type RegistrationPractice = {
  id: string
  label: string
  /** Tarif en euros, tel que communiqué par le club. */
  price: number
}

/** Où le document est visible : sur le site public, ou seulement dans l'espace admin. */
export type DocumentSpace = 'site' | 'club'

/** Emplacement sur la page Inscription : une pratique (ou les deux), l'essai ou le règlement. */
export type SiteCategory = 'bea-ba' | 'bea' | 'ba' | 'essai' | 'reglement'
/** Classement des documents internes au bureau. */
export type ClubCategory = 'vie-associative' | 'factures' | 'assurance' | 'autre'

/** Fichier déposé depuis l'espace admin. */
export type StoredFile = {
  /** Chemin dans le stockage privé : jamais envoyé au navigateur d'un visiteur. */
  pathname: string
  name: string
  size: number
  uploadedAt: string
}

export type ClubDocument = {
  id: string
  title: string
  space: DocumentSpace
  category: SiteCategory | ClubCategory
  /** Saison de validité, ex. `2026-2027`. `null` : valable jusqu'au remplacement. */
  season: string | null
  /** Fichier livré avec le site, utilisé tant qu'aucun fichier n'est déposé. */
  href: string | null
  /** `true` : `href` pointe vers l'ancien site du club, à remplacer avant sa fermeture. */
  legacy?: boolean
  file: StoredFile | null
  hidden: boolean
}

/** Ce que le site public connaît d'un document. */
export type PublicDocument = {
  id: string
  title: string
  category: SiteCategory
  /** `null` : document pas encore fourni — jamais de lien fabriqué. */
  href: string | null
}

/** Compte d'un adhérent, créé par le club. */
export type Account = { email: string }

/** Appellations du club : BEA (loisir), BA (compétiteurs), et les deux groupes de jeunes. */
export type Formula = 'bea' | 'ba' | '6-11' | '12-16'

/** Versement noté par le bureau : tout ou partie de la cotisation. */
export type Payment = {
  amountCents: number
  /** Jour (AAAA-MM-JJ) où le bureau l'a constaté. */
  paidOn: string
}

/** Inscription d'une personne pour une saison. */
export type Registration = {
  season: string
  formula: Formula
  licenceNumber: string | null
  licenceValidated: boolean
  /** `null` : montant pas encore indiqué par le bureau. */
  amountCents: number | null
  /** Versements reçus, du plus ancien au plus récent. */
  payments: Payment[]
}

/** Personne suivie par un compte : l'adhérent, ou l'enfant d'un parent. */
export type Member = {
  id: string
  firstName: string
  lastName: string
  registrations: Registration[]
}

/** Adhérent vu par le bureau. */
export type AdminMember = Member & {
  email: string
  /** active : mot de passe choisi — pending : lien valable, pas encore utilisé — expired : lien à refaire */
  access: 'active' | 'pending' | 'expired'
}

export type MembersUpdate = {
  members: AdminMember[]
  /** Jeton du lien d'accès qui vient d'être créé : il n'est affiché qu'une fois. */
  token: string | null
}

export type Cancellation = {
  /** Identifiant de la séance (`src/data/schedule.ts`) ou du cours ajouté. */
  sessionId: string
  /** AAAA-MM-JJ */
  day: string
  reason: string
}

/** À qui s'adresse un cours ajouté par le bureau. */
export type Audience = 'bea-ba' | Formula

/** Cours ajouté par le bureau, en plus du planning officiel. */
export type AddedCourse = {
  id: string
  /** AAAA-MM-JJ */
  firstDay: string
  /** Chaque semaine à partir de `firstDay`, sinon ce jour-là seulement. */
  weekly: boolean
  start: string
  end: string
  audience: Audience
  coachIds: string[]
}

/** Ce qui change le planning officiel sur une période. */
export type PlanningChanges = {
  cancellations: Cancellation[]
  courses: AddedCourse[]
}

export type MemberSpace = PlanningChanges & {
  account: Account
  members: Member[]
}

/** Fragment de texte ; `strong` le met en évidence typographiquement. */
export type TextPart = { text: string; strong?: boolean }

/** Une ligne « intitulé : valeur » d'une page juridique. */
export type LegalRow = {
  label: string
  /** Valeur sur une ou plusieurs lignes. Absente : l'information reste à confirmer. */
  value?: string | string[]
  href?: string
  /** Information non fournie ou non vérifiée : affichée avec la mention « À confirmer ». */
  toConfirm?: boolean
}

export type LegalSection = {
  id: string
  title: string
  paragraphs?: string[]
  rows?: LegalRow[]
  items?: string[]
  /** Lien de fin de section. */
  link?: NavItem
}

/** Photographie réelle du club, servie en AVIF + JPEG. */
export type ClubPhoto = {
  /** Image de repli (JPEG). */
  src: string
  srcSet?: string
  /** Formats modernes (AVIF). */
  sources?: { type: string; srcSet: string }[]
  width: number
  height: number
  alt: string
  /** Point d'intérêt de l'image, en % : il reste dans le cadre au recadrage. */
  focalPoint?: { x: number; y: number }
}

/** Une image de la séquence « La salle ». */
export type ClubFrame = {
  id: string
  photo: ClubPhoto
}

/** Un chapitre de l'histoire : une date officielle et le texte officiel qui la raconte. */
export type ClubChapter = {
  event: HistoryEvent
  text: string
}

/**
 * Témoignage d'un membre. Uniquement des propos réels, recueillis auprès des membres
 * et validés par le club : jamais de texte inventé ni d'avis fabriqué.
 */
export type Testimonial = {
  id: string
  quote: string
  /** Nom ou prénom, tel que le membre accepte qu'il soit publié. */
  author: string
  /** Précision facultative, ex. « Membre depuis 2015 », « Boxe loisir ». */
  detail?: string
}

export type ClubPageContent = {
  hero: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    /** Date de création (AAAA-MM-JJ). */
    founded: string
    /** Libellé de la date, ex. « Création du club ». */
    foundedLabel: string
    photo: ClubPhoto
  }
  story: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    chapters: ClubChapter[]
  }
  space: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    /** Photographies, dans l'ordre de la séquence. */
    frames: ClubFrame[]
  }
  spirit: {
    eyebrow: string
    /** Composition typographique : ligne, mots de liaison en petit, ligne accentuée. */
    title: { lead: string; connector: string; accent: string }
    philosophy: ClubHistoryContent['philosophy']
    /** Photographie facultative, posée à gauche de la phrase. */
    photo?: ClubFrame
  }
  testimonials: {
    eyebrow: string
    title: string
    items: Testimonial[]
  }
  next: {
    eyebrow: string
    title: { lines: string[]; accent: string }
    text: string
    links: NavItem[]
  }[]
  outro: {
    title: { lines: string[]; accent: string }
    text: string
    primaryCta: NavItem
    secondaryCta: NavItem
    /** Photographie facultative, à droite du texte. */
    photo?: ClubFrame
  }
}

export type LegalPageContent = {
  eyebrow: string
  title: { lines: string[]; accent: string }
  sections: LegalSection[]
}
