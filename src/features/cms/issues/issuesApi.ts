import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IssueType, MediaAssetRow, PublicationIssueRow } from '@/lib/database.types';
import { slugify } from '@/lib/slug';
import { getSupabase, unwrap } from '@/lib/supabase';

const sb = () => getSupabase();

export type IssueWithMedia = PublicationIssueRow & {
  cover: MediaAssetRow | null;
  pdf: MediaAssetRow | null;
};

export type IssueInput = {
  id?: string;
  title: string;
  slug: string;
  volume: number | null;
  issue_number: number | null;
  issue_type: IssueType;
  issue_date: string;
  description: string;
  cover_asset_id: string | null;
  pdf_asset_id: string | null;
  is_published: boolean;
};

export type LinkedArticle = { id: string; title: string; slug: string; issue_position: number | null; published_at: string | null };

export function useCmsIssues() {
  return useQuery({
    queryKey: ['cms-issues'],
    queryFn: async (): Promise<IssueWithMedia[]> =>
      unwrap(
        await sb()
          .from('publication_issues')
          .select(
            '*, cover:media_assets!publication_issues_cover_asset_id_fkey(*), pdf:media_assets!publication_issues_pdf_asset_id_fkey(*)',
          )
          .order('issue_date', { ascending: false }),
      ) as unknown as IssueWithMedia[],
  });
}

export function useSaveIssue() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: IssueInput) => {
      const row = {
        title: input.title.trim(),
        slug: slugify(input.slug || input.title),
        volume: input.volume,
        issue_number: input.issue_number,
        issue_type: input.issue_type,
        issue_date: input.issue_date,
        description: input.description.trim() || null,
        cover_asset_id: input.cover_asset_id,
        pdf_asset_id: input.pdf_asset_id,
        is_published: input.is_published,
      };
      return input.id
        ? unwrap(await sb().from('publication_issues').update(row).eq('id', input.id).select('*').single())
        : unwrap(await sb().from('publication_issues').insert(row).select('*').single());
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['cms-issues'] });
      void client.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}

export function useDeleteIssue() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await sb().from('publication_issues').delete().eq('id', id)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['cms-issues'] });
      void client.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}

export async function uploadIssuePdf(file: File, userId: string): Promise<MediaAssetRow> {
  if (file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
  if (file.size > 60 * 1024 * 1024) throw new Error('PDF must be 60 MB or smaller.');
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'issue.pdf';
  const path = `issues/${crypto.randomUUID()}-${safe.endsWith('.pdf') ? safe : `${safe}.pdf`}`;
  const { error } = await sb().storage.from('archives').upload(path, file, { contentType: 'application/pdf', upsert: false });
  if (error) throw error;
  return unwrap(
    await sb()
      .from('media_assets')
      .insert({
        bucket: 'archives',
        path,
        kind: 'document',
        mime_type: 'application/pdf',
        size_bytes: file.size,
        alt_text: file.name,
        uploaded_by: userId,
      })
      .select('*')
      .single(),
  );
}

export function useIssueArticles(issueId: string | undefined) {
  return useQuery({
    queryKey: ['issue-articles', issueId],
    enabled: Boolean(issueId),
    queryFn: async (): Promise<LinkedArticle[]> =>
      unwrap(
        await sb()
          .from('articles')
          .select('id, title, slug, issue_position, published_at')
          .eq('issue_id', issueId!)
          .order('issue_position', { ascending: true })
          .order('published_at', { ascending: false }),
      ),
  });
}

export function useLinkIssueArticle(issueId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (p: { articleId: string; position: number | null; unlink?: boolean }) =>
      unwrap(
        await sb()
          .from('articles')
          .update(p.unlink ? { issue_id: null, issue_position: null } : { issue_id: issueId, issue_position: p.position })
          .eq('id', p.articleId),
      ),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['issue-articles', issueId] }),
  });
}
