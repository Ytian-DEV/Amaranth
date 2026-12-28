import { ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';
import { Pill } from '@/components/ui/StatusPill';
import { errorText } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';
import { isAdmin } from './permissions';
import { useAuth } from './AuthProvider';

type TotpFactor = { id: string; friendly_name?: string; status: string };
type EnrollData = { id: string; qrCode: string; secret: string };

/** Two-factor authentication (TOTP) enrollment and management inside /admin/profile. */
export function MfaSection() {
  const { profile } = useAuth();
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [enrolling, setEnrolling] = useState<EnrollData | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().auth.mfa.listFactors();
    if (error) return;
    setFactors((data?.totp ?? []).filter((f) => f.status === 'verified'));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function startEnroll() {
    setBusy(true);
    setMsg(null);
    try {
      const { data, error } = await getSupabase().auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Amaranth Newsroom',
      });
      if (error || !data) throw error ?? new Error('Could not start MFA setup.');
      setEnrolling({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
      setCode('');
    } catch (err) {
      setMsg({ tone: 'error', text: errorText(err) ?? 'Could not start MFA setup.' });
    } finally {
      setBusy(false);
    }
  }

  async function verifyEnroll(e: FormEvent) {
    e.preventDefault();
    if (!enrolling || !/^\d{6}$/.test(code.trim())) return;
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await getSupabase().auth.mfa.challengeAndVerify({
        factorId: enrolling.id,
        code: code.trim(),
      });
      if (error) throw error;
      setEnrolling(null);
      setCode('');
      setMsg({ tone: 'success', text: 'Two-factor authentication is now enabled.' });
      await load();
    } catch (err) {
      setMsg({ tone: 'error', text: errorText(err) ?? 'Invalid code. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId: string) {
    if (!window.confirm('Disable two-factor authentication on this authenticator app?')) return;
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await getSupabase().auth.mfa.unenroll({ factorId });
      if (error) throw error;
      setMsg({ tone: 'success', text: 'Authenticator app removed.' });
      await load();
    } catch (err) {
      setMsg({ tone: 'error', text: errorText(err) ?? 'Could not remove authenticator.' });
    } finally {
      setBusy(false);
    }
  }

  const recommend = isAdmin(profile?.role) && factors.length === 0;

  return (
    <section aria-labelledby="mfa-heading" className="rounded-[12px] border border-line bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="mfa-heading" className="inline-flex items-center gap-2 font-serif text-headline-s text-ink">
          <ShieldCheck className="size-4 text-green-700" aria-hidden />
          Two-factor authentication (TOTP)
        </h2>
        <Pill tone={factors.length > 0 ? 'green' : 'neutral'}>{factors.length > 0 ? 'Enabled' : 'Off'}</Pill>
      </div>

      <div className="flex flex-col gap-4">
        {recommend && (
          <Alert tone="info">
            Recommended for <strong>Super admins</strong> and <strong>Executive Editors</strong>: add an authenticator app (Google Authenticator, 1Password, or Authy) to protect your account.
          </Alert>
        )}
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

        {factors.length > 0 && (
          <ul className="flex flex-col gap-2">
            {factors.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-3 py-2 text-[14px]">
                <span className="font-medium">{f.friendly_name || 'Authenticator app'}</span>
                <Button size="sm" variant="ghost" className="text-alert" disabled={busy} onClick={() => void removeFactor(f.id)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}

        {enrolling ? (
          <form onSubmit={(e) => void verifyEnroll(e)} className="flex flex-col gap-4 rounded-md border border-line bg-paper p-4">
            <p className="text-body-m text-ink">Scan this QR code with your authenticator app, then enter the 6-digit code.</p>
            <img src={enrolling.qrCode} alt="TOTP QR code" className="size-44 rounded-md border border-line bg-surface p-2" />
            <p className="break-all rounded bg-surface px-3 py-2 font-mono text-[12px] text-ink">
              Secret: {enrolling.secret}
            </p>
            <Field label="6-digit code" required>
              {({ id }) => (
                <Input
                  id={id}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                />
              )}
            </Field>
            <div className="flex gap-2">
              <Button type="submit" loading={busy} disabled={code.length !== 6}>
                Verify &amp; enable
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEnrolling(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" className="self-start" loading={busy} onClick={() => void startEnroll()}>
            {factors.length > 0 ? 'Add another authenticator' : 'Set up authenticator app'}
          </Button>
        )}
      </div>
    </section>
  );
}
