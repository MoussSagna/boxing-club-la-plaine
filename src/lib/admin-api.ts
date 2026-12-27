import { request, sendJson } from '@/lib/api'
import type { ClubDocument } from '@/types'

export const getSession = () => request<{ connected: boolean }>('admin/session')
export const signIn = (password: string) => request('admin/session', sendJson('POST', { password }))
export const signOut = () => request('admin/session', { method: 'DELETE' })

export const getDocuments = () => request<ClubDocument[]>('admin/documents')
export const uploadDocument = (form: FormData) =>
  request<ClubDocument[]>('admin/documents', { method: 'POST', body: form })
export const setHidden = (id: string, hidden: boolean) =>
  request<ClubDocument[]>('admin/documents', sendJson('PATCH', { id, hidden }))
export const deleteDocument = (id: string) =>
  request<ClubDocument[]>(`admin/documents?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
