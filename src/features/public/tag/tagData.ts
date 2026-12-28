import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { toStoryItem, type StoryItem } from '@/components/story/types';
import { getSupabase, pastLastPage, unwrap, unwrapMaybe } from '@/lib/supabase';
import { liveCards } from '../articles';

export const TAG_PAGE_SIZE = 12;

export type TagDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
};

export type TagPageResult = {
  tag: TagDetail;
  items: StoryItem[];
  total: number;
  pageCount: number;
};

export async function fetchTagPage(slug: string, page: number): Promise<TagPageResult | null> {
  const supabase = getSupabase();
  const tag = unwrapMaybe(await supabase.from('tags').select('*').eq('slug', slug).maybeSingle()) as unknown as {
    id: string;
    slug: string;
    name: string;
    description?: string | null;
  } | null;
  if (!tag) return null;

  const ids = unwrap(await supabase.from('article_tags').select('article_id').eq('tag_id', tag.id)).map((r) => r.article_id);
  if (ids.length === 0) {
    return { tag: { id: tag.id, slug: tag.slug, name: tag.name, description: tag.description ?? null }, items: [], total: 0, pageCount: 1 };
  }

  const from = (page - 1) * TAG_PAGE_SIZE;
  const { data, error, count } = await liveCards({ count: 'exact' })
    .in('id', ids)
    .order('published_at', { ascending: false })
    .range(from, from + TAG_PAGE_SIZE - 1);
  if (error && !pastLastPage(error)) throw error;
  const total = count ?? 0;
  return {
    tag: { id: tag.id, slug: tag.slug, name: tag.name, description: tag.description ?? null },
    items: (data ?? []).map(toStoryItem),
    total,
    pageCount: Math.max(1, Math.ceil(total / TAG_PAGE_SIZE)),
  };
}

export function useTagPage(slug: string, page: number) {
  return useQuery({
    queryKey: ['tag-page', slug, page],
    enabled: Boolean(slug),
    placeholderData: keepPreviousData,
    queryFn: () => fetchTagPage(slug, page),
  });
}
