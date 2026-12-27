import { request, sendJson } from '@/lib/api'
import type { Account, MemberSpace } from '@/types'

type AccountResponse<T = Account> = { account: T }

export const getAccount = () => request<AccountResponse<Account | null>>('account')
export const getSpace = () => request<MemberSpace>('space')
export const signIn = (email: string, password: string) =>
  request<AccountResponse>('account', sendJson('POST', { email, password }))
export const signOut = () => request<AccountResponse<null>>('account', { method: 'DELETE' })
export const choosePassword = (token: string, password: string) =>
  request<AccountResponse>('password', sendJson('POST', { token, password }))
