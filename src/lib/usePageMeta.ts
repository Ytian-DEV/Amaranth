import { useEffect } from 'react';
import { serializeJsonLd, type JsonLd } from '../../api/_lib/seo.js';
import { env } from './env';
import { useDocumentTitle } from './useDocumentTitle';

export const DEFAULT_DESCRIPTION =
  'Amaranth — the official student publication of Visayas State University, Baybay City, Leyte. News, sports, features, literary and views written by students, for students.';

type PageMeta = {
  title?: string | null;
  description?: string | null;
  path?: string;
  image?: string | null;
  imageAlt?: string | null;
  type?: 'website' | 'article' | 'profile';
  publishedAt?: string | null;
  modifiedAt?: string | null;
  section?: string | null;
  authors?: string[];
  tags?: string[];
  jsonLd?: JsonLd | JsonLd[];
  rssHref?: string | null;
  rssTitle?: string | null;
};

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

const meta = (key: 'name' | 'property', name: string, content: string) =>
  setTag(
    `meta[${key}="${name}"]`,
    () => {
      const el = document.createElement('meta');
      el.setAttribute(key, name);
      return el;
    },
    'content',
    content,
  );

function addManagedMeta(property: string, content: string) {
  const el = document.createElement('meta');
  el.setAttribute('property', property);
  el.setAttribute('content', content);
  el.setAttribute('data-amaranth-meta', '');
  document.head.appendChild(el);
}

function clearManaged() {
  document.head.querySelectorAll('meta[data-amaranth-meta], script[data-amaranth-ld], link[data-amaranth-rss]').forEach((el) => el.remove());
}

/**
 * Title, description, canonical URL, Open Graph, Twitter, article meta, JSON-LD,
 * and optional section RSS alternate link for the current route.
 * Crawlers that don't run JavaScript get the same tags from middleware.ts.
 */
export function usePageMeta({
  title,
  description,
  path,
  image,
  imageAlt,
  type = 'website',
  publishedAt,
  modifiedAt,
  section,
  authors,
  tags,
  jsonLd,
  rssHref,
  rssTitle,
}: PageMeta) {
  useDocumentTitle(title);
  const authorsKey = authors?.join('\0') ?? '';
  const tagsKey = tags?.join('\0') ?? '';
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const desc = description?.trim() || DEFAULT_DESCRIPTION;
    const url = `${env.siteUrl}${path ?? window.location.pathname}`;
    const fullTitle = title ? `${title} · Amaranth` : 'Amaranth | The Official Student Publication of Visayas State University';
    const imgUrl = image || `${env.siteUrl}/og-default.jpg`;

    meta('name', 'description', desc);
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', url);
    for (const [prop, value] of [
      ['og:title', fullTitle],
      ['og:description', desc],
      ['og:url', url],
      ['og:type', type],
      ['og:locale', 'en_PH'],
      ['og:image', imgUrl],
    ] as const) {
      meta('property', prop, value);
    }
    for (const [name, value] of [
      ['twitter:card', 'summary_large_image'],
      ['twitter:title', fullTitle],
      ['twitter:description', desc],
      ['twitter:image', imgUrl],
    ] as const) {
      meta('name', name, value);
    }

    clearManaged();
    if (imageAlt) addManagedMeta('og:image:alt', imageAlt);
    if (type === 'article') {
      if (publishedAt) addManagedMeta('article:published_time', publishedAt);
      if (modifiedAt) addManagedMeta('article:modified_time', modifiedAt);
      if (section) addManagedMeta('article:section', section);
      if (authorsKey) {
        for (const author of authorsKey.split('\0').filter(Boolean)) addManagedMeta('article:author', author);
      }
      if (tagsKey) {
        for (const tag of tagsKey.split('\0').filter(Boolean)) addManagedMeta('article:tag', tag);
      }
    }
    if (jsonLdKey) {
      const parsed = JSON.parse(jsonLdKey) as JsonLd | JsonLd[];
      const blocks = Array.isArray(parsed) ? parsed : [parsed];
      for (const block of blocks) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-amaranth-ld', '');
        script.textContent = serializeJsonLd(block);
        document.head.appendChild(script);
      }
    }
    if (rssHref) {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.type = 'application/rss+xml';
      link.href = rssHref;
      link.title = rssTitle || 'Amaranth RSS';
      link.setAttribute('data-amaranth-rss', '');
      document.head.appendChild(link);
    }

    return () => {
      clearManaged();
    };
  }, [title, description, path, image, imageAlt, type, publishedAt, modifiedAt, section, authorsKey, tagsKey, jsonLdKey, rssHref, rssTitle]);
}
