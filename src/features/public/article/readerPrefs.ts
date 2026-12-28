import { useEffect, useState } from 'react';

export type ReaderSize = 'normal' | 'large' | 'xlarge';
export type ReaderTheme = 'light' | 'dark';
export type ReaderPrefs = { size: ReaderSize; theme: ReaderTheme };

const STORAGE_KEY = 'amaranth:reader-prefs';
const SIZES: ReaderSize[] = ['normal', 'large', 'xlarge'];
const DEFAULT_PREFS: ReaderPrefs = { size: 'normal', theme: 'light' };

export function stepSize(current: ReaderSize, delta: -1 | 1): ReaderSize {
  const idx = Math.max(0, SIZES.indexOf(current));
  const next = Math.min(SIZES.length - 1, Math.max(0, idx + delta));
  return SIZES[next];
}

export function canStepSize(current: ReaderSize, delta: -1 | 1): boolean {
  return stepSize(current, delta) !== current;
}

function readPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
    return {
      size: parsed.size && SIZES.includes(parsed.size) ? parsed.size : 'normal',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useReaderPrefs(): [ReaderPrefs, (next: ReaderPrefs) => void] {
  const [prefs, setPrefs] = useState<ReaderPrefs>(() => readPrefs());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore storage errors (e.g. private browsing) */
    }
  }, [prefs]);

  return [prefs, setPrefs];
}
