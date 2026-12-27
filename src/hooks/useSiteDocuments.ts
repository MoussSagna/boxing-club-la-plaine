import { useEffect, useState } from 'react'
import { BASE_DOCUMENTS, toPublicDocuments } from '@/data/documents'
import type { PublicDocument } from '@/types'

const FALLBACK = toPublicDocuments(BASE_DOCUMENTS)

/**
 * Documents de la page Inscription, tenus à jour depuis /admin.
 * Les fichiers livrés avec le site s'affichent d'abord, et restent si le service ne répond pas.
 */
export function useSiteDocuments(): PublicDocument[] {
  const [documents, setDocuments] = useState(FALLBACK)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/documents', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((list: PublicDocument[] | null) => {
        if (Array.isArray(list)) setDocuments(list)
      })
      .catch(() => {
        // Service indisponible : la liste livrée avec le site reste affichée.
      })
    return () => controller.abort()
  }, [])

  return documents
}
