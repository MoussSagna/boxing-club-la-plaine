import { useEffect, useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { useAdminAction } from '@/hooks/useAdminAction'
import { deletePost, getPosts, savePost, setPublished, type PostInput } from '@/lib/admin-api'
import { formatDay } from '@/lib/calendar'
import { ActionMessage } from '@/sections/admin/ActionMessage'
import { PostForm } from '@/sections/admin/posts/PostForm'
import type { Post } from '@/types'

const TABS = [
  { label: 'Publiées', published: true, empty: 'Aucune actualité publiée pour le moment.' },
  { label: 'Brouillons', published: false, empty: 'Aucun brouillon.' },
]

const LINK = 'min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4 disabled:opacity-50'

/** Le blog du club : écrire, publier, retirer. */
export function PostsSection({ onExpired }: { onExpired: (notice: string) => void }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [showPublished, setShowPublished] = useState(true)
  /** Formulaire ouvert : une nouvelle actualité, ou l'identifiant de celle à modifier. */
  const [open, setOpen] = useState<string | null>(null)
  const { pending, message, setMessage, settle, execute } = useAdminAction(onExpired)

  useEffect(() => {
    void settle(getPosts()).then((list) => list && setPosts(list))
  }, [settle])

  async function run(action: () => Promise<Post[]>, success?: string, published = showPublished) {
    const update = await execute(action, success)
    if (!update) return
    setPosts(update)
    setOpen(null)
    setShowPublished(published)
  }

  function edit(id: string) {
    setOpen(id)
    setMessage(null)
  }

  const save = (input: PostInput) =>
    run(
      () => savePost(input),
      `« ${input.title} » : ${input.published ? 'en ligne sur la page Actualités.' : 'gardée en brouillon.'}`,
      input.published,
    )

  const edited = posts?.find(({ id }) => id === open)
  const visible = (posts ?? []).filter(({ published }) => published === showPublished)
  // Formulaire ouvert : la liste attend, pour ne pas perdre le texte en cours.
  const busy = pending || open !== null

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="display text-4xl leading-[1.25]">Actualités</h1>
          <p className="text-muted-foreground">
            Le blog du club, publié sur la{' '}
            <AppLink href={ROUTES.actualites} variant="inline">
              page Actualités
            </AppLink>
            .
          </p>
        </div>
        <SpaceButton disabled={busy || !posts} onClick={() => edit('new')}>
          Nouvelle actualité
        </SpaceButton>
      </div>

      <ActionMessage message={message} />

      {open && (
        <PostForm
          key={open}
          post={edited}
          pending={pending}
          onSubmit={(input) => void save(input)}
          onCancel={() => setOpen(null)}
          onDelete={() => {
            if (edited) void run(() => deletePost(edited.id), `« ${edited.title} » : supprimée.`)
          }}
        />
      )}

      <div data-theme="cream" className="rounded-card px-4.5 pt-2 pb-4.5">
        {posts === null ? (
          pending ? (
            <p className="mt-2.5">Chargement des actualités…</p>
          ) : (
            <SpaceButton variant="secondary" className="mt-2.5" onClick={() => void run(getPosts)}>
              Réessayer
            </SpaceButton>
          )
        ) : (
          <>
            <div role="group" aria-label="Filtrer les actualités" className="flex gap-6 border-b border-black/50">
              {TABS.map(({ label, published }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={published === showPublished}
                  onClick={() => setShowPublished(published)}
                  className="min-h-12 cursor-pointer border-b-3 border-transparent font-semibold aria-pressed:border-primary"
                >
                  {label} ({posts.filter((post) => post.published === published).length})
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <p className="mt-4.5">{TABS.find(({ published }) => published === showPublished)?.empty}</p>
            ) : (
              <ul>
                {visible.map((post) => (
                  <li key={post.id} className="flex items-center gap-4 border-b border-black/15 py-3.5 last:border-0">
                    {post.photo && (
                      <img
                        src={post.photo}
                        alt=""
                        loading="lazy"
                        className="h-16 w-22 shrink-0 rounded-control object-cover sm:h-20 sm:w-30"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg leading-snug font-semibold break-words">{post.title}</h2>
                      <p className="text-sm text-muted-foreground">
                        {post.published && post.day
                          ? `Publiée le ${formatDay(post.day, { day: 'numeric', month: 'long', year: 'numeric' })}`
                          : 'Visible du bureau seulement'}
                      </p>
                      <div className="flex flex-wrap gap-x-5">
                        <button type="button" disabled={busy} onClick={() => edit(post.id)} className={LINK}>
                          Modifier<span className="sr-only"> : {post.title}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () => setPublished(post.id, !post.published),
                              `« ${post.title} » : ${post.published ? 'retirée du site, gardée en brouillon.' : 'en ligne sur la page Actualités.'}`,
                            )
                          }
                          className={LINK}
                        >
                          {post.published ? 'Retirer du site' : 'Publier'}
                          <span className="sr-only"> : {post.title}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  )
}
