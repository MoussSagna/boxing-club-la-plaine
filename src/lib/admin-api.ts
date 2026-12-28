import { request, sendJson } from '@/lib/api'
import { toJpeg } from '@/lib/photo'
import type {
  AddedCourse,
  Cancellation,
  ClubDocument,
  Formula,
  MembersUpdate,
  PlanningChanges,
  Post,
  Registration,
} from '@/types'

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

export type MemberInput = {
  firstName: string
  lastName: string
  email: string
  /** Vide : pas inscrit pour cette saison. */
  formula: Formula | ''
  season: string
}

export const getMembers = () => request<MembersUpdate>('admin/members')
export const addMember = (input: MemberInput) =>
  request<MembersUpdate>('admin/members', sendJson('POST', input))
export const updateMember = (id: string, input: MemberInput) =>
  request<MembersUpdate>('admin/members', sendJson('PATCH', { id, ...input }))
export type RegistrationInput = Omit<Registration, 'formula' | 'licenceNumber'> & { licenceNumber: string }

export const updateRegistration = (memberId: string, input: RegistrationInput) =>
  request<MembersUpdate>('admin/members', sendJson('PUT', { id: memberId, ...input }))
export const createLink = (memberId: string) =>
  request<MembersUpdate>('admin/members', sendJson('POST', { linkFor: memberId }))
export const deleteMember = (id: string) =>
  request<MembersUpdate>(`admin/members?id=${encodeURIComponent(id)}`, { method: 'DELETE' })

/** Semaine affichée : chaque action renvoie les changements de cette période. */
export type Period = { from: string; to: string }

const planning = (period: Period, params: Record<string, string> = {}) =>
  `admin/planning?${new URLSearchParams({ ...period, ...params })}`

export const getPlanning = (period: Period) => request<PlanningChanges>(planning(period))
export const cancelSession = (period: Period, cancellation: Cancellation) =>
  request<PlanningChanges>(planning(period), sendJson('PUT', cancellation))
export const restoreSession = (period: Period, session: string, day: string) =>
  request<PlanningChanges>(planning(period, { session, day }), { method: 'DELETE' })
export const addCourse = (period: Period, course: Omit<AddedCourse, 'id'>) =>
  request<PlanningChanges>(planning(period), sendJson('POST', course))
export const deleteCourse = (period: Period, course: string) =>
  request<PlanningChanges>(planning(period, { course }), { method: 'DELETE' })

export type PostInput = Pick<Post, 'title' | 'body' | 'published'> & {
  /** Absent : nouvelle actualité. */
  id: string | undefined
  /** Nouvelle photo, telle que choisie. */
  photo: File | null
  removePhoto: boolean
}

export const getPosts = () => request<Post[]>('admin/posts')
export async function savePost({ id, title, body, published, photo, removePhoto }: PostInput) {
  const form = new FormData()
  if (id) form.set('id', id)
  form.set('title', title)
  form.set('body', body)
  form.set('published', String(published))
  if (photo) form.set('photo', await toJpeg(photo), 'photo.jpg')
  else if (removePhoto) form.set('removePhoto', 'true')
  return request<Post[]>('admin/posts', { method: 'POST', body: form })
}
export const setPublished = (id: string, published: boolean) =>
  request<Post[]>('admin/posts', sendJson('PATCH', { id, published }))
export const deletePost = (id: string) =>
  request<Post[]>(`admin/posts?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
