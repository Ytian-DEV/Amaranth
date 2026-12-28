import {
  authorProfileJsonLd,
  breadcrumbJsonLd,
  collectionPageJsonLd,
  CRAWLER_UA,
  escapeHtml,
  injectMeta,
  newsArticleJsonLd,
  newsSitemapXml,
  organizationJsonLd,
  rssXml,
  serializeJsonLd,
  sitemapXml,
  storageUrl,
  websiteJsonLd,
} from './seo.js';

const shell = `<!doctype html><html><head><meta charset="UTF-8" /><meta name="description" content="old" /><title>Old</title><script type="application/ld+json">{"old":true}</script></head><body><div id="root"></div></body></html>`;

describe('injectMeta', () => {
  it('replaces title/description/JSON-LD and adds Open Graph, article, and JSON-LD tags', () => {
    const html = injectMeta(shell, {
      title: 'Forests & "rangers" · Amaranth',
      description: 'What is at stake <for> the mountain',
      url: 'https://amaranth.example/article/forests',
      image: 'https://x.supabase.co/storage/v1/object/public/media/a.webp',
      imageWidth: 1200,
      imageHeight: 630,
      type: 'article',
      publishedAt: '2026-10-15T00:00:00Z',
      modifiedAt: '2026-10-16T00:00:00Z',
      section: 'News',
      authors: ['Jane Doe', 'John Smith'],
      tags: ['Campus', 'Environment'],
      jsonLd: [
        newsArticleJsonLd('https://amaranth.example', {
          slug: 'forests',
          title: 'Forests </script>',
          description: 'Desc',
          imageUrl: 'https://x.supabase.co/storage/v1/object/public/media/a.webp',
          imageWidth: 1200,
          imageHeight: 630,
          publishedAt: '2026-10-15T00:00:00Z',
          modifiedAt: '2026-10-16T00:00:00Z',
          section: 'News',
          tags: ['Campus'],
          authors: [{ name: 'Jane Doe', slug: 'jane-doe' }],
        }),
        breadcrumbJsonLd('https://amaranth.example', [
          { name: 'Amaranth', path: '/' },
          { name: 'News', path: '/news' },
          { name: 'Forests' },
        ]),
      ],
    });
    expect(html).not.toContain('<title>Old</title>');
    expect(html).not.toContain('content="old"');
    expect(html).not.toContain('"old":true');
    expect(html).toContain('<title>Forests &amp; &quot;rangers&quot; · Amaranth</title>');
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain('<meta property="og:image" content="https://x.supabase.co/storage/v1/object/public/media/a.webp" />');
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toContain('<meta property="article:modified_time" content="2026-10-16T00:00:00Z" />');
    expect(html).toContain('<meta property="article:author" content="Jane Doe" />');
    expect(html).toContain('<meta property="article:tag" content="Environment" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('<link rel="canonical" href="https://amaranth.example/article/forests" />');
    expect(html).toContain('&lt;for&gt;');
    expect(html).toContain('"@type":"NewsArticle"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('Forests \\u003c/script>');
    expect(html.indexOf('og:title')).toBeLessThan(html.indexOf('</head>'));
  });
});

describe('JSON-LD builders', () => {
  it('builds organization, website, author profile, and collection schemas safely', () => {
    const org = organizationJsonLd('https://amaranth.example', ['https://facebook.com/amaranthvsu']);
    expect(org['@type']).toBe('NewsMediaOrganization');
    expect(org.sameAs).toEqual(['https://facebook.com/amaranthvsu']);

    const site = websiteJsonLd('https://amaranth.example');
    expect(site['@type']).toBe('WebSite');
    expect((site.potentialAction as { target: string }).target).toContain('/search?q={search_term_string}');

    const profile = authorProfileJsonLd('https://amaranth.example', {
      name: 'Jane Doe',
      slug: 'jane-doe',
      jobTitle: 'Editor',
      sameAs: ['https://example.com'],
    });
    expect(profile['@type']).toBe('ProfilePage');
    expect((profile.mainEntity as { url: string }).url).toBe('https://amaranth.example/author/jane-doe');

    const collection = collectionPageJsonLd('https://amaranth.example', { name: 'VSU', description: 'Stories', path: '/tag/vsu' });
    expect(collection['@type']).toBe('CollectionPage');
    expect(collection.url).toBe('https://amaranth.example/tag/vsu');

    expect(serializeJsonLd({ text: '</script>' })).toBe('{"text":"\\u003c/script>"}');
  });
});

describe('crawler detection', () => {
  it('matches Facebook/Messenger and X but not browsers', () => {
    expect(CRAWLER_UA.test('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)')).toBe(true);
    expect(CRAWLER_UA.test('Twitterbot/1.0')).toBe(true);
    expect(CRAWLER_UA.test('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36')).toBe(false);
  });
});

describe('feeds', () => {
  const items = [
    {
      slug: 'a-b',
      title: 'Vipers & co',
      excerpt: 'Win <big>',
      publishedAt: '2026-10-13T00:00:00Z',
      section: 'Sports',
      byline: 'Sports Desk',
      bodyHtml: '<p>Full text ]]> safe</p>',
      imageUrl: 'https://x.supabase.co/storage/v1/object/public/media/cover.webp',
      imageMime: 'image/webp',
      imageBytes: 12345,
      imageWidth: 1200,
      imageHeight: 675,
    },
  ];

  it('builds a sitemap with absolute URLs and extra entries', () => {
    const xml = sitemapXml('https://amaranth.example', ['/about'], ['news'], items, [
      { path: '/archives/2026-10', priority: '0.5' },
      { path: '/author/jane-doe', lastmod: '2026-10-14T00:00:00Z', priority: '0.6' },
      { path: '/tag/vsu', priority: '0.5' },
    ]);
    expect(xml).toContain('<loc>https://amaranth.example/article/a-b</loc><lastmod>2026-10-13</lastmod>');
    expect(xml).toContain('<loc>https://amaranth.example/news</loc>');
    expect(xml).toContain('<loc>https://amaranth.example/archives/2026-10</loc><priority>0.5</priority>');
    expect(xml).toContain('<loc>https://amaranth.example/author/jane-doe</loc><lastmod>2026-10-14</lastmod><priority>0.6</priority>');
    expect(xml).toContain('<loc>https://amaranth.example/tag/vsu</loc><priority>0.5</priority>');
  });

  it('builds a Google News sitemap', () => {
    const xml = newsSitemapXml('https://amaranth.example', [
      { slug: 'breaking', title: 'Campus Update & News', publishedAt: '2026-12-28T10:00:00Z', keywords: ['VSU', 'News'] },
    ]);
    expect(xml).toContain('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"');
    expect(xml).toContain('<news:name>Amaranth</news:name>');
    expect(xml).toContain('<news:title>Campus Update &amp; News</news:title>');
    expect(xml).toContain('<news:keywords>VSU, News</news:keywords>');
  });

  it('builds complete escaped RSS with enclosures, content:encoded, and custom selfPath', () => {
    const xml = rssXml('https://amaranth.example', items, 'Amaranth — Sports', '/rss.xml?section=sports');
    expect(xml).toContain('<title>Vipers &amp; co</title>');
    expect(xml).toContain('<description>Win &lt;big&gt;</description>');
    expect(xml).toContain('<dc:creator>Sports Desk</dc:creator>');
    expect(xml).toContain('<atom:link href="https://amaranth.example/rss.xml?section=sports" rel="self" type="application/rss+xml" />');
    expect(xml).toContain('<content:encoded><![CDATA[<p>Full text ]]]]><![CDATA[> safe</p>]]></content:encoded>');
    expect(xml).toContain('<enclosure url="https://x.supabase.co/storage/v1/object/public/media/cover.webp" length="12345" type="image/webp" />');
    expect(xml).toContain('<media:content url="https://x.supabase.co/storage/v1/object/public/media/cover.webp" medium="image" type="image/webp" width="1200" height="675" />');
  });

  it('builds public storage URLs and skips site-relative paths', () => {
    expect(storageUrl('https://x.supabase.co/', 'media', 'a b.webp')).toBe('https://x.supabase.co/storage/v1/object/public/media/a%20b.webp');
    expect(storageUrl('https://x.supabase.co', 'media', '/images/a.jpg')).toBeNull();
    expect(escapeHtml(`'`)).toBe('&#39;');
  });
});
