import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { getCategoryLabel, getStatus, type DocumentStatus } from '@/lib/documents'
import { cn } from '@/lib/utils'
import { ReplaceForm } from '@/sections/admin/ReplaceForm'
import type { ClubDocument } from '@/types'

const STATUS: Record<DocumentStatus, { label: string; className: string }> = {
  missing: { label: 'Manquant', className: 'border-primary text-primary' },
  late: { label: 'À mettre à jour', className: 'border-primary bg-primary text-primary-foreground' },
  current: { label: 'À jour', className: 'border-foreground bg-foreground text-background' },
  undated: { label: 'Sans saison', className: 'border-foreground' },
  filed: { label: 'Classé', className: 'border-foreground' },
}

const LINK = 'inline-flex min-h-11 cursor-pointer items-center text-small font-semibold underline underline-offset-4 disabled:opacity-50'

function getNote(document: ClubDocument, status: DocumentStatus) {
  if (status === 'missing') return 'Version à jour à fournir'
  if (document.legacy) return 'Encore sur l’ancien site'
  if (document.season) return `Saison ${document.season}`
  return 'Valable jusqu’au remplacement'
}

type DocumentRowProps = {
  document: ClubDocument
  season: string
  editing: boolean
  pending: boolean
  onEdit: () => void
  onClose: () => void
  onUpload: (form: FormData) => void
  onToggle: () => void
  onDelete: () => void
}

export function DocumentRow({
  document,
  season,
  editing,
  pending,
  onEdit,
  onClose,
  onUpload,
  onToggle,
  onDelete,
}: DocumentRowProps) {
  const formId = useId()
  const status = getStatus(document, season)
  const { label, className } = STATUS[status]
  const action = status === 'missing' ? 'Ajouter le PDF' : 'Remplacer'
  // Deux certificats médicaux portent le même titre : la catégorie les distingue.
  const name = `${document.title}, ${getCategoryLabel(document)}`
  const href = document.file ? `/api/admin/file?id=${encodeURIComponent(document.id)}` : document.href

  return (
    <li className="border-t border-foreground py-5">
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem_22rem] lg:items-center lg:gap-8">
        <div className="min-w-0">
          <h2 className="display text-2xl leading-tight break-words">{document.title}</h2>
          <p className="text-small text-muted-foreground">
            {document.space === 'site' && 'Page Inscription, '}
            {getCategoryLabel(document)}
          </p>
        </div>
        <div>
          <span className={cn('inline-block border px-2.5 py-0.5 text-small font-semibold', className)}>
            {label}
          </span>
          <p className="mt-1 text-small text-muted-foreground">
            {getNote(document, status)}
            {document.hidden && ', masqué du site'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={editing}
            aria-controls={editing ? formId : undefined}
            aria-label={`${action} : ${name}`}
            disabled={pending}
            onClick={editing ? onClose : onEdit}
            className="w-44 px-2"
          >
            {action}
          </Button>
          {href && (
            <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
              Voir
              <span className="sr-only"> : {name} (PDF, nouvelle fenêtre)</span>
            </a>
          )}
          {document.space === 'site' && status !== 'missing' && (
            <button type="button" disabled={pending} onClick={onToggle} className={LINK}>
              {document.hidden ? 'Publier' : 'Masquer'}
              <span className="sr-only"> : {name}</span>
            </button>
          )}
        </div>
      </div>
      {editing && (
        <ReplaceForm
          id={formId}
          document={document}
          season={season}
          pending={pending}
          onSubmit={onUpload}
          onDelete={onDelete}
          onCancel={onClose}
        />
      )}
    </li>
  )
}
