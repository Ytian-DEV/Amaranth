import { FileText, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Img } from '@/components/ui/Img';
import { Modal } from '@/components/ui/Modal';
import { Pill } from '@/components/ui/StatusPill';
import { useAuth } from '@/features/auth/AuthProvider';
import type { IssueType, MediaAssetRow } from '@/lib/database.types';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { publicUrl } from '@/lib/media';
import { useDocumentTitle } from '@/lib/useDocumentTitle';
import { MediaPickerDialog } from '../media/MediaLibraryPage';
import { uploadMediaImage } from '../media/uploadMedia';
import { searchLiveArticles } from '../settings/settingsApi';
import { Card, CmsPageHeader } from '../ui';
import {
  uploadIssuePdf,
  useCmsIssues,
  useDeleteIssue,
  useIssueArticles,
  useLinkIssueArticle,
  useSaveIssue,
  type IssueInput,
  type IssueWithMedia,
} from './issuesApi';

const ISSUE_TYPES: { value: IssueType; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'special', label: 'Special' },
  { value: 'graduation', label: 'Graduation' },
  { value: 'annual', label: 'Annual' },
  { value: 'commemorative', label: 'Commemorative' },
];

function IssueArticlesPanel({ issueId }: { issueId: string }) {
  const linked = useIssueArticles(issueId);
  const link = useLinkIssueArticle(issueId);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ id: string; title: string; section_name: string }[]>([]);

  async function search(term: string) {
    setQ(term);
    if (!term.trim()) {
      setResults([]);
      return;
    }
    const found = await searchLiveArticles(term).catch(() => []);
    setResults(found.filter((r) => !linked.data?.some((a) => a.id === r.id)));
  }

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-line bg-paper p-4">
      <p className="text-kicker uppercase text-ink-muted">Linked articles</p>
      {(linked.data ?? []).length === 0 ? (
        <p className="text-meta font-normal text-ink-muted">No articles linked yet.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {(linked.data ?? []).map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 rounded-md bg-surface px-3 py-2 text-[14px]">
              <span className="truncate font-medium">{a.title}</span>
              <button
                type="button"
                onClick={() => void link.mutateAsync({ articleId: a.id, position: null, unlink: true })}
                className="grid size-7 shrink-0 place-items-center rounded text-ink-muted hover:bg-alert-soft hover:text-alert"
                aria-label={`Unlink ${a.title}`}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input type="search" aria-label="Search published articles to link" placeholder="Search published articles to add…" value={q} onChange={(e) => void search(e.target.value)} />
      {results.length > 0 && (
        <ul className="max-h-40 overflow-y-auto rounded-md border border-line bg-surface">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  const nextPos = (linked.data?.length ?? 0) + 1;
                  void link.mutateAsync({ articleId: r.id, position: nextPos }).then(() => {
                    setResults((prev) => prev.filter((x) => x.id !== r.id));
                  });
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] hover:bg-green-soft"
              >
                <span className="truncate font-semibold">{r.title}</span>
                <span className="shrink-0 text-meta text-ink-muted">{r.section_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function IssueModal({ initial, onClose }: { initial: IssueWithMedia | null; onClose: () => void }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const save = useSaveIssue();
  const remove = useDeleteIssue();
  const pdfInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<IssueInput>({
    id: initial?.id,
    title: initial?.title ?? '',
    slug: initial?.slug ?? '',
    volume: initial?.volume ?? null,
    issue_number: initial?.issue_number ?? null,
    issue_type: initial?.issue_type ?? 'regular',
    issue_date: initial?.issue_date ?? new Date().toISOString().slice(0, 10),
    description: initial?.description ?? '',
    cover_asset_id: initial?.cover_asset_id ?? null,
    pdf_asset_id: initial?.pdf_asset_id ?? null,
    is_published: initial?.is_published ?? false,
  });
  const [cover, setCover] = useState<MediaAssetRow | null>(initial?.cover ?? null);
  const [pdf, setPdf] = useState<MediaAssetRow | null>(initial?.pdf ?? null);
  const [pickingCover, setPickingCover] = useState(false);
  const [uploading, setUploading] = useState<'cover' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onPdf(file: File | undefined) {
    if (!file || !userId) return;
    setError(null);
    setUploading('pdf');
    try {
      const asset = await uploadIssuePdf(file, userId);
      setPdf(asset);
      setForm((f) => ({ ...f, pdf_asset_id: asset.id }));
    } catch (err) {
      setError(errorText(err) ?? 'PDF upload failed.');
    } finally {
      setUploading(null);
      if (pdfInput.current) pdfInput.current.value = '';
    }
  }

  async function onCoverUpload(file: File | undefined) {
    if (!file || !userId) return;
    setError(null);
    setUploading('cover');
    try {
      const asset = await uploadMediaImage(file, userId);
      setCover(asset);
      setForm((f) => ({ ...f, cover_asset_id: asset.id }));
    } catch (err) {
      setError(errorText(err) ?? 'Cover upload failed.');
    } finally {
      setUploading(null);
      if (coverInput.current) coverInput.current.value = '';
    }
  }

  async function submit() {
    if (form.title.trim().length < 2) return setError('Title is required.');
    if (!form.issue_date) return setError('Issue date is required.');
    setError(null);
    try {
      await save.mutateAsync(form);
      onClose();
    } catch (err) {
      setError(errorText(err) ?? 'Couldn’t save print issue.');
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? `Edit ${initial.title}` : 'New print issue'}
      footer={
        <>
          {initial && (
            <Button
              variant="ghost"
              className="mr-auto text-alert"
              loading={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete "${initial.title}"? Linked articles will stay published.`)) {
                  void remove.mutateAsync(initial.id).then(onClose);
                }
              }}
            >
              Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={() => void submit()}>
            Save issue
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required>
            {({ id }) => <Input id={id} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Vol. 45 No. 2" />}
          </Field>
          <Field label="URL slug" hint="Leave blank to generate">
            {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Volume">
            {({ id }) => <Input id={id} type="number" min={1} value={form.volume ?? ''} onChange={(e) => setForm((f) => ({ ...f, volume: e.target.value ? Number(e.target.value) : null }))} />}
          </Field>
          <Field label="Issue #">
            {({ id }) => <Input id={id} type="number" min={1} value={form.issue_number ?? ''} onChange={(e) => setForm((f) => ({ ...f, issue_number: e.target.value ? Number(e.target.value) : null }))} />}
          </Field>
          <Field label="Type">
            {({ id }) => (
              <Select id={id} value={form.issue_type} onChange={(e) => setForm((f) => ({ ...f, issue_type: e.target.value as IssueType }))}>
                {ISSUE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Issue date" required>
            {({ id }) => <Input id={id} type="date" value={form.issue_date} onChange={(e) => setForm((f) => ({ ...f, issue_date: e.target.value }))} />}
          </Field>
        </div>
        <Field label="Description">
          {({ id }) => <Textarea id={id} rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-[12px] border border-line p-3">
            <p className="text-meta font-semibold text-ink">Cover image</p>
            {cover && <Img bucket={cover.bucket} path={cover.path} variants={cover.variants} width={cover.width} alt="" ratio="3/4" sizes="140px" className="w-28 rounded-md" />}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setPickingCover(true)}>Choose</Button>
              <Button size="sm" variant="outline" loading={uploading === 'cover'} onClick={() => coverInput.current?.click()}>Upload</Button>
              {cover && <Button size="sm" variant="ghost" onClick={() => { setCover(null); setForm((f) => ({ ...f, cover_asset_id: null })); }}>Remove</Button>}
            </div>
            <input ref={coverInput} type="file" accept="image/*" className="sr-only" onChange={(e) => void onCoverUpload(e.target.files?.[0])} />
          </div>
          <div className="flex flex-col gap-2 rounded-[12px] border border-line p-3">
            <p className="text-meta font-semibold text-ink">Issue PDF (max 60 MB)</p>
            {pdf ? (
              <a href={publicUrl(pdf.bucket, pdf.path) ?? '#'} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-meta font-semibold text-green-700 underline">
                <FileText className="size-4" aria-hidden /> {pdf.alt_text || pdf.path}
              </a>
            ) : (
              <p className="text-meta font-normal text-ink-muted">No PDF uploaded yet.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" icon={<Upload className="size-3.5" aria-hidden />} loading={uploading === 'pdf'} onClick={() => pdfInput.current?.click()}>
                {pdf ? 'Replace PDF' : 'Upload PDF'}
              </Button>
              {pdf && <Button size="sm" variant="ghost" onClick={() => { setPdf(null); setForm((f) => ({ ...f, pdf_asset_id: null })); }}>Remove</Button>}
            </div>
            <input ref={pdfInput} type="file" accept="application/pdf" className="sr-only" onChange={(e) => void onPdf(e.target.files?.[0])} />
          </div>
        </div>
        <Checkbox label="Published (visible on /archives)" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} />
        {initial && <IssueArticlesPanel issueId={initial.id} />}
      </div>
      <MediaPickerDialog
        open={pickingCover}
        onClose={() => setPickingCover(false)}
        onPick={(asset) => {
          setCover(asset);
          setForm((f) => ({ ...f, cover_asset_id: asset.id }));
        }}
      />
    </Modal>
  );
}

/** /admin/issues — create, upload PDFs/covers, publish, and link articles to print issues. */
export function IssuesPage() {
  useDocumentTitle('Print Issues');
  const query = useCmsIssues();
  const [editing, setEditing] = useState<IssueWithMedia | 'new' | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <CmsPageHeader
        title="Print Issues"
        subtitle="Manage archived PDF editions, cover art, and linked stories."
        actions={
          <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing('new')}>
            New issue
          </Button>
        }
      />
      {query.error ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Skeleton className="h-64" />
      ) : query.data.length === 0 ? (
        <EmptyState title="No print issues yet">Create your first archived edition and upload its PDF.</EmptyState>
      ) : (
        <Card as="div">
          <ul>
            {query.data.map((issue) => (
              <li key={issue.id} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
                {issue.cover ? (
                  <Img bucket={issue.cover.bucket} path={issue.cover.path} variants={issue.cover.variants} width={issue.cover.width} alt="" ratio="3/4" sizes="48px" className="w-12 shrink-0 rounded" />
                ) : (
                  <span className="grid h-16 w-12 shrink-0 place-items-center rounded bg-green-soft text-green-700" aria-hidden>
                    <FileText className="size-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{issue.title}</p>
                  <p className="text-meta font-normal text-ink-muted">
                    {[
                      issue.volume ? `Vol. ${issue.volume}` : null,
                      issue.issue_number ? `No. ${issue.issue_number}` : null,
                      issue.issue_type,
                      formatDate(issue.issue_date),
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {issue.pdf ? <Pill tone="blue">PDF ready</Pill> : <Pill>No PDF</Pill>}
                <Pill tone={issue.is_published ? 'green' : 'neutral'}>{issue.is_published ? 'Published' : 'Draft'}</Pill>
                <Button size="sm" variant="outline" onClick={() => setEditing(issue)}>
                  Edit
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {editing && <IssueModal initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
