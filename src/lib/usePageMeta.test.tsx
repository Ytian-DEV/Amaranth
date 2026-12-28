import { render } from '@testing-library/react';
import { usePageMeta } from './usePageMeta';

function TestMeta(props: Parameters<typeof usePageMeta>[0]) {
  usePageMeta(props);
  return null;
}

describe('usePageMeta', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('sets Twitter, article, JSON-LD, and RSS tags and cleans up stale managed tags on change', () => {
    const { rerender, unmount } = render(
      <TestMeta
        title="Story Title"
        description="Story summary"
        path="/article/story-title"
        image="https://example.com/cover.jpg"
        imageAlt="Cover description"
        type="article"
        publishedAt="2026-10-15T00:00:00Z"
        modifiedAt="2026-10-16T00:00:00Z"
        section="News"
        authors={['Jane Doe']}
        tags={['Campus', 'VSU']}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: 'Story Title' }}
        rssHref="/rss.xml?section=news"
        rssTitle="Amaranth — News"
      />,
    );

    expect(document.head.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe('summary_large_image');
    expect(document.head.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe('Story Title · Amaranth');
    expect(document.head.querySelector('meta[property="og:image:alt"]')?.getAttribute('content')).toBe('Cover description');
    expect(document.head.querySelector('meta[property="article:modified_time"]')?.getAttribute('content')).toBe('2026-10-16T00:00:00Z');
    expect(document.head.querySelectorAll('meta[property="article:tag"]')).toHaveLength(2);
    expect(document.head.querySelector('script[data-amaranth-ld]')?.textContent).toContain('"@type":"NewsArticle"');
    expect(document.head.querySelector('link[data-amaranth-rss]')?.getAttribute('href')).toBe('/rss.xml?section=news');

    rerender(<TestMeta title="About" path="/about" />);
    expect(document.head.querySelectorAll('meta[data-amaranth-meta]')).toHaveLength(0);
    expect(document.head.querySelectorAll('script[data-amaranth-ld]')).toHaveLength(0);
    expect(document.head.querySelectorAll('link[data-amaranth-rss]')).toHaveLength(0);

    unmount();
  });
});
