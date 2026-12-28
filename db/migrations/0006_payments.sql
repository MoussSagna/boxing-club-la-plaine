-- Versements d'une inscription : la cotisation peut être réglée en plusieurs fois.
create table payments (
  id bigint generated always as identity primary key,
  member_id uuid not null,
  season text not null,
  amount_cents integer not null check (amount_cents > 0),
  -- Jour où le bureau a constaté le versement.
  paid_on date not null,
  foreign key (member_id, season) references registrations (member_id, season) on delete cascade
);
create index payments_registration on payments (member_id, season);

-- Un règlement déjà coché devient un versement de tout le montant.
insert into payments (member_id, season, amount_cents, paid_on)
select member_id, season, amount_cents, paid_on from registrations where paid_on is not null and amount_cents > 0;

-- registrations.paid_on ne sert plus, mais reste le temps que la version précédente du site s'arrête.
