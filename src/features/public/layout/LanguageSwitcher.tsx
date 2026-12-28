import { cn } from '@/lib/cn';
import { LOCALE_LABELS, LOCALE_SHORT, LOCALES } from '@/lib/i18nData';
import { useI18n } from '@/lib/useI18n';

/** Compact EN | FIL | WAR language toggle for the utility bar and mobile drawer. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  return (
    <div role="group" aria-label="Language" className={cn('inline-flex items-center gap-0.5 text-[11px] font-bold tracking-[0.06em]', className)}>
      {LOCALES.map((code, i) => {
        const active = locale === code;
        return (
          <span key={code} className="inline-flex items-center">
            {i > 0 && <span aria-hidden className="px-1 text-on-dark-muted/60">|</span>}
            <button
              type="button"
              onClick={() => setLocale(code)}
              aria-pressed={active}
              aria-label={LOCALE_LABELS[code]}
              title={LOCALE_LABELS[code]}
              className={cn(
                'rounded px-1 py-0.5 transition-colors',
                active ? 'text-lime underline decoration-2 underline-offset-4' : 'text-on-dark-muted hover:text-on-dark',
              )}
            >
              {LOCALE_SHORT[code]}
            </button>
          </span>
        );
      })}
    </div>
  );
}
