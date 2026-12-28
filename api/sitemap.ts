import { sitemapXml, type FeedItem, type SitemapEntry } from './_lib/seo.js';
import { liveCardsQuery, readEnv, rest, type CardRow } from './_lib/supabaseRest.js';

const STATIC_PATHS = ['/latest', '/salingkusog', '/salingkusog/schedule', '/salingkusog/winners', '/salingkusog/factions', '/salingkusog/sports', '/salingkusog/venues', '/about', '/editorial-policy', '/terms', '/privacy', '/editorial-board', '/archives', '/contact', '/newsletter', '/submit', '/submit/event'];

/** /sitemap.xml (rewritten here by vercel.json) */
export async function GET(request: Request) {
  const env = readEnv(request.url);
  if (!env) return new Response('Supabase is not configured', { status: 500 });
  const [sections, articles, archiveMonths, contributors, tagLinks] = await Promise.all([
    rest<{ slug: string }[]>(env, 'sections?select=slug&nav_placement=neq.hidden&order=nav_order'),
    rest<CardRow[]>(env, liveCardsQuery('', 5000)),
    rest<{ month: string }[]>(env, 'rpc/archive_months', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    }).catch(() => []),
    rest<{ slug: string; updated_at: string }[]>(
      env,
      'contributors?select=slug,updated_at&is_public=eq.true&is_active=eq.true&limit=2000',
    ).catch(() => []),
    rest<{ tags: { slug: string } | null }[]>(env, 'article_tags?select=tags(slug)&limit=5000').catch(() => []),
  ]);
  const items: FeedItem[] = articles.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, publishedAt: a.published_at, updatedAt: a.updated_at }));
  const tagSlugs = [...new Set(tagLinks.map((row) => row.tags?.slug).filter((s): s is string => Boolean(s)))].sort();
  const extraEntries: SitemapEntry[] = [
    ...archiveMonths.map((m) => ({ path: `/archives/${m.month}`, priority: '0.5' })),
    ...contributors.map((c) => ({ path: `/author/${c.slug}`, lastmod: c.updated_at, priority: '0.6' })),
    ...tagSlugs.map((slug) => ({ path: `/tag/${slug}`, priority: '0.5' })),
  ];
  return new Response(sitemapXml(env.siteUrl, STATIC_PATHS, sections.map((s) => s.slug), items, extraEntries), {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
  });
}
