import { useQuery } from '@tanstack/react-query';
import type { Json } from '@/lib/database.types';
import { isSupabaseConfigured } from '@/lib/env';
import { getSupabase, unwrap } from '@/lib/supabase';

export type SocialLink = { platform: string; label: string; url: string };
export type TickerSetting = { mode: 'latest' | 'manual'; count: number; items: { text: string; href?: string }[] };
export type BreakingBannerSetting = {
  id?: string;
  enabled: boolean;
  label?: string;
  text: string;
  href?: string | null;
  expiresAt?: string | null;
};

const safeBannerHref = (raw?: string | null): string | null => {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
};

/** Validates a breaking banner setting and returns it only when enabled, non-empty, and not expired. */
export function activeBreakingBanner(raw: unknown, now = Date.now()): BreakingBannerSetting | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Partial<BreakingBannerSetting>;
  if (b.enabled !== true) return null;
  const text = typeof b.text === 'string' ? b.text.trim() : '';
  if (!text) return null;
  if (b.expiresAt) {
    const t = Date.parse(b.expiresAt);
    if (!Number.isFinite(t) || t <= now) return null;
  }
  const label = typeof b.label === 'string' && b.label.trim() ? b.label.trim() : 'Breaking';
  const href = safeBannerHref(b.href);
  return {
    id: typeof b.id === 'string' && b.id.trim() ? b.id.trim() : text,
    enabled: true,
    label,
    text,
    href,
    expiresAt: b.expiresAt ?? null,
  };
}

export function useBreakingBanner(): BreakingBannerSetting | null {
  const { data } = useSiteSettings();
  return activeBreakingBanner(data?.breaking_banner);
}

export const defaultSocial: SocialLink[] = [
  { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/amaranthvsu' },
  { platform: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@amaranthvsu' },
  { platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/amaranthvsu' },
  { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@amaranthvsu' },
];

/** All public site settings as a key → value map (cached for the session). */
export function useSiteSettings() {
  return useQuery({
    queryKey: ['site-settings'],
    enabled: isSupabaseConfigured,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const rows = unwrap(await getSupabase().from('site_settings').select('key, value').eq('is_public', true));
      return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, Json>;
    },
  });
}

export function useSocialLinks(): SocialLink[] {
  const { data } = useSiteSettings();
  const value = data?.social_links;
  // only web links (a javascript: or data: URL saved in Settings would run on click)
  const links = Array.isArray(value) ? (value as unknown as SocialLink[]).filter((l) => typeof l?.url === 'string' && /^https?:\/\//i.test(l.url)) : [];
  return links.length ? links : defaultSocial;
}
