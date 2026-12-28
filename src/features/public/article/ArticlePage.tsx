import { useParams } from 'react-router-dom';
import { ErrorState } from '@/components/ui/Feedback';
import { env } from '@/lib/env';
import { publicUrl } from '@/lib/media';
import { usePageMeta } from '@/lib/usePageMeta';
import { breadcrumbJsonLd, newsArticleJsonLd } from '../../../../api/_lib/seo.js';
import { NotFoundPage } from '../NotFoundPage';
import { useSiteSettings } from '../settings';
import { ArticleSkeleton, ArticleView } from './ArticleView';
import { useArticle, useComments, useRelated, useSubmitComment } from './articleData';
import { Comments } from './Comments';
import { useRecordView } from './useRecordView';

export function ArticlePage() {
  const { slug = '' } = useParams();
  const article = useArticle(slug);
  const data = article.data ?? null;
  const related = useRelated(data);
  const settings = useSiteSettings();
  const commentsEnabled = (settings.data?.comments as { enabled?: boolean } | undefined)?.enabled !== false;
  const comments = useComments(data?.id, Boolean(data?.isLive));
  const submit = useSubmitComment(data?.id ?? '');
  useRecordView(data?.id, Boolean(data?.isLive));
  const coverUrl = data?.cover ? publicUrl(data.cover.bucket, data.cover.path) : null;
  const pageTitle = data ? data.seoTitle || data.title : article.data === null ? 'Page not found' : undefined;
  const pageDescription = data ? data.seoDescription || data.dek || data.excerpt : undefined;
  usePageMeta({
    title: pageTitle,
    description: pageDescription,
    path: `/article/${slug}`,
    image: coverUrl,
    imageAlt: data?.cover?.alt ?? data?.title,
    type: 'article',
    publishedAt: data?.publishedAt,
    modifiedAt: data?.updatedAt,
    section: data?.sectionName,
    authors: data ? (data.authors.length > 0 ? data.authors.map((a) => a.name) : data.byline ? [data.byline] : undefined) : undefined,
    tags: data?.tags.map((t) => t.name),
    jsonLd: data
      ? [
          newsArticleJsonLd(env.siteUrl, {
            slug: data.slug,
            title: data.seoTitle || data.title,
            description: data.seoDescription || data.dek || data.excerpt,
            imageUrl: coverUrl,
            imageWidth: data.cover?.width,
            imageHeight: data.cover?.height,
            publishedAt: data.publishedAt,
            modifiedAt: data.updatedAt,
            section: data.sectionName,
            tags: data.tags.map((t) => t.name),
            authors: data.authors.length > 0 ? data.authors.map((a) => ({ name: a.name, slug: a.slug })) : data.byline ? [{ name: data.byline }] : undefined,
          }),
          breadcrumbJsonLd(env.siteUrl, [
            { name: 'Amaranth', path: '/' },
            { name: data.sectionName, path: `/${data.sectionSlug}` },
            { name: data.title },
          ]),
        ]
      : undefined,
  });

  if (article.isPending) return <ArticleSkeleton />;
  if (article.error) {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">Article</h1>
        <ErrorState title="We couldn’t load this article" error={article.error} onRetry={() => void article.refetch()} />
      </div>
    );
  }
  if (!data) return <NotFoundPage />;

  return (
    <ArticleView
      article={data}
      url={`${env.siteUrl}/article/${data.slug}`}
      related={related.data ?? []}
      comments={
        data.isLive ? (
          <Comments
            comments={comments.data ?? []}
            loading={comments.isPending}
            open={data.allowComments && commentsEnabled}
            onSubmit={(input) => submit.mutateAsync(input)}
          />
        ) : null
      }
    />
  );
}
