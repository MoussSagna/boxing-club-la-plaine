-- Documents du club modifiés ou ajoutés depuis /admin.
-- La liste de départ reste dans src/data/documents.ts ; les PDF restent dans l'espace Vercel Blob.
create table documents (
  id text primary key,
  position integer not null,
  title text not null,
  space text not null check (space in ('site', 'club')),
  category text not null,
  season text,
  href text,
  legacy boolean not null default false,
  hidden boolean not null default false,
  file_pathname text,
  file_name text,
  file_size integer,
  file_uploaded_at timestamptz,
  updated_at timestamptz not null default now(),
  -- Un fichier est décrit en entier, ou pas du tout.
  constraint documents_file_complete
    check (num_nulls(file_pathname, file_name, file_size, file_uploaded_at) in (0, 4))
);

-- Reprises de données faites une seule fois (ex. l'ancien index.json de Vercel Blob).
create table imports (
  name text primary key,
  done_at timestamptz not null default now()
);
