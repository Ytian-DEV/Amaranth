import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Alert, Skeleton } from '@/components/ui/Feedback';
import { Pill } from '@/components/ui/StatusPill';
import type { NewsletterSubscriberRow } from '@/lib/database.types';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { getSupabase, unwrap } from '@/lib/supabase';
import { Card, CardHeader } from '../ui';

const csvCell = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function subscribersToCsv(rows: Pick<NewsletterSubscriberRow, 'email' | 'name' | 'status' | 'created_at' | 'confirmed_at'>[]) {
  const header = 'email,name,status,created_at,confirmed_at';
  const body = rows.map((r) => [r.email, r.name, r.status, r.created_at, r.confirmed_at].map(csvCell).join(','));
  return [header, ...body].join('\n');
}

function downloadCsv(rows: NewsletterSubscriberRow[]) {
  const blob = new Blob([subscribersToCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `amaranth-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const tone = {
  active: 'green',
  pending: 'review',
  unsubscribed: 'neutral',
} as const;

export function SubscribersTab() {
  const query = useQuery({
    queryKey: ['newsletter-subscribers'],
    queryFn: async () =>
      unwrap(await getSupabase().from('newsletter_subscribers').select('*').order('created_at', { ascending: false }).limit(1000)),
  });

  if (query.isPending) return <Skeleton className="h-64" />;
  if (query.error) {
    const text = errorText(query.error) ?? '';
    return (
      <Alert tone="error">
        {text.includes('newsletter_subscribers') || text.includes('42P01') || text.includes('does not exist')
          ? 'Run the additive newsletter_subscribers SQL block from supabase/v2/schema.sql in Supabase SQL Editor to enable subscriber management.'
          : text || 'Could not load subscribers.'}
      </Alert>
    );
  }

  const rows = query.data ?? [];
  const activeCount = rows.filter((r) => r.status === 'active').length;
  const pendingCount = rows.filter((r) => r.status === 'pending').length;

  return (
    <Card>
      <CardHeader
        title="Newsletter subscribers"
        action={
          <Button size="sm" variant="outline" icon={<Download className="size-4" aria-hidden />} disabled={rows.length === 0} onClick={() => downloadCsv(rows)}>
            Export CSV
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3 px-5 pb-4 text-meta text-ink-muted">
        <span><strong className="text-ink">{activeCount}</strong> active</span>
        <span><strong className="text-ink">{pendingCount}</strong> pending</span>
        <span><strong className="text-ink">{rows.length}</strong> total</span>
      </div>
      {rows.length === 0 ? (
        <p className="border-t border-line px-5 py-8 text-body-m text-ink-muted">No subscribers yet.</p>
      ) : (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-paper text-meta text-ink-muted">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Email</th>
                <th className="px-5 py-2.5 font-semibold">Name</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold">Subscribed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-5 py-3 font-medium text-ink">{r.email}</td>
                  <td className="px-5 py-3 text-ink-muted">{r.name || '—'}</td>
                  <td className="px-5 py-3">
                    <Pill tone={tone[r.status]}>{r.status}</Pill>
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{formatDate(r.confirmed_at ?? r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
