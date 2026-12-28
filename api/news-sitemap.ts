import { newsSitemapXml } from './_lib/seo.js';
import { liveCardsQuery, readEnv, rest, type CardRow } from './_lib/supabaseRest.js';

const HOURS_48_MS = 48 * 60 * 60 * 1000;

/** /news-sitemap.xml (rewritten here by vercel.json) — Google News articles from the last 48 hours. */
export async function GET(request: Request) {
  const env = readEnv(request.url);
  if (!env) return new Response('Supabase is not configured', { status: 500 });

  const since = new Date(Date.now() - HOURS_48_MS).toISOString();
  const rows = await rest<CardRow[]>(env, liveCardsQuery(`published_at=gte.${encodeURIComponent(since)}`, 1000));

  const tagsByArticle = new Map<string, string[]>();
  if (rows.length > 0) {
    const ids = rows.map((r) => r.id).join(',');
    const tagRows = await rest<{ article_id: string; tags: { name: string } | null }[]>(
      env,
      `article_tags?select=article_id,tags(name)&article_id=in.(${ids})`,
    ).catch(() => []);
    for (const row of tagRows) {
      if (!row.tags?.name) continue;
      const list = tagsByArticle.get(row.article_id) ?? [];
      list.push(row.tags.name);
      tagsByArticle.set(row.article_id, list);
    }
  }

  const xml = newsSitemapXml(
    env.siteUrl,
    rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      publishedAt: r.published_at,
      keywords: tagsByArticle.get(r.id),
    })),
  );
  return new Response(xml, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600' },
  });
}
