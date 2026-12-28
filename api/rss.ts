import { rssXml, storageUrl } from './_lib/seo.js';
import { liveCardsQuery, readEnv, rest, type CardRow } from './_lib/supabaseRest.js';

type ArticleFeedExtra = {
  id: string;
  body_html: string | null;
  cover: { mime_type: string; size_bytes: number } | null;
};

/** /rss.xml and /rss.xml?section=news (rewritten here by vercel.json) */
export async function GET(request: Request) {
  const env = readEnv(request.url);
  if (!env) return new Response('Supabase is not configured', { status: 500 });
  const rawSection = new URL(request.url).searchParams.get('section');
  const section = rawSection && /^[a-z0-9-]+$/.test(rawSection) ? rawSection : null;
  const filter = section ? `section_slug=eq.${section}` : '';
  const rows = await rest<CardRow[]>(env, liveCardsQuery(filter, 30));

  const extras = new Map<string, ArticleFeedExtra>();
  if (rows.length > 0) {
    const ids = rows.map((r) => r.id).join(',');
    const extraRows = await rest<ArticleFeedExtra[]>(
      env,
      `articles?select=id,body_html,cover:media_assets!articles_cover_asset_id_fkey(mime_type,size_bytes)&id=in.(${ids})`,
    ).catch(() => []);
    for (const row of extraRows) extras.set(row.id, row);
  }

  const selfPath = section ? `/rss.xml?section=${encodeURIComponent(section)}` : '/rss.xml';
  const xml = rssXml(
    env.siteUrl,
    rows.map((r) => {
      const extra = extras.get(r.id);
      return {
        slug: r.slug,
        title: r.title,
        excerpt: r.dek || r.excerpt,
        publishedAt: r.published_at,
        section: r.section_name,
        byline: r.byline,
        bodyHtml: extra?.body_html ?? null,
        imageUrl: storageUrl(env.supabaseUrl, r.cover_bucket, r.cover_path),
        imageMime: extra?.cover?.mime_type ?? null,
        imageBytes: extra?.cover?.size_bytes ?? null,
        imageWidth: r.cover_width,
        imageHeight: r.cover_height,
      };
    }),
    section && rows[0] ? `Amaranth — ${rows[0].section_name}` : undefined,
    selfPath,
  );
  return new Response(xml, {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, s-maxage=900, stale-while-revalidate=86400' },
  });
}
