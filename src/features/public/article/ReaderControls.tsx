import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { canStepSize, stepSize, type ReaderPrefs } from './readerPrefs';

/** Subtle top scroll-progress bar tracking the article body. */
export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const body = document.querySelector<HTMLElement>('[data-track-body]');
      if (!body) {
        setProgress(0);
        return;
      }
      const rect = body.getBoundingClientRect();
      const total = Math.max(1, body.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top));
      setProgress(Math.round((passed / total) * 1000) / 10);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div aria-hidden className="no-print pointer-events-none fixed inset-x-0 top-0 z-30 h-[3px] bg-transparent">
      <div className="h-full bg-lime transition-[width] duration-75 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
    </div>
  );
}

const ctrl =
  'inline-grid h-9 min-w-9 place-items-center rounded-full border border-line px-2 text-[13px] font-bold text-ink transition-colors hover:border-lime disabled:cursor-not-allowed disabled:opacity-40';

/** Compact reader controls: text size (A- / A+) and light/dark reading mode. */
export function ReaderToolbar({
  prefs,
  onChange,
  className,
}: {
  prefs: ReaderPrefs;
  onChange: (next: ReaderPrefs) => void;
  className?: string;
}) {
  const isDark = prefs.theme === 'dark';
  return (
    <div role="group" aria-label="Reading preferences" className={cn('no-print flex items-center gap-1.5', className)}>
      <button
        type="button"
        className={ctrl}
        disabled={!canStepSize(prefs.size, -1)}
        onClick={() => onChange({ ...prefs, size: stepSize(prefs.size, -1) })}
        aria-label="Decrease text size"
        title="Decrease text size"
      >
        A−
      </button>
      <button
        type="button"
        className={ctrl}
        disabled={!canStepSize(prefs.size, 1)}
        onClick={() => onChange({ ...prefs, size: stepSize(prefs.size, 1) })}
        aria-label="Increase text size"
        title="Increase text size"
      >
        A+
      </button>
      <button
        type="button"
        className={ctrl}
        aria-pressed={isDark}
        aria-label={isDark ? 'Switch to light reading mode' : 'Switch to dark reading mode'}
        title={isDark ? 'Light mode' : 'Dark mode'}
        onClick={() => onChange({ ...prefs, theme: isDark ? 'light' : 'dark' })}
      >
        {isDark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
