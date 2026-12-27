/** Inscriptions d'une personne, de la plus récente à la plus ancienne. Demande `group by members.id`. */
export const REGISTRATIONS = `coalesce(
  json_agg(json_build_object(
    'season', season, 'formula', formula, 'licenceNumber', licence_number,
    'licenceValidated', licence_validated, 'amountCents', amount_cents, 'paidOn', paid_on
  ) order by season desc) filter (where season is not null),
  '[]'
) as registrations`
