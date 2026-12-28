import { useParams, useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/components/ui/Feedback';
import { parsePage } from '@/components/ui/pageWindow';
import { env } from '@/lib/env';
import { publicUrl } from '@/lib/media';
import { usePageMeta } from '@/lib/usePageMeta';
import { authorProfileJsonLd, breadcrumbJsonLd } from '../../../../api/_lib/seo.js';
import { NotFoundPage } from '../NotFoundPage';
import { SectionSkeleton } from '../section/SectionView';
import { AuthorView } from './AuthorView';
import { cleanAuthorSocials, useAuthorArticles, useAuthorProfile } from './authorData';

/** /author/:slug — writer profile and paginated published stories. */
export function AuthorPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const page = parsePage(params.get('page'));
  const profile = useAuthorProfile(slug);
  const author = profile.data ?? null;
  const articles = useAuthorArticles(author?.id, page);

  const avatarUrl = author?.avatar ? (publicUrl(author.avatar.bucket, author.avatar.path) ?? null) : null;
  const description = author
    ? author.bio || `${author.name}${author.position ? `, ${author.position}` : ''} — writer profile and published stories at Amaranth.`
    : undefined;

  usePageMeta({
    title: author ? author.name : profile.data === null ? 'Page not found' : undefined,
    description,
    path: `/author/${slug}`,
    image: avatarUrl,
    imageAlt: author?.name,
    type: 'profile',
    jsonLd: author
      ? [
          authorProfileJsonLd(env.siteUrl, {
            name: author.name,
            slug: author.slug,
            jobTitle: author.position,
            description: description ?? null,
            imageUrl: avatarUrl,
            sameAs: cleanAuthorSocials(author.socialLinks).map((s) => s.href),
          }),
          breadcrumbJsonLd(env.siteUrl, [
            { name: 'Amaranth', path: '/' },
            { name: author.name },
          ]),
        ]
      : undefined,
  });

  if (profile.isPending || (author && articles.isPending && !articles.data)) return <SectionSkeleton />;
  if (profile.error || articles.error) {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">{slug}</h1>
        <ErrorState
          error={profile.error ?? articles.error}
          onRetry={() => {
            void profile.refetch();
            void articles.refetch();
          }}
        />
      </div>
    );
  }
  if (!author) return <NotFoundPage />;

  return (
    <AuthorView
      author={author}
      items={articles.data?.items ?? []}
      total={articles.data?.total ?? 0}
      page={page}
      pageCount={articles.data?.pageCount ?? 1}
      loading={articles.isPlaceholderData}
    />
  );
}
