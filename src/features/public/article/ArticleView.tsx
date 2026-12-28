import { LogoLoader } from '@/components/ui/LogoLoader';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader, StoryCard } from '@/components/story/Story';
import type { StoryItem } from '@/components/story/types';
import { ButtonLink } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { Img } from '@/components/ui/Img';
import { statusInfo } from '@/components/ui/status';
import { CategoryPill, Kicker } from '@/components/ui/Tag';
import { formatDate, formatDateTime, formatReadingTime, joinMeta } from '@/lib/format';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { useI18n } from '@/lib/useI18n';
import { sectionPath } from '../nav';
import type { ArticleDetail } from './articleData';
import { ReaderToolbar, ReadingProgressBar } from './ReaderControls';
import { useReaderPrefs } from './readerPrefs';
import { ShareButtons } from './ShareButtons';

function Byline({ article }: { article: ArticleDetail }) {
  const { t } = useI18n();
  const names = article.authors.length
    ? article.authors.map((a, i) => (i > 0 ? (i === article.authors.length - 1 ? ' and ' : ', ') : '') + a.name).join('')
    : article.byline;

  return (
    <div className="flex items-center gap-3">
      {article.authors.length > 0 && (
        <div className="flex -space-x-2">
          {article.authors.slice(0, 3).map((a) => (
            <Img
              key={a.id}
              {...a.avatar}
              alt=""
              ratio="1/1"
              sizes="40px"
              rounded={false}
              className="size-10 rounded-full border-2 border-paper"
            />
          ))}
        </div>
      )}
      <div className="text-meta text-ink-muted">
        {(article.authors.length > 0 || article.byline) && (
          // the post byline: "via" box + inverted name chip
          <p className="mb-1 inline-flex items-stretch text-[13px] leading-none">
            <span className="border-[1.5px] border-ink px-1.5 py-1 text-ink">via</span>
            <span className="bg-ink px-2 py-1 font-bold text-on-dark">
              {article.authors.length > 0
                ? article.authors.map((a, i) => (
                    <span key={a.id}>
                      {i > 0 && (i === article.authors.length - 1 ? ' and ' : ', ')}
                      <Link to={`/author/${encodeURIComponent(a.slug)}`} className="underline-offset-2 hover:underline">
                        {a.name}
                      </Link>
                    </span>
                  ))
                : names}{' '}
              | Amaranth
            </span>
          </p>
        )}
        <p>
          {article.publishedAt ? (
            <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
          ) : (
            t('notPublished')
          )}
          {' · '}
          {formatReadingTime(article.readingMinutes)}
        </p>
      </div>
    </div>
  );
}

export function ArticleView({
  article,
  url,
  related,
  comments,
}: {
  article: ArticleDetail;
  url: string;
  related: StoryItem[];
  comments?: ReactNode;
}) {
  const { t } = useI18n();
  const html = useMemo(() => sanitizeArticleHtml(article.bodyHtml), [article.bodyHtml]);
  const authorsWithBio = article.authors.filter((a) => a.bio);
  const [prefs, setPrefs] = useReaderPrefs();

  return (
    <article
      data-reader-theme={prefs.theme}
      data-reader-size={prefs.size}
      className="bg-paper pb-16 text-ink transition-colors"
    >
      <ReadingProgressBar />
      <div className="print-only mb-4 border-b border-ink pb-2">
        <p className="font-wordmark text-[18pt] tracking-[0.08em] text-ink">AMARANTH</p>
        <p className="text-[9pt] text-ink-muted">The Official Student Media Organization of Visayas State University</p>
      </div>
      {!article.isLive && (
        <div className="container-page pt-6">
          <Alert tone="info">
            <strong>Preview.</strong> This article is <strong>{statusInfo[article.status].label.toLowerCase()}</strong>
            {article.status === 'scheduled' && article.publishedAt ? ` for ${formatDateTime(article.publishedAt)}` : ''} and
            only staff can see it.
          </Alert>
        </div>
      )}

      <header className="container-page flex max-w-[800px] flex-col gap-4 pt-8 md:pt-14">
        <nav aria-label="Breadcrumb" className="text-kicker uppercase">
          <Link to={sectionPath(article.sectionSlug)} className="text-green-500-text hover:underline">
            {article.sectionName}
          </Link>
          {article.label.includes(' · ') && <span className="text-green-500-text"> · {article.label.split(' · ').pop()}</span>}
        </nav>
        <CategoryPill label={article.label} className="self-start" />
        <h1 className="font-serif text-[32px] font-extrabold leading-[1.08] tracking-[-0.5px] text-ink md:text-[48px] md:tracking-[-1px] lg:text-display-xl">
          {article.title}
        </h1>
        {article.dek && <p className="text-[18px] leading-[1.5] text-ink-muted md:text-[20px]">{article.dek}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
          <Byline article={article} />
          <div className="flex flex-wrap items-center gap-3">
            <ReaderToolbar prefs={prefs} onChange={setPrefs} />
            <ShareButtons url={url} title={article.title} showPrint />
          </div>
        </div>
      </header>

      {article.cover && (
        <figure className="container-page mt-8 max-w-[1100px]">
          <Img {...article.cover} priority sizes="(min-width: 1100px) 1068px, 100vw" className="rounded-[24px]" />
          {(article.coverCaption || article.cover.alt) && (
            <figcaption className="mt-2 text-meta font-normal text-ink-muted">{article.coverCaption || article.cover.alt}</figcaption>
          )}
        </figure>
      )}

      <div className="container-page mt-8 max-w-[800px] md:mt-12">
        {article.correctionNote && (
          <aside
            role="note"
            aria-label="Correction or editor’s note"
            className="mb-8 rounded-[12px] border border-status-review/30 border-l-4 border-l-status-review bg-status-review-soft p-5 text-ink"
          >
            <p className="text-kicker uppercase text-status-review">
              Correction / Editor’s Note
              {article.correctionUpdatedAt && (
                <span className="font-semibold"> · <time dateTime={article.correctionUpdatedAt}>{formatDate(article.correctionUpdatedAt)}</time></span>
              )}
            </p>
            <p className="mt-2 whitespace-pre-line text-body-m text-ink">{article.correctionNote}</p>
            <p className="mt-2 text-meta font-normal text-ink-muted">
              Read our{' '}
              <Link to="/editorial-policy#corrections" className="font-semibold text-status-review underline underline-offset-2">
                corrections policy
              </Link>
              .
            </p>
          </aside>
        )}
        <div className="prose-article" data-track-body dangerouslySetInnerHTML={{ __html: html }} />

        {article.tags.length > 0 && (
          <ul aria-label="Tags" className="mt-10 flex flex-wrap gap-2">
            {article.tags.map((t) => (
              <li key={t.slug}>
                <Link
                  to={`/tag/${encodeURIComponent(t.slug)}`}
                  className="inline-flex h-8 items-center rounded-full bg-green-soft px-3 text-[13px] font-semibold text-green-700 hover:bg-green-700 hover:text-lime"
                >
                  #{t.name}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-meta text-ink-muted">
            {joinMeta(
              article.publishedAt && `${t('published')} ${formatDate(article.publishedAt)}`,
              article.publishedAt &&
                new Date(article.updatedAt).getTime() - new Date(article.publishedAt).getTime() > 86_400_000 &&
                `${t('updated')} ${formatDate(article.updatedAt)}`,
            )}
          </p>
          <ShareButtons url={url} title={article.title} />
        </div>

        {authorsWithBio.length > 0 && (
          <aside aria-label="About the authors" className="mt-10 flex flex-col gap-4">
            {authorsWithBio.map((a) => (
              <div key={a.id} className="flex gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6">
                <Img {...a.avatar} alt="" ratio="1/1" sizes="56px" rounded={false} className="size-14 shrink-0 rounded-full" />
                <div className="flex flex-col gap-1">
                  <p className="font-serif text-headline-s text-ink">
                    <Link to={`/author/${encodeURIComponent(a.slug)}`} className="hover-lime">
                      {a.name}
                    </Link>
                  </p>
                  {a.position && <Kicker>{a.position}</Kicker>}
                  <p className="text-body-m text-ink-muted">{a.bio}</p>
                </div>
              </div>
            ))}
          </aside>
        )}

        <aside aria-labelledby="news-tip" className="no-print mt-10 flex flex-col gap-3 rounded-[22px] border-[1.5px] border-lime/50 bg-green-900 p-6 text-on-dark md:flex-row md:items-center md:justify-between md:gap-8">
          <div className="flex flex-col gap-1.5">
            <p className="text-kicker uppercase text-lime">Write to the newsroom</p>
            <h2 id="news-tip" className="font-serif text-[22px] font-extrabold uppercase leading-tight">
              {t('gotNewsTip')}
            </h2>
            <p className="text-body-m text-on-dark-muted">{t('newsTipBody')}</p>
          </div>
          <ButtonLink to="/contact" variant="accent" className="self-start md:self-auto">
            {t('sendTip')}
          </ButtonLink>
        </aside>

        {comments && <div className="no-print mt-14">{comments}</div>}
        <p className="print-only mt-8 border-t border-line pt-3 text-[9pt] text-ink-muted">
          Printed from {url}
        </p>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="no-print container-page mt-16 border-t border-line pt-12">
          <SectionHeader id="related" title={`${t('moreFrom')} ${article.sectionName}`} href={sectionPath(article.sectionSlug)} />
          <ul className="mt-7 grid gap-12 md:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <li key={s.id}>
                <StoryCard story={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function ArticleSkeleton() {
  return (
    <div aria-busy>
      <h1 className="sr-only">Loading the article</h1>
      <LogoLoader label="Loading the article" />
    </div>
  );
}
