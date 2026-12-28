-- Actualités du club, écrites dans /admin/actualites et lues sur /actualites.
create table posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (title <> '' and length(title) <= 120),
  body text not null check (length(body) <= 10000),
  photo_pathname text,
  -- Faux : brouillon, visible du bureau seulement.
  published boolean not null default false,
  -- Date de la première publication, gardée si l'actualité est retirée puis remise en ligne.
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  check (not published or (published_at is not null and body <> ''))
);
