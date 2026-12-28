import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBreakingBanner, type BreakingBannerSetting } from '../settings';

const DISMISS_KEY = 'amaranth:dismissed-breaking';

function readDismissed(): string | null {
  try {
    return sessionStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function saveDismissed(id: string) {
  try {
    sessionStorage.setItem(DISMISS_KEY, id);
  } catch {
    /* ignore storage errors */
  }
}

/** Pure presentational breaking news alert bar (exported for unit tests). */
export function BreakingBannerView({ banner, onDismiss }: { banner: BreakingBannerSetting; onDismiss: () => void }) {
  const isExternal = Boolean(banner.href && /^https?:\/\//i.test(banner.href));
  const label = banner.label || 'Breaking';

  return (
    <div role="region" aria-label="Breaking news" className="no-print bg-alert text-on-dark">
      <div className="container-page flex min-h-11 items-center gap-3 py-2">
        <span className="shrink-0 rounded-full bg-on-dark px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-alert">
          {label}
        </span>
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug md:text-[14px]">
          {banner.href ? (
            isExternal ? (
              <a href={banner.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:opacity-90">
                {banner.text}
              </a>
            ) : (
              <Link to={banner.href} className="underline underline-offset-2 hover:opacity-90">
                {banner.text}
              </Link>
            )
          ) : (
            banner.text
          )}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="grid size-8 shrink-0 place-items-center rounded-full text-on-dark transition-colors hover:bg-on-dark/15"
          aria-label="Dismiss breaking news banner"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** Site-wide urgent/breaking news banner configured under Admin → Settings → Front page. */
export function BreakingBanner() {
  const banner = useBreakingBanner();
  const [dismissedId, setDismissedId] = useState<string | null>(() => readDismissed());

  useEffect(() => {
    setDismissedId(readDismissed());
  }, [banner?.id]);

  if (!banner || (banner.id && dismissedId === banner.id)) return null;

  return (
    <BreakingBannerView
      banner={banner}
      onDismiss={() => {
        if (banner.id) {
          saveDismissed(banner.id);
          setDismissedId(banner.id);
        } else {
          setDismissedId(banner.text);
        }
      }}
    />
  );
}
