-- Personnes suivies par un compte : l'adhérent lui-même, ou les enfants d'un parent.
create table members (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references accounts (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  created_at timestamptz not null default now()
);
create index members_account_id on members (account_id);

-- Inscription d'une personne pour une saison. Aucune donnée de santé.
create table registrations (
  member_id uuid not null references members (id) on delete cascade,
  season text not null check (season ~ '^\d{4}-\d{4}$'),
  formula text not null check (formula in ('bea', 'ba', '6-11', '12-16')),
  licence_number text,
  licence_validated boolean not null default false,
  -- Vide tant que le bureau n'a pas indiqué de montant.
  amount_cents integer check (amount_cents >= 0),
  -- Jour où le bureau a constaté le virement. Vide : en attente.
  paid_on date,
  primary key (member_id, season)
);

-- Cours annulés. L'identifiant est celui de la séance dans src/data/schedule.ts.
create table cancellations (
  session_id text not null,
  day date not null,
  reason text not null,
  primary key (session_id, day)
);
