import { useCallback, useEffect, useState } from 'react'
import { request } from '@/lib/api'
import type { Post } from '@/types'

/** Actualités publiées par le bureau. */
export function usePosts() {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(
    () =>
      request<Post[]>('posts').then(setPosts, () => {
        setFailed(true)
      }),
    [],
  )
  useEffect(() => void load(), [load])

  function retry() {
    setFailed(false)
    void load()
  }

  return { posts, failed, retry }
}
