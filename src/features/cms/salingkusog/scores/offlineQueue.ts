import { useEffect, useState } from 'react';
import type { SkMatchRow } from '@/lib/database.types';

export const SCORE_QUEUE_KEY = 'amaranth:sk-score-queue';

export type QueuedScorePatch = {
  matchId: string;
  patch: Partial<SkMatchRow>;
  queuedAt: string;
};

function writeQueue(items: QueuedScorePatch[]) {
  try {
    if (items.length === 0) window.localStorage.removeItem(SCORE_QUEUE_KEY);
    else window.localStorage.setItem(SCORE_QUEUE_KEY, JSON.stringify(items));
  } catch {
    // storage may be unavailable or full
  }
}

export function readScoreQueue(): QueuedScorePatch[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SCORE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is QueuedScorePatch => !!x && typeof x === 'object' && typeof (x as QueuedScorePatch).matchId === 'string')
      : [];
  } catch {
    return [];
  }
}

export function getQueuedPatch(matchId: string): QueuedScorePatch | undefined {
  return readScoreQueue().find((q) => q.matchId === matchId);
}

export function enqueueScorePatch(matchId: string, patch: Partial<SkMatchRow>): QueuedScorePatch[] {
  const existing = readScoreQueue();
  const idx = existing.findIndex((q) => q.matchId === matchId);
  const nextItem: QueuedScorePatch = {
    matchId,
    patch: idx >= 0 ? { ...existing[idx].patch, ...patch } : { ...patch },
    queuedAt: new Date().toISOString(),
  };
  const next = idx >= 0 ? existing.map((item, i) => (i === idx ? nextItem : item)) : [...existing, nextItem];
  writeQueue(next);
  return next;
}

export function removeScorePatch(matchId: string): QueuedScorePatch[] {
  const next = readScoreQueue().filter((q) => q.matchId !== matchId);
  writeQueue(next);
  return next;
}

export function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (err instanceof TypeError && /fetch|network/i.test(err.message)) return true;
  const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
  return /failed to fetch|networkerror|load failed/i.test(msg);
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
