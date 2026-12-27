-- Cours ajoutés par le bureau, en plus du planning officiel (src/data/schedule.ts).
create table courses (
  id uuid primary key default gen_random_uuid(),
  first_day date not null,
  -- Vrai : chaque semaine à partir de `first_day`. Faux : ce jour-là seulement.
  weekly boolean not null,
  start_time text not null check (start_time ~ '^\d{2}:\d{2}$'),
  end_time text not null check (end_time > start_time),
  audience text not null check (audience in ('bea-ba', 'bea', 'ba', '6-11', '12-16')),
  coach_ids text[] not null default '{}'
);
