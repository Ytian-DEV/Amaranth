import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Alert, Skeleton } from '@/components/ui/Feedback';
import { Img } from '@/components/ui/Img';
import { useAuth } from '@/features/auth/AuthProvider';
import { MfaSection } from '@/features/auth/MfaSection';
import { roleLabels } from '@/features/auth/permissions';
import type { ContributorRow, ContributorSocialLinks, MediaAssetRow } from '@/lib/database.types';
import { errorText } from '@/lib/errors';
import { getSupabase, unwrap, unwrapMaybe } from '@/lib/supabase';
import { useDocumentTitle } from '@/lib/useDocumentTitle';
import { MediaPickerDialog } from '../media/MediaLibraryPage';
import { uploadMediaImage } from '../media/uploadMedia';
import { Card, CardHeader, CmsPageHeader } from '../ui';

const MIN_PASSWORD = 12;

type OwnContributor = ContributorRow & { avatar: MediaAssetRow | null };

function cleanSocials(links: ContributorSocialLinks): ContributorSocialLinks {
  const out: ContributorSocialLinks = {};
  for (const k of ['website', 'x', 'facebook', 'instagram', 'linkedin'] as const) {
    const v = links[k]?.trim();
    if (v) out[k] = v;
  }
  return out;
}

export function ProfilePage() {
  useDocumentTitle('My Profile');
  const { profile, session, refreshProfile } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  const contribQuery = useQuery({
    queryKey: ['my-contributor', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<OwnContributor | null> =>
      unwrapMaybe(
        await getSupabase()
          .from('contributors')
          .select('*, avatar:media_assets(*)')
          .eq('profile_id', userId!)
          .maybeSingle(),
      ) as unknown as OwnContributor | null,
  });

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [program, setProgram] = useState('');
  const [bio, setBio] = useState('');
  const [socials, setSocials] = useState<ContributorSocialLinks>({});
  const [avatar, setAvatar] = useState<MediaAssetRow | null>(null);
  const [hasSocialCol, setHasSocialCol] = useState(false);
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [pw, setPw] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (profile?.display_name) setDisplayName(profile.display_name);
  }, [profile?.display_name]);

  useEffect(() => {
    const c = contribQuery.data;
    if (!c) return;
    setProgram(c.program ?? '');
    setBio(c.bio ?? '');
    setAvatar(c.avatar ?? null);
    setSocials(c.social_links ?? {});
    setHasSocialCol('social_links' in c && c.social_links !== undefined);
  }, [contribQuery.data]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!userId || !displayName.trim()) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const sb = getSupabase();
      const cleaned = cleanSocials(socials);
      if (contribQuery.data) {
        const patch: Record<string, unknown> = {
          name: displayName.trim(),
          program: program.trim() || null,
          bio: bio.trim() || null,
          avatar_asset_id: avatar?.id ?? null,
        };
        if (Object.keys(cleaned).length > 0 || hasSocialCol) patch.social_links = cleaned;
        unwrap(await sb.from('contributors').update(patch as Partial<ContributorRow>).eq('id', contribQuery.data.id));
        void queryClient.invalidateQueries({ queryKey: ['my-contributor', userId] });
      }
      // Best-effort profile display_name sync (RLS may allow self update depending on policies)
      await sb.from('profiles').update({ display_name: displayName.trim() }).eq('id', userId);
      await refreshProfile();
      setProfileMsg({ tone: 'success', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ tone: 'error', text: errorText(err) ?? 'Could not save profile.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (pw.length < MIN_PASSWORD) {
      setPwMsg({ tone: 'error', text: `Use at least ${MIN_PASSWORD} characters.` });
      return;
    }
    if (pw !== pwConfirm) {
      setPwMsg({ tone: 'error', text: 'Passwords do not match.' });
      return;
    }
    setSavingPw(true);
    try {
      const { error } = await getSupabase().auth.updateUser({ password: pw });
      if (error) throw error;
      setPw('');
      setPwConfirm('');
      setPwMsg({ tone: 'success', text: 'Password updated.' });
    } catch (err) {
      setPwMsg({ tone: 'error', text: errorText(err) ?? 'Could not update password.' });
    } finally {
      setSavingPw(false);
    }
  }

  if (!profile) return <Skeleton className="h-64" />;

  return (
    <div className="flex flex-col gap-6">
      <CmsPageHeader title="My Profile" subtitle={`${profile.email} · ${roleLabels[profile.role]}`} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Public writer profile" />
          <form onSubmit={(e) => void saveProfile(e)} className="flex flex-col gap-4 p-5 pt-2">
            {profileMsg && <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>}
            {!contribQuery.data && !contribQuery.isPending && (
              <Alert tone="info">No public contributor byline is linked to your account yet. Ask an editor to link one in Staff → Contributors.</Alert>
            )}
            <div className="flex items-center gap-4">
              {avatar ? (
                <Img bucket={avatar.bucket} path={avatar.path} variants={avatar.variants} width={avatar.width} alt="" ratio="1/1" sizes="64px" rounded={false} className="size-16 shrink-0 rounded-full" />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded-full bg-green-soft font-serif text-[20px] font-bold text-green-700" aria-hidden>
                  {displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
              {contribQuery.data && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPickingAvatar(true)}>Choose photo</Button>
                  <label className="inline-flex cursor-pointer items-center rounded-full border border-line px-3 py-1.5 text-[13px] font-bold text-ink hover:border-lime">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file || !userId) return;
                        void uploadMediaImage(file, userId).then(setAvatar).catch((err) => setProfileMsg({ tone: 'error', text: errorText(err) ?? 'Upload failed.' }));
                      }}
                    />
                  </label>
                  {avatar && <Button size="sm" variant="ghost" onClick={() => setAvatar(null)}>Remove</Button>}
                </div>
              )}
            </div>
            <Field label="Display name" required>
              {({ id }) => <Input id={id} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />}
            </Field>
            {contribQuery.data && (
              <>
                <Field label="Program / year">
                  {({ id }) => <Input id={id} value={program} onChange={(e) => setProgram(e.target.value)} placeholder="e.g. BS Development Communication 3" />}
                </Field>
                <Field label="Short bio">
                  {({ id }) => <Textarea id={id} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />}
                </Field>
                <fieldset className="flex flex-col gap-3 rounded-[12px] border border-line p-4">
                  <legend className="px-1 text-meta font-semibold text-ink-muted">Social links (optional)</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(['website', 'x', 'facebook', 'instagram', 'linkedin'] as const).map((key) => (
                      <Field key={key} label={key === 'x' ? 'X (Twitter)' : key[0].toUpperCase() + key.slice(1)}>
                        {({ id }) => (
                          <Input
                            id={id}
                            type="url"
                            value={socials[key] ?? ''}
                            onChange={(e) => setSocials((s) => ({ ...s, [key]: e.target.value }))}
                            placeholder="https://…"
                          />
                        )}
                      </Field>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <Button type="submit" className="self-start" loading={savingProfile}>
              Save profile
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Change password" />
            <form onSubmit={(e) => void changePassword(e)} className="flex flex-col gap-4 p-5 pt-2">
              {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
              <Field label="New password" required hint={`At least ${MIN_PASSWORD} characters`}>
                {({ id, describedBy }) => <Input id={id} type="password" autoComplete="new-password" aria-describedby={describedBy} value={pw} onChange={(e) => setPw(e.target.value)} />}
              </Field>
              <Field label="Confirm new password" required>
                {({ id }) => <Input id={id} type="password" autoComplete="new-password" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} />}
              </Field>
              <Button type="submit" className="self-start" loading={savingPw} disabled={!pw || !pwConfirm}>
                Update password
              </Button>
            </form>
          </Card>
          <MfaSection />
        </div>
      </div>

      <MediaPickerDialog open={pickingAvatar} onClose={() => setPickingAvatar(false)} onPick={setAvatar} />
    </div>
  );
}
