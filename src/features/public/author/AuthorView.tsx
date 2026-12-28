import { ExternalLink } from 'lucide-react';
import { StoryCard, StoryCompact } from '@/components/story/Story';
import type { StoryItem } from '@/components/story/types';
import { EmptyState } from '@/components/ui/Feedback';
import { Img } from '@/components/ui/Img';
import { Pagination } from '@/components/ui/Pagination';
import { Kicker } from '@/components/ui/Tag';
import { cn } from '@/lib/cn';
import { cleanAuthorSocials, type AuthorProfile } from './authorData';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function AuthorView({
  author,
  items,
  total,
  page,
  pageCount,
  loading,
}: {
  author: AuthorProfile;
  items: StoryItem[];
  total: number;
  page: number;
  pageCount: number;
  loading?: boolean;
}) {
  const socials = cleanAuthorSocials(author.socialLinks);

  return (
    <div className="pb-16">
      <header className="border-b border-line bg-surface">
        <div className="container-page flex flex-col gap-6 py-8 sm:flex-row sm:items-start md:py-12">
          {author.avatar ? (
            <Img
              {...author.avatar}
              alt={author.name}
              ratio="1/1"
              sizes="96px"
              rounded={false}
              priority
              className="size-20 shrink-0 rounded-full border-2 border-line md:size-24"
            />
          ) : (
            <span
              className="grid size-20 shrink-0 place-items-center rounded-full border-2 border-line bg-green-soft font-serif text-[26px] font-bold text-green-700 md:size-24 md:text-[32px]"
              aria-hidden
            >
              {initials(author.name)}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {author.position && <Kicker>{author.position}</Kicker>}
            <h1 className="font-serif text-[32px] font-bold leading-tight tracking-[-0.8px] text-ink md:text-display-l">
              {author.name}
            </h1>
            {author.program && <p className="text-meta text-ink-muted">{author.program}</p>}
            {author.bio && <p className="max-w-2xl text-body-m text-ink-muted md:text-body-l">{author.bio}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 items-center rounded-full bg-green-soft px-3 text-meta font-semibold text-green-700">
                {total} {total === 1 ? 'story' : 'stories'}
              </span>
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-meta font-semibold text-ink transition-colors hover:border-lime hover-lime"
                >
                  {s.label}
                  <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className={cn('container-page pt-8 md:pt-12', loading && 'opacity-60 transition-opacity')} aria-busy={loading || undefined}>
        {items.length === 0 ? (
          <EmptyState title="No published stories yet">
            Published articles by {author.name} will appear here.
          </EmptyState>
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {total} {total === 1 ? 'story' : 'stories'}, page {page} of {pageCount}
            </p>
            <ul className="hidden gap-x-12 gap-y-12 md:grid md:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <li key={s.id}>
                  <StoryCard story={s} as="h2" />
                </li>
              ))}
            </ul>
            <ul className="flex flex-col gap-5 md:hidden">
              {items.map((s) => (
                <li key={s.id} className="border-b border-line pb-5 last:border-0">
                  <StoryCompact story={s} as="h2" />
                </li>
              ))}
            </ul>
            <Pagination page={page} pageCount={pageCount} className="mt-14" />
          </>
        )}
      </div>
    </div>
  );
}
