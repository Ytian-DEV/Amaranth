import { useParams, useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/components/ui/Feedback';
import { parsePage } from '@/components/ui/pageWindow';
import { env } from '@/lib/env';
import { usePageMeta } from '@/lib/usePageMeta';
import { breadcrumbJsonLd, collectionPageJsonLd } from '../../../../api/_lib/seo.js';
import { NotFoundPage } from '../NotFoundPage';
import { SectionSkeleton, SectionView } from '../section/SectionView';
import { useTagPage } from './tagData';

/** /tag/:slug — indexable topic/tag landing page. */
export function TagPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const page = parsePage(params.get('page'));
  const query = useTagPage(slug, page);
  const tag = query.data?.tag ?? null;
  const description = tag ? tag.description?.trim() || `All Amaranth stories filed under #${tag.name}.` : undefined;

  usePageMeta({
    title: tag ? `#${tag.name}` : query.data === null ? 'Page not found' : undefined,
    description,
    path: `/tag/${slug}`,
    jsonLd: tag
      ? [
          collectionPageJsonLd(env.siteUrl, { name: `#${tag.name}`, description: description!, path: `/tag/${slug}` }),
          breadcrumbJsonLd(env.siteUrl, [
            { name: 'Amaranth', path: '/' },
            { name: `#${tag.name}` },
          ]),
        ]
      : undefined,
  });

  if (query.isPending && !query.data) return <SectionSkeleton />;
  if (query.error) {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">{slug}</h1>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (!query.data || !tag) return <NotFoundPage />;

  return (
    <SectionView
      title={`#${tag.name}`}
      description={description}
      items={query.data.items}
      page={page}
      pageCount={query.data.pageCount}
      total={query.data.total}
      loading={query.isPlaceholderData}
    />
  );
}
