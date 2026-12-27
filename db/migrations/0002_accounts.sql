-- Comptes des adhérents. Un compte peut suivre plusieurs personnes (ex. un parent et ses enfants).
create table accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  -- Vide tant que la personne n'a pas choisi son mot de passe.
  password_hash text,
  created_at timestamptz not null default now()
);

-- Connexions ouvertes. Le jeton n'est connu que du navigateur : seule son empreinte est gardée.
create table sessions (
  token_hash text primary key,
  account_id uuid not null references accounts (id) on delete cascade,
  expires_at timestamptz not null
);
create index sessions_account_id on sessions (account_id);

-- Lien à usage unique pour choisir son mot de passe. Un nouveau lien remplace le précédent.
create table access_links (
  account_id uuid primary key references accounts (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null
);

-- Essais de connexion récents, par adresse e-mail (empreinte), que le compte existe ou non.
create table login_attempts (
  email_hash text primary key,
  attempts integer not null default 1,
  started_at timestamptz not null default now()
);
