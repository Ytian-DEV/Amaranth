import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useMarkNotificationsRead, useNotifications } from './notificationsApi';

export function NotificationBell({ enabled, dark = false }: { enabled: boolean; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const query = useNotifications(enabled);
  const markRead = useMarkNotificationsRead();
  const rows = query.data ?? [];
  const unreadIds = rows.filter((r) => !r.read_at).map((r) => r.id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  if (!enabled) return null;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={unreadIds.length > 0 ? `Notifications (${unreadIds.length} unread)` : 'Notifications'}
        className={cn(
          'relative grid size-10 place-items-center rounded-md transition-colors',
          dark ? 'text-on-dark hover:bg-green-800' : 'text-ink hover:bg-paper',
        )}
      >
        <Bell className="size-5" aria-hidden />
        {unreadIds.length > 0 && (
          <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-lime px-1 text-[10px] font-bold leading-4 text-green-900">
            {unreadIds.length}
          </span>
        )}
      </button>
      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="absolute right-0 top-12 z-30 w-[min(340px,88vw)] overflow-hidden rounded-[12px] border border-line bg-surface text-ink shadow-raised lg:left-0 lg:right-auto"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-[13px] font-bold">Notifications</p>
            {unreadIds.length > 0 && (
              <button
                type="button"
                onClick={() => void markRead.mutateAsync(unreadIds)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-green-700 hover:underline"
              >
                <CheckCheck className="size-3.5" aria-hidden /> Mark all read
              </button>
            )}
          </div>
          {rows.length === 0 ? (
            <p className="px-4 py-6 text-center text-meta text-ink-muted">You’re all caught up.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {rows.map((n) => (
                <li key={n.id} className={cn('border-b border-line last:border-0', !n.read_at && 'bg-lime-soft/50')}>
                  {n.href ? (
                    <Link
                      to={n.href}
                      onClick={() => {
                        if (!n.read_at) void markRead.mutateAsync([n.id]);
                        setOpen(false);
                      }}
                      className="block px-4 py-3 hover:bg-paper"
                    >
                      <p className="text-[13px] font-semibold text-ink">{n.title}</p>
                      {n.body && <p className="mt-0.5 truncate text-[12px] text-ink-muted">{n.body}</p>}
                      <p className="mt-1 text-[11px] text-ink-muted">{formatRelative(n.created_at)}</p>
                    </Link>
                  ) : (
                    <div className="px-4 py-3">
                      <p className="text-[13px] font-semibold text-ink">{n.title}</p>
                      {n.body && <p className="mt-0.5 truncate text-[12px] text-ink-muted">{n.body}</p>}
                      <p className="mt-1 text-[11px] text-ink-muted">{formatRelative(n.created_at)}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
