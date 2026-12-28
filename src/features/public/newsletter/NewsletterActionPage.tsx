import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Spinner } from '@/components/ui/Feedback';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { useDocumentTitle } from '@/lib/useDocumentTitle';
import { PageHeader } from '../PageHeader';

/** /newsletter/confirm and /newsletter/unsubscribe */
export function NewsletterActionPage({ action }: { action: 'confirm' | 'unsubscribe' }) {
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const [state, setState] = useState<{ kind: 'loading' | 'ok' | 'error'; message?: string; email?: string }>({ kind: 'loading' });
  useDocumentTitle(action === 'confirm' ? 'Confirm subscription' : 'Unsubscribe');

  useEffect(() => {
    if (!token) {
      setState({ kind: 'error', message: 'Missing token. Please open the full link from your email.' });
      return;
    }
    let alive = true;
    void fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, token }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; email?: string; message?: string };
        if (!alive) return;
        if (!res.ok || !data.ok) {
          setState({ kind: 'error', message: data.message ?? 'This link is invalid or has already expired.' });
        } else {
          setState({ kind: 'ok', email: data.email });
        }
      })
      .catch(() => {
        if (alive) setState({ kind: 'error', message: 'Could not reach the server. Please try again.' });
      });
    return () => {
      alive = false;
    };
  }, [action, token]);

  const title = action === 'confirm' ? 'Confirm subscription' : 'Unsubscribe';

  return (
    <div className="pb-16">
      <PageHeader title={title} intro="Manage your Amaranth Campus News Alerts subscription." />
      <div className="container-page flex max-w-[640px] flex-col gap-5 pt-10 md:pt-14">
        {state.kind === 'loading' && <Spinner label="Updating your subscription" />}
        {state.kind === 'ok' && (
          <Alert tone="success">
            {action === 'confirm'
              ? `Your subscription${state.email ? ` (${state.email})` : ''} is now active.`
              : `You have been unsubscribed${state.email ? ` (${state.email})` : ''}.`}
          </Alert>
        )}
        {state.kind === 'error' && <Alert tone="error">{state.message}</Alert>}
        <div>
          <Link to="/" className={buttonClasses('outline')}>
            Back to front page
          </Link>
        </div>
      </div>
    </div>
  );
}
