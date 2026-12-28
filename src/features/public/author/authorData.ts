import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toStoryItem, type StoryItem } from '@/components/story/types';
import type { ContributorSocialLinks, MediaVariant } from '@/lib/database.types';
import type { ImageSource } from '@/lib/media';
import { getSupabase, pastLastPage, unwrap, unwrapMaybe } from '@/lib/supabase';
import { liveCards } from '../articles';

export const AUTHOR_PAGE_SIZE = 12;

export type AuthorProfile = {
  id: string;
  slug: string;
  name: string;
  position: string | null;
  program: string | null;
  bio: string | null;
  avatar: ImageSource | null;
  socialLinks: ContributorSocialLinks;
};

export type AuthorArticlesResult = {
  items: StoryItem[];
  total: number;
  pageCount: number;
};

/** Validates an external social/website URL; blocks javascript:, data:, etc. */
export function safeExternalHref(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:/i.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function cleanAuthorSocials(links?: ContributorSocialLinks | null): { key: keyof ContributorSocialLinks; label: string; href: string }[] {
  if (!links) return [];
  const defs: [keyof ContributorSocialLinks, string][] = [
    ['website', 'Website'],
    ['x', 'X'],
    ['facebook', 'Facebook'],
    ['instagram', 'Instagram'],
    ['linkedin', 'LinkedIn'],
  ];
  const out: { key: keyof ContributorSocialLinks; label: string; href: string }[] = [];
  for (const [key, label] of defs) {
    const href = safeExternalHref(links[key]);
    if (href) out.push({ key, label, href });
  }
  return out;
}

type AvatarRow = { bucket: string; path: string; width: number | null; height: number | null; alt_text: string; variants: MediaVariant[] } | null;

export async function fetchAuthorProfile(slug: string): Promise<AuthorProfile | null> {
  const row = unwrapMaybe(
    await getSupabase()
      .from('contributors')
      .select('*, media_assets(bucket, path, width, height, alt_text, variants)')
      .eq('slug', slug)
      .eq('is_public', true)
      .eq('is_active', true)
      .maybeSingle(),
  ) as unknown as {
    id: string;
    slug: string;
    name: string;
    position: string | null;
    program: string | null;
    bio: string | null;
    social_links?: ContributorSocialLinks | null;
    media_assets: AvatarRow;
  } | null;

  if (!row) return null;
  const m = row.media_assets;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    position: row.position,
    program: row.program,
    bio: row.bio,
    avatar: m ? { bucket: m.bucket, path: m.path, width: m.width, height: m.height, alt: m.alt_text, variants: m.variants } : null,
    socialLinks: row.social_links ?? {},
  };
}

export async function fetchAuthorArticles(authorId: string, page: number): Promise<AuthorArticlesResult> {
  const ids = unwrap(
    await getSupabase().from('article_authors').select('article_id').eq('contributor_id', authorId),
  ).map((r) => r.article_id);
  if (ids.length === 0) return { items: [], total: 0, pageCount: 1 };

  const from = (page - 1) * AUTHOR_PAGE_SIZE;
  const { data, error, count } = await liveCards({ count: 'exact' })
    .in('id', ids)
    .order('published_at', { ascending: false })
    .range(from, from + AUTHOR_PAGE_SIZE - 1);
  if (error && !pastLastPage(error)) throw error;
  const total = count ?? 0;
  return {
    items: (data ?? []).map(toStoryItem),
    total,
    pageCount: Math.max(1, Math.ceil(total / AUTHOR_PAGE_SIZE)),
  };
}

export function useAuthorProfile(slug: string) {
  return useQuery({ queryKey: ['author', slug], queryFn: () => fetchAuthorProfile(slug), enabled: Boolean(slug) });
}

export function useAuthorArticles(authorId: string | undefined, page: number) {
  return useQuery({
    queryKey: ['author-articles', authorId, page],
    enabled: Boolean(authorId),
    placeholderData: keepPreviousData,
    queryFn: () => fetchAuthorArticles(authorId!, page),
  });
}
