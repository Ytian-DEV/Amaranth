import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Pill } from '@/components/ui/StatusPill';
import type { AuditLogRow } from '@/lib/database.types';
import { formatDateTime } from '@/lib/format';
import { getSupabase, unwrap } from '@/lib/supabase';
import { Card, CardHeader } from '../ui';

const PAGE_SIZE = 25;
const ENTITIES = ['articles', 'profiles', 'site_settings', 'sk_team', 'staff_invites', 'sections', 'categories'];

type AuditFilters = {
  entity: string;
  action: string;
  actor: string;
  from: string;
  to: string;
  page: number;
};

export function AuditLogTab() {
  const [filters, setFilters] = useState<AuditFilters>({ entity: '', action: '', actor: '', from: '', to: '', page: 1 });
  const [expanded, setExpanded] = useState<number | null>(null);

  const profiles = useQuery({
    queryKey: ['audit-profiles'],
    staleTime: 5 * 60_000,
    queryFn: async () => unwrap(await getSupabase().from('profiles').select('id, display_name, email').order('display_name')),
  });

  const logs = useQuery({
    queryKey: ['audit-log', filters],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ rows: AuditLogRow[]; total: number }> => {
      const fromIdx = (filters.page - 1) * PAGE_SIZE;
      let q = getSupabase().from('audit_log').select('*', { count: 'exact' });
      if (filters.entity) q = q.eq('entity', filters.entity);
      if (filters.action.trim()) q = q.ilike('action', `%${filters.action.trim().replace(/[%_]/g, '')}%`);
      if (filters.actor) q = q.eq('actor_id', filters.actor);
      if (filters.from) q = q.gte('created_at', `${filters.from}T00:00:00+08:00`);
      if (filters.to) q = q.lte('created_at', `${filters.to}T23:59:59+08:00`);
      const { data, error, count } = await q.order('created_at', { ascending: false }).range(fromIdx, fromIdx + PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: (data ?? []) as AuditLogRow[], total: count ?? 0 };
    },
  });

  const actorMap = new Map((profiles.data ?? []).map((p) => [p.id, p.display_name || p.email]));
  const total = logs.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const set = (patch: Partial<AuditFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <Card>
      <CardHeader title="Audit log" />
      <div className="grid gap-3 border-b border-line px-5 pb-4 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Entity">
          {({ id }) => (
            <Select id={id} value={filters.entity} onChange={(e) => set({ entity: e.target.value })}>
              <option value="">All entities</option>
              {ENTITIES.map((ent) => (
                <option key={ent} value={ent}>{ent}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Action">
          {({ id }) => <Input id={id} type="search" value={filters.action} onChange={(e) => set({ action: e.target.value })} placeholder="e.g. update, role" />}
        </Field>
        <Field label="Actor">
          {({ id }) => (
            <Select id={id} value={filters.actor} onChange={(e) => set({ actor: e.target.value })}>
              <option value="">All staff</option>
              {(profiles.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.display_name || p.email}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="From">
          {({ id }) => <Input id={id} type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} />}
        </Field>
        <Field label="To">
          {({ id }) => <Input id={id} type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} />}
        </Field>
      </div>

      {logs.error ? (
        <div className="p-5">
          <ErrorState error={logs.error} onRetry={() => void logs.refetch()} />
        </div>
      ) : !logs.data ? (
        <div className="p-5">
          <Skeleton className="h-64" />
        </div>
      ) : logs.data.rows.length === 0 ? (
        <p className="px-5 py-8 text-body-m text-ink-muted">No audit events match your filters.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-paper text-meta text-ink-muted">
                <tr>
                  <th className="w-8 px-3 py-2.5"><span className="sr-only">Expand</span></th>
                  <th className="px-3 py-2.5 font-semibold">When</th>
                  <th className="px-3 py-2.5 font-semibold">Actor</th>
                  <th className="px-3 py-2.5 font-semibold">Action</th>
                  <th className="px-3 py-2.5 font-semibold">Entity</th>
                </tr>
              </thead>
              <tbody>
                {logs.data.rows.map((r) => {
                  const open = expanded === r.id;
                  return (
                    <Fragment key={r.id}>
                      <tr className="border-t border-line hover:bg-paper/60">
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => setExpanded(open ? null : r.id)}
                            aria-expanded={open}
                            aria-label={`Toggle details for event ${r.id}`}
                            className="grid size-7 place-items-center rounded text-ink-muted hover:bg-green-soft hover:text-green-700"
                          >
                            {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-meta text-ink-muted">{formatDateTime(r.created_at)}</td>
                        <td className="px-3 py-2.5 font-medium text-ink">{r.actor_id ? (actorMap.get(r.actor_id) ?? r.actor_id.slice(0, 8)) : 'System'}</td>
                        <td className="px-3 py-2.5">
                          <Pill tone="blue">{r.action}</Pill>
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">
                          {r.entity}
                          {r.entity_id ? ` · ${r.entity_id.slice(0, 8)}` : ''}
                        </td>
                      </tr>
                      {open && (
                        <tr key={`${r.id}-details`} className="border-t border-line bg-paper">
                          <td colSpan={5} className="px-5 py-3">
                            <pre className="max-h-64 overflow-auto rounded-md bg-surface p-3 font-mono text-[12px] text-ink">
                              {JSON.stringify(r.details, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-meta text-ink-muted">
            <span>
              Page {filters.page} of {pageCount} · {total} events
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={filters.page <= 1} onClick={() => set({ page: filters.page - 1 })}>
                Previous
              </Button>
              <Button size="sm" variant="outline" disabled={filters.page >= pageCount} onClick={() => set({ page: filters.page + 1 })}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
