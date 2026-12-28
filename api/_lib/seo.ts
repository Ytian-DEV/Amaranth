// Pure helpers shared by the Vercel middleware, functions, and client SEO hook (no runtime deps; unit-tested).

export type JsonLd = Record<string, unknown>;

export type PageMeta = {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  imageAlt?: string | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
  type?: 'website' | 'article' | 'profile';
  publishedAt?: string | null;
  modifiedAt?: string | null;
  section?: string | null;
  authors?: string[];
  tags?: string[];
  jsonLd?: JsonLd | JsonLd[];
};

export type FeedItem = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  updatedAt?: string | null;
  section?: string | null;
  byline?: string | null;
  bodyHtml?: string | null;
  imageUrl?: string | null;
  imageMime?: string | null;
  imageBytes?: number | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
};

export type NewsSitemapItem = {
  slug: string;
  title: string;
  publishedAt: string;
  keywords?: string[];
};

export type SitemapEntry = {
  path: string;
  lastmod?: string | null;
  priority?: string;
};

export const SITE_NAME = 'Amaranth';
export const SITE_DESCRIPTION =
  'Amaranth — the official student publication of Visayas State University, Baybay City, Leyte. News, sports, features, literary and views written by students, for students.';

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Safely serializes JSON-LD so `</script>` sequences can never break out of the script tag. */
export const serializeJsonLd = (data: JsonLd) => JSON.stringify(data).replace(/</g, '\\u003c');

const trimSite = (siteUrl: string) => siteUrl.replace(/\/$/, '');

const absUrl = (siteUrl: string, path = '') => {
  if (/^https?:\/\//.test(path)) return path;
  const base = trimSite(siteUrl);
  if (!path || path === '/') return base;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};

export function organizationJsonLd(siteUrl: string, sameAs: string[] = []): JsonLd {
  const base = trimSite(siteUrl);
  const org: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: SITE_NAME,
    url: base,
    logo: {
      '@type': 'ImageObject',
      url: `${base}/amaranth-logo.svg`,
    },
    description: SITE_DESCRIPTION,
  };
  if (sameAs.length > 0) org.sameAs = sameAs;
  return org;
}

export function websiteJsonLd(siteUrl: string): JsonLd {
  const base = trimSite(siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: base,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${base}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbJsonLd(siteUrl: string, items: { name: string; path?: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => {
      const entry: JsonLd = {
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
      };
      if (item.path) entry.item = absUrl(siteUrl, item.path);
      return entry;
    }),
  };
}

export function newsArticleJsonLd(
  siteUrl: string,
  opts: {
    slug: string;
    title: string;
    description: string;
    imageUrl?: string | null;
    imageWidth?: number | null;
    imageHeight?: number | null;
    publishedAt?: string | null;
    modifiedAt?: string | null;
    section?: string | null;
    tags?: string[];
    authors?: { name: string; slug?: string }[];
  },
): JsonLd {
  const base = trimSite(siteUrl);
  const pageUrl = absUrl(base, `/article/${opts.slug}`);
  const imgUrl = opts.imageUrl || `${base}/og-default.jpg`;
  const image: JsonLd = { '@type': 'ImageObject', url: imgUrl };
  if (opts.imageWidth) image.width = opts.imageWidth;
  if (opts.imageHeight) image.height = opts.imageHeight;

  const doc: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
    headline: opts.title,
    description: opts.description,
    image: [image],
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: SITE_NAME,
      url: base,
      logo: { '@type': 'ImageObject', url: `${base}/amaranth-logo.svg` },
    },
  };
  if (opts.publishedAt) doc.datePublished = opts.publishedAt;
  if (opts.modifiedAt ?? opts.publishedAt) doc.dateModified = opts.modifiedAt ?? opts.publishedAt;
  if (opts.section) doc.articleSection = opts.section;
  if (opts.tags?.length) doc.keywords = opts.tags.join(', ');
  if (opts.authors?.length) {
    doc.author = opts.authors.map((a) => {
      const person: JsonLd = { '@type': 'Person', name: a.name };
      if (a.slug) person.url = absUrl(base, `/author/${a.slug}`);
      return person;
    });
  }
  return doc;
}

export function authorProfileJsonLd(
  siteUrl: string,
  author: {
    name: string;
    slug: string;
    jobTitle?: string | null;
    description?: string | null;
    imageUrl?: string | null;
    sameAs?: string[];
  },
): JsonLd {
  const profileUrl = absUrl(siteUrl, `/author/${author.slug}`);
  const person: JsonLd = {
    '@type': 'Person',
    name: author.name,
    url: profileUrl,
  };
  if (author.jobTitle) person.jobTitle = author.jobTitle;
  if (author.description) person.description = author.description;
  if (author.imageUrl) person.image = author.imageUrl;
  if (author.sameAs?.length) person.sameAs = author.sameAs;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: person,
  };
}

export function collectionPageJsonLd(
  siteUrl: string,
  opts: { name: string; description: string; path: string },
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: absUrl(siteUrl, opts.path),
  };
}

/** Crawlers that read Open Graph tags but don't run JavaScript. */
export const CRAWLER_UA =
  /facebookexternalhit|facebot|twitterbot|slackbot|linkedinbot|whatsapp|telegrambot|discordbot|pinterest|skypeuripreview|viber|embedly|redditbot|applebot|googlebot|bingbot|duckduckbot|yandex|baiduspider/i;

export function metaTags(m: PageMeta) {
  const tags = [
    `<title>${escapeHtml(m.title)}</title>`,
    `<meta name="description" content="${escapeHtml(m.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(m.url)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${m.type ?? 'website'}" />`,
    `<meta property="og:title" content="${escapeHtml(m.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(m.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(m.url)}" />`,
    `<meta property="og:locale" content="en_PH" />`,
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeHtml(m.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(m.description)}" />`,
  ];
  if (m.image) {
    tags.push(
      `<meta property="og:image" content="${escapeHtml(m.image)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(m.image)}" />`,
    );
    if (m.imageAlt) tags.push(`<meta property="og:image:alt" content="${escapeHtml(m.imageAlt)}" />`);
    if (m.imageWidth) tags.push(`<meta property="og:image:width" content="${m.imageWidth}" />`);
    if (m.imageHeight) tags.push(`<meta property="og:image:height" content="${m.imageHeight}" />`);
  }
  if (m.type === 'article') {
    if (m.publishedAt) tags.push(`<meta property="article:published_time" content="${escapeHtml(m.publishedAt)}" />`);
    if (m.modifiedAt) tags.push(`<meta property="article:modified_time" content="${escapeHtml(m.modifiedAt)}" />`);
    if (m.section) tags.push(`<meta property="article:section" content="${escapeHtml(m.section)}" />`);
    for (const author of m.authors ?? []) {
      tags.push(`<meta property="article:author" content="${escapeHtml(author)}" />`);
    }
    for (const tag of m.tags ?? []) {
      tags.push(`<meta property="article:tag" content="${escapeHtml(tag)}" />`);
    }
  }
  const ldBlocks = m.jsonLd ? (Array.isArray(m.jsonLd) ? m.jsonLd : [m.jsonLd]) : [];
  for (const block of ldBlocks) {
    tags.push(`<script type="application/ld+json">${serializeJsonLd(block)}</script>`);
  }
  return tags.join('\n    ');
}

/** Replaces the <title>, description, canonical, OG/Twitter, article meta, and JSON-LD in index.html. */
export function injectMeta(html: string, m: PageMeta) {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace(/<link\s+rel="canonical"[^>]*>/i, '')
    .replace(/<meta\s+(property|name)="(og|twitter|article):[^"]*"[^>]*>/gi, '')
    .replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');
  return cleaned.replace(/<\/head>/i, `    ${metaTags(m)}\n  </head>`);
}

export function storageUrl(supabaseUrl: string, bucket: string | null, path: string | null) {
  if (!bucket || !path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const base = supabaseUrl.replace(/\/$/, '');
  return path.startsWith('/') ? null : `${base}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

export function sitemapXml(
  site: string,
  staticPaths: string[],
  sections: string[],
  articles: FeedItem[],
  extraEntries: SitemapEntry[] = [],
) {
  const url = (loc: string, lastmod?: string | null, priority?: string) =>
    `  <url><loc>${escapeXml(site + loc)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}${priority ? `<priority>${priority}</priority>` : ''}</url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url('/', null, '1.0'),
    ...staticPaths.map((p) => url(p, null, '0.5')),
    ...sections.map((s) => url(`/${s}`, null, '0.8')),
    ...articles.map((a) => url(`/article/${a.slug}`, a.updatedAt ?? a.publishedAt, '0.7')),
    ...extraEntries.map((e) => url(e.path, e.lastmod, e.priority)),
    '</urlset>',
  ].join('\n');
}

export function newsSitemapXml(site: string, items: NewsSitemapItem[], publicationName = SITE_NAME, language = 'en') {
  const entry = (a: NewsSitemapItem) =>
    [
      '  <url>',
      `    <loc>${escapeXml(`${site}/article/${a.slug}`)}</loc>`,
      '    <news:news>',
      '      <news:publication>',
      `        <news:name>${escapeXml(publicationName)}</news:name>`,
      `        <news:language>${escapeXml(language)}</news:language>`,
      '      </news:publication>',
      `      <news:publication_date>${escapeXml(new Date(a.publishedAt).toISOString())}</news:publication_date>`,
      `      <news:title>${escapeXml(a.title)}</news:title>`,
      a.keywords?.length ? `      <news:keywords>${escapeXml(a.keywords.join(', '))}</news:keywords>` : '',
      '    </news:news>',
      '  </url>',
    ]
      .filter(Boolean)
      .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
    ...items.map(entry),
    '</urlset>',
  ].join('\n');
}

const safeCdata = (s: string) => s.replace(/]]>/g, ']]]]><![CDATA[>');

export function rssXml(
  site: string,
  items: FeedItem[],
  title = `${SITE_NAME} — Visayas State University`,
  selfPath = '/rss.xml',
) {
  const item = (a: FeedItem) => {
    const mediaAttrs = [
      a.imageUrl ? `url="${escapeXml(a.imageUrl)}"` : '',
      'medium="image"',
      a.imageMime ? `type="${escapeXml(a.imageMime)}"` : '',
      a.imageWidth ? `width="${a.imageWidth}"` : '',
      a.imageHeight ? `height="${a.imageHeight}"` : '',
    ]
      .filter(Boolean)
      .join(' ');
    return [
      '    <item>',
      `      <title>${escapeXml(a.title)}</title>`,
      `      <link>${escapeXml(`${site}/article/${a.slug}`)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(`${site}/article/${a.slug}`)}</guid>`,
      `      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>`,
      a.section ? `      <category>${escapeXml(a.section)}</category>` : '',
      a.byline ? `      <dc:creator>${escapeXml(a.byline)}</dc:creator>` : '',
      `      <description>${escapeXml(a.excerpt)}</description>`,
      a.bodyHtml ? `      <content:encoded><![CDATA[${safeCdata(a.bodyHtml)}]]></content:encoded>` : '',
      a.imageUrl && a.imageMime
        ? `      <enclosure url="${escapeXml(a.imageUrl)}" length="${a.imageBytes ?? 0}" type="${escapeXml(a.imageMime)}" />`
        : '',
      a.imageUrl ? `      <media:content ${mediaAttrs} />` : '',
      '    </item>',
    ]
      .filter(Boolean)
      .join('\n');
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">',
    '  <channel>',
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(site)}</link>`,
    `    <description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    '    <language>en-ph</language>',
    `    <atom:link href="${escapeXml(`${site}${selfPath}`)}" rel="self" type="application/rss+xml" />`,
    items[0] ? `    <lastBuildDate>${new Date(items[0].publishedAt).toUTCString()}</lastBuildDate>` : '',
    ...items.map(item),
    '  </channel>',
    '</rss>',
  ]
    .filter(Boolean)
    .join('\n');
}
