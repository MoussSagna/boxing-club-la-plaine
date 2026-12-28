const PAYMENTS = `(
  select coalesce(json_agg(json_build_object('amountCents', payments.amount_cents, 'paidOn', payments.paid_on)
    order by payments.paid_on, payments.id), '[]')
  from payments where payments.member_id = registrations.member_id and payments.season = registrations.season
)`

/** Inscriptions d'une personne, de la plus récente à la plus ancienne. Demande `group by members.id`. */
export const REGISTRATIONS = `coalesce(
  json_agg(json_build_object(
    'season', season, 'formula', formula, 'licenceNumber', licence_number,
    'licenceValidated', licence_validated, 'amountCents', amount_cents, 'payments', ${PAYMENTS}
  ) order by season desc) filter (where season is not null),
  '[]'
) as registrations`
