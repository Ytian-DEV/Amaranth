// Vercel Routing Middleware: link previews & crawler SEO for a single-page app.
// Facebook, Messenger, X, Google and other crawlers don't always wait for JavaScript, so we return
// index.html with complete Open Graph, Twitter, article meta, and JSON-LD already in <head>.
// Everyone else gets the normal SPA untouched.
import {
  authorProfileJsonLd,
  breadcrumbJsonLd,
  collectionPageJsonLd,
  CRAWLER_UA,
  injectMeta,
  newsArticleJsonLd,
  organizationJsonLd,
  SITE_DESCRIPTION,
  SITE_NAME,
  storageUrl,
  websiteJsonLd,
  type PageMeta,
} from './api/_lib/seo.js';
import { liveCardsQuery, readEnv, rest, type CardRow } from './api/_lib/supabaseRest.js';

export const config = {
  matcher: ['/article/:slug*', '/author/:slug*', '/tag/:slug*', '/((?!api|assets|admin|dev|images|fonts|documents|.*\\..*).*)'],
};

const passThrough = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

const STATIC_META: Record<string, { title: string; description: string; crumb: string }> = {
  '/latest': { title: 'Latest Stories', description: 'Everything Amaranth has published, newest first.', crumb: 'Latest Stories' },
  '/about': { title: 'About', description: 'About Amaranth, the official student media organization of Visayas State University.', crumb: 'About' },
  '/editorial-board': { title: 'Editorial Board', description: 'Meet the editors, writers, and advisers behind Amaranth at Visayas State University.', crumb: 'Editorial Board' },
  '/editorial-policy': { title: 'Editorial Policy', description: 'Amaranth’s editorial independence, sourcing standards, corrections policy, and newsroom ethics.', crumb: 'Editorial Policy' },
  '/terms': { title: 'Terms of Use', description: 'Terms of use, republication guidelines, and community commenting rules for Amaranth.', crumb: 'Terms of Use' },
  '/privacy': { title: 'Privacy', description: 'What this website records, why, and how long we keep it under the Data Privacy Act of 2012 (RA 10173).', crumb: 'Privacy' },
  '/archives': { title: 'Archives', description: 'Browse every print issue of Amaranth and online stories month by month.', crumb: 'Archives' },
  '/contact': { title: 'Contact Us', description: 'Story tips, corrections, partnerships or questions — contact the Amaranth newsroom.', crumb: 'Contact' },
  '/newsletter': { title: 'Newsletter & News Alerts', description: 'Subscribe to Amaranth Campus News Alerts for major VSU stories and breaking updates.', crumb: 'Newsletter' },
  '/submit': { title: 'Submit a Story', description: 'Pitch or submit an article, essay, poem, or photo story to Amaranth.', crumb: 'Submit a Story' },
  '/submit/event': { title: 'Submit an Event', description: 'Send a campus event report or coverage request to the Amaranth newsroom.', crumb: 'Submit an Event' },
  '/search': { title: 'Search', description: 'Search stories, people, places, and topics across Amaranth.', crumb: 'Search' },
  '/salingkusog': { title: 'Salingkusog Medal Tally', description: 'Live medal tally, standings and scores from the VSU Intramural Games.', crumb: 'Salingkusog' },
  '/salingkusog/schedule': { title: 'Salingkusog Schedule & Results', description: 'Game times, live scores and results from the VSU Intramural Games.', crumb: 'Schedule & Results' },
  '/salingkusog/winners': { title: 'Salingkusog Winners', description: 'Gold, silver and bronze winners for every event of the VSU Intramural Games.', crumb: 'Winners' },
  '/salingkusog/factions': { title: 'Salingkusog Factions', description: 'Faction profiles, medal counts, and match results from Salingkusog.', crumb: 'Factions' },
  '/salingkusog/sports': { title: 'Salingkusog Sports', description: 'Brackets, standings, and contest results across every Salingkusog sport.', crumb: 'Sports' },
  '/salingkusog/venues': { title: 'Salingkusog Venues', description: 'Campus venue guide and game schedule for the VSU Intramural Games.', crumb: 'Venues' },
};

const monthTitle = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

const safeUrls = (links: unknown): string[] => {
  if (!links || typeof links !== 'object') return [];
  return Object.values(links as Record<string, unknown>)
    .filter((v): v is string => typeof v === 'string' && /^https?:\/\//i.test(v.trim()))
    .map((v) => v.trim());
};

async function metaFor(pathname: string, env: NonNullable<ReturnType<typeof readEnv>>): Promise<PageMeta | null> {
  const clean = pathname.length > 1 ? pathname.replace(/\/$/, '') : '/';
  const url = `${env.siteUrl}${clean === '/' ? '' : clean}`;
  const defaultImage = `${env.siteUrl}/og-default.jpg`;

  if (clean === '/') {
    return {
      title: `${SITE_NAME} | The Official Student Publication of Visayas State University`,
      description: SITE_DESCRIPTION,
      url: env.siteUrl,
      image: defaultImage,
      jsonLd: [organizationJsonLd(env.siteUrl), websiteJsonLd(env.siteUrl)],
    };
  }

  const article = /^\/article\/([a-z0-9-]+)$/.exec(clean);
  if (article) {
    const slug = article[1];
    const rows = await rest<CardRow[]>(env, liveCardsQuery(`slug=eq.${slug}`, 1));
    const a = rows[0];
    if (!a) return null;
    const [seoRows, authorRows, tagRows] = await Promise.all([
      rest<{ seo_title: string | null; seo_description: string | null; og_image_asset_id: string | null }[]>(
        env,
        `articles?select=seo_title,seo_description,og_image_asset_id&id=eq.${a.id}&limit=1`,
      ).catch(() => []),
      rest<{ contributors: { name: string; slug: string } | null }[]>(
        env,
        `article_authors?select=position,contributors(name,slug)&article_id=eq.${a.id}&order=position`,
      ).catch(() => []),
      rest<{ tags: { name: string } | null }[]>(
        env,
        `article_tags?select=tags(name)&article_id=eq.${a.id}`,
      ).catch(() => []),
    ]);
    const ogAsset = seoRows[0]?.og_image_asset_id
      ? (await rest<{ bucket: string; path: string; width: number | null; height: number | null }[]>(
          env,
          `media_assets?select=bucket,path,width,height&id=eq.${seoRows[0].og_image_asset_id}&limit=1`,
        ).catch(() => []))[0]
      : undefined;
    const authors = authorRows.map((r) => r.contributors).filter((c): c is { name: string; slug: string } => Boolean(c));
    const tags = tagRows.map((r) => r.tags?.name).filter((t): t is string => Boolean(t));
    const title = seoRows[0]?.seo_title || a.title;
    const description = seoRows[0]?.seo_description || a.dek || a.excerpt || SITE_DESCRIPTION;
    const image =
      (ogAsset && storageUrl(env.supabaseUrl, ogAsset.bucket, ogAsset.path)) ??
      storageUrl(env.supabaseUrl, a.cover_bucket, a.cover_path) ??
      defaultImage;
    const imageWidth = ogAsset ? ogAsset.width : a.cover_width;
    const imageHeight = ogAsset ? ogAsset.height : a.cover_height;
    return {
      title: `${title} · ${SITE_NAME}`,
      description,
      url,
      image,
      imageAlt: a.cover_alt,
      imageWidth,
      imageHeight,
      type: 'article',
      publishedAt: a.published_at,
      modifiedAt: a.updated_at,
      section: a.section_name,
      authors: authors.length > 0 ? authors.map((c) => c.name) : a.byline ? [a.byline] : undefined,
      tags,
      jsonLd: [
        newsArticleJsonLd(env.siteUrl, {
          slug: a.slug,
          title,
          description,
          imageUrl: image,
          imageWidth,
          imageHeight,
          publishedAt: a.published_at,
          modifiedAt: a.updated_at,
          section: a.section_name,
          tags,
          authors: authors.length > 0 ? authors : a.byline ? [{ name: a.byline }] : undefined,
        }),
        breadcrumbJsonLd(env.siteUrl, [
          { name: SITE_NAME, path: '/' },
          { name: a.section_name, path: `/${a.section_slug}` },
          { name: a.title },
        ]),
      ],
    };
  }

  const author = /^\/author\/([a-z0-9-]+)$/.exec(clean);
  if (author) {
    const slug = author[1];
    const rows = await rest<{
      name: string;
      slug: string;
      position: string | null;
      bio: string | null;
      social_links?: Record<string, unknown> | null;
      media_assets: { bucket: string; path: string; width: number | null; height: number | null; alt_text: string } | null;
    }[]>(
      env,
      `contributors?select=*,media_assets(bucket,path,width,height,alt_text)&slug=eq.${slug}&is_public=eq.true&is_active=eq.true&limit=1`,
    ).catch(() => []);
    const c = rows[0];
    if (!c) return null;
    const avatarUrl = c.media_assets ? storageUrl(env.supabaseUrl, c.media_assets.bucket, c.media_assets.path) : null;
    const description = c.bio || `${c.name}${c.position ? `, ${c.position}` : ''} — writer profile and published stories at ${SITE_NAME}.`;
    return {
      title: `${c.name} · ${SITE_NAME}`,
      description,
      url,
      image: avatarUrl ?? defaultImage,
      imageAlt: c.media_assets?.alt_text || c.name,
      imageWidth: c.media_assets?.width,
      imageHeight: c.media_assets?.height,
      type: 'profile',
      jsonLd: [
        authorProfileJsonLd(env.siteUrl, {
          name: c.name,
          slug: c.slug,
          jobTitle: c.position,
          description,
          imageUrl: avatarUrl,
          sameAs: safeUrls(c.social_links),
        }),
        breadcrumbJsonLd(env.siteUrl, [
          { name: SITE_NAME, path: '/' },
          { name: c.name },
        ]),
      ],
    };
  }

  const tag = /^\/tag\/([a-z0-9-]+)$/.exec(clean);
  if (tag) {
    const slug = tag[1];
    const rows = await rest<{ name: string; slug: string; description?: string | null }[]>(
      env,
      `tags?select=*&slug=eq.${slug}&limit=1`,
    ).catch(() => []);
    const t = rows[0];
    if (!t) return null;
    const description = t.description?.trim() || `All ${SITE_NAME} stories filed under #${t.name}.`;
    return {
      title: `#${t.name} · ${SITE_NAME}`,
      description,
      url,
      image: defaultImage,
      jsonLd: [
        collectionPageJsonLd(env.siteUrl, { name: `#${t.name}`, description, path: clean }),
        breadcrumbJsonLd(env.siteUrl, [
          { name: SITE_NAME, path: '/' },
          { name: `#${t.name}` },
        ]),
      ],
    };
  }

  const archive = /^\/archives\/(\d{4}-\d{2})$/.exec(clean);
  if (archive) {
    const label = monthTitle(archive[1]);
    return {
      title: `${label} Archives · ${SITE_NAME}`,
      description: `All ${SITE_NAME} stories published in ${label}.`,
      url,
      image: defaultImage,
      jsonLd: breadcrumbJsonLd(env.siteUrl, [
        { name: SITE_NAME, path: '/' },
        { name: 'Archives', path: '/archives' },
        { name: label },
      ]),
    };
  }

  if (clean === '/salingkusog-2026/countdown') {
    return {
      title: `Salingkusog 2026 Countdown · ${SITE_NAME}`,
      description: 'The countdown to the VSU intramural games is on. May the odds be ever in your faction’s favor.',
      url,
      image: `${env.siteUrl}/images/salingkusog/countdown-og.png`,
      imageAlt: 'Salingkusog 2026: the countdown is on',
    };
  }

  const known = STATIC_META[clean];
  if (known) {
    const isSkChild = clean.startsWith('/salingkusog/');
    return {
      title: `${known.title} · ${SITE_NAME}`,
      description: known.description,
      url,
      image: defaultImage,
      jsonLd: breadcrumbJsonLd(env.siteUrl, [
        { name: SITE_NAME, path: '/' },
        ...(isSkChild ? [{ name: 'Salingkusog', path: '/salingkusog' }] : []),
        { name: known.crumb },
      ]),
    };
  }

  if (/^\/salingkusog\/(factions|sports|match)\//.test(clean)) {
    return {
      title: `Salingkusog Coverage · ${SITE_NAME}`,
      description: 'Live scores, results, standings and match recaps from the VSU Intramural Games.',
      url,
      image: defaultImage,
      jsonLd: breadcrumbJsonLd(env.siteUrl, [
        { name: SITE_NAME, path: '/' },
        { name: 'Salingkusog', path: '/salingkusog' },
        { name: 'Coverage' },
      ]),
    };
  }

  const section = /^\/([a-z0-9-]+)$/.exec(clean);
  if (section) {
    const rows = await rest<{ name: string; description: string | null }[]>(env, `sections?select=name,description&slug=eq.${section[1]}&limit=1`);
    if (!rows[0]) return null;
    const description = rows[0].description || SITE_DESCRIPTION;
    return {
      title: `${rows[0].name} · ${SITE_NAME}`,
      description,
      url,
      image: defaultImage,
      jsonLd: [
        collectionPageJsonLd(env.siteUrl, { name: rows[0].name, description, path: clean }),
        breadcrumbJsonLd(env.siteUrl, [
          { name: SITE_NAME, path: '/' },
          { name: rows[0].name },
        ]),
      ],
    };
  }
  return null;
}

export default async function middleware(request: Request) {
  if (!CRAWLER_UA.test(request.headers.get('user-agent') ?? '')) return passThrough();
  const env = readEnv(request.url);
  if (!env) return passThrough();
  try {
    const { pathname, origin } = new URL(request.url);
    const meta = await metaFor(pathname, env);
    if (!meta) return passThrough();
    const shell = await fetch(`${origin}/index.html`, { headers: { 'user-agent': 'amaranth-middleware' } });
    if (!shell.ok) return passThrough();
    return new Response(injectMeta(await shell.text(), meta), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400' },
    });
  } catch {
    return passThrough();
  }
}
