import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';
import { errorText } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';
import { AuthLayout } from './AuthLayout';
import { useAuth } from './AuthProvider';

/** Shown inside RequireStaff when a user with TOTP enabled is at AAL1 and must verify to reach AAL2. */
export function MfaChallenge({ onVerified }: { onVerified: () => void }) {
  const { signOut } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: listed, error: listErr } = await sb.auth.mfa.listFactors();
      if (listErr) throw listErr;
      const factor = listed?.totp?.find((f) => f.status === 'verified');
      if (!factor) throw new Error('No verified authenticator factor found.');
      const { error: verifyErr } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (verifyErr) throw verifyErr;
      onVerified();
    } catch (err) {
      setError(errorText(err) ?? 'Invalid verification code. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Two-factor check" intro="Enter the 6-digit code from your authenticator app to open the newsroom.">
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-5">
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Verification code" required>
          {({ id }) => (
            <Input
              id={id}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
            />
          )}
        </Field>
        <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6}>
          Verify and continue
        </Button>
        <button type="button" onClick={() => void signOut()} className="self-start text-button text-green-700 hover:underline">
          Sign out
        </button>
      </form>
    </AuthLayout>
  );
}
