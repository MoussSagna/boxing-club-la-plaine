import { useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { ROUTES } from '@/data/navigation'
import { SITE } from '@/data/site'
import { cn } from '@/lib/utils'
import { CONTROL } from '@/sections/connexion/fields'

/** Lien d'accès qui vient d'être créé. Le site n'envoie pas d'e-mail : le bureau le transmet lui-même. */
export function AccessLink({ token, email }: { token: string; email: string }) {
  const [status, setStatus] = useState('')
  const url = `${window.location.origin}${ROUTES.connexion}#acces=${token}`
  const mail = new URLSearchParams({
    subject: `Votre accès à l’espace adhérent, ${SITE.name}`,
    body: `Bonjour,\n\nVoici votre lien pour choisir votre mot de passe. Il est valable 14 jours et ne sert qu’une fois :\n${url}\n\nVous vous connecterez ensuite avec cette adresse e-mail.\n\n${SITE.name}`,
  })

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setStatus('Lien copié.'),
      () => setStatus('Copie impossible : sélectionnez le lien pour le copier.'),
    )

  return (
    <section
      aria-labelledby="lien-acces"
      data-theme="cream"
      className="mb-3.5 flex flex-col gap-3 rounded-card border-2 border-primary p-5"
    >
      <h2 id="lien-acces" className="display text-2xl leading-[1.3]">
        Lien à envoyer
      </h2>
      <p className="text-sm">
        Pour <span className="font-semibold break-all">{email}</span>. Il est valable 14 jours, ne sert qu’une fois
        et ne sera plus affiché.
      </p>
      <input
        readOnly
        aria-label="Lien d’accès"
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className={cn(CONTROL, 'border-black/50 text-sm')}
      />
      <div className="flex flex-wrap items-center gap-3">
        <SpaceButton onClick={() => void copy()}>Copier le lien</SpaceButton>
        <SpaceButton asChild variant="secondary">
          {/* URLSearchParams écrit les espaces « + », que les messageries affichent tels quels. */}
          <a href={`mailto:${encodeURIComponent(email)}?${mail.toString().replaceAll('+', '%20')}`}>
            Préparer l’e-mail
          </a>
        </SpaceButton>
        <p role="status" className="text-sm font-semibold">
          {status}
        </p>
      </div>
    </section>
  )
}
