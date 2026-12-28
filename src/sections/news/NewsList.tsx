import { MediaFrame } from '@/components/MediaFrame'
import { Section } from '@/components/Section'
import { SectionEyebrow } from '@/components/SectionEyebrow'
import { Accent, SectionTitle } from '@/components/SectionTitle'
import { Button } from '@/components/ui/button'
import { usePosts } from '@/hooks/usePosts'
import { BOXE_PHOTOS } from '@/data/photos'
import { useRowReveal } from '@/hooks/useRowReveal'
import { formatDay } from '@/lib/calendar'
import { PhotoAside } from '@/sections/club/PhotoAside'
import { MaskedLine } from '@/sections/courses/MaskedLines'
import type { Post } from '@/types'

const NEWS_FRAME = { id: 'maillot', photo: BOXE_PHOTOS.jersey }

function NewsArticle({ post }: { post: Post }) {
  const titleId = `actualite-${post.id}`

  return (
    <li className="border-t border-border py-10 lg:py-16">
      <article aria-labelledby={titleId} className="grid-site gap-y-6">
        {post.photo && (
          <MediaFrame
            src={post.photo}
            alt=""
            ratio="3/2"
            className="col-span-4 self-start md:col-span-8 lg:col-span-5"
          />
        )}
        <div className="col-span-4 flex min-w-0 flex-col gap-4 md:col-span-8 lg:col-span-7">
          {post.day && (
            <time dateTime={post.day} className="label text-muted-foreground">
              {formatDay(post.day, { day: 'numeric', month: 'long', year: 'numeric' })}
            </time>
          )}
          <h2 id={titleId} className="display text-heading leading-[1.18] break-words">
            {post.title}
          </h2>
          {/* Les retours à la ligne du bureau sont gardés. */}
          <p className="max-w-prose break-words whitespace-pre-line">{post.body}</p>
        </div>
      </article>
    </li>
  )
}

/** Page Actualités : les articles publiés par le bureau, du plus récent au plus ancien. */
export function NewsList() {
  const ref = useRowReveal<HTMLDivElement>()
  const { posts, failed, retry } = usePosts()

  return (
    <Section spacing="none" className="min-h-[70svh] pt-12 pb-20 lg:pt-20 lg:pb-32">
      <div className="mb-10 lg:mb-16">
        <PhotoAside frame={NEWS_FRAME}>
          <div ref={ref} className="flex flex-col gap-6 lg:gap-8">
            <SectionEyebrow data-row-fade>La vie du club</SectionEyebrow>
            <SectionTitle as="h1" size="xl">
              <MaskedLine>
                <Accent>Actualités</Accent>
              </MaskedLine>
            </SectionTitle>
          </div>
        </PhotoAside>
      </div>

      {posts && posts.length > 0 ? (
        <ul>
          {posts.map((post) => (
            <NewsArticle key={post.id} post={post} />
          ))}
        </ul>
      ) : (
        <div role="status" className="flex flex-col items-start gap-6">
          <p>
            {posts
              ? 'Aucune actualité pour le moment.'
              : failed
                ? 'Les actualités ne s’affichent pas pour l’instant.'
                : 'Chargement des actualités…'}
          </p>
          {failed && !posts && (
            <Button variant="secondary" onClick={retry}>
              Réessayer
            </Button>
          )}
        </div>
      )}
    </Section>
  )
}
