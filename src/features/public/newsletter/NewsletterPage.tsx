import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';
import { Turnstile } from '@/components/ui/Turnstile';
import { errorText } from '@/lib/errors';
import { getTurnstileToken } from '@/lib/turnstile';
import { PageHeader } from '../PageHeader';
import { usePageMeta } from '@/lib/usePageMeta';
import { env } from '@/lib/env';
import { breadcrumbJsonLd } from '../../../../api/_lib/seo.js';

type Reply = { id?: string | null; status?: string; requiresConfirmation?: boolean; message?: string };

export function NewsletterCard() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'sent' | 'error'; message?: string; needsConfirm?: boolean }>({ kind: 'idle' });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: 'sending' });
    try {
      const token = await getTurnstileToken();
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: 'newsletter',
          token,
          args: { p_email: email.trim(), p_name: name.trim() || null, p_website: website || null },
          files: [],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Reply;
      if (!res.ok) throw new Error(data.message ?? 'Couldn’t subscribe. Please try again.');
      setName('');
      setEmail('');
      setState({ kind: 'sent', needsConfirm: Boolean(data.requiresConfirmation) });
    } catch (err) {
      setState({ kind: 'error', message: errorText(err) ?? 'Couldn’t subscribe. Please try again.' });
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 rounded-[16px] border border-line bg-surface p-6 md:p-8" noValidate>
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-headline-m text-ink">Campus News Alerts</h2>
        <p className="text-body-m text-ink-muted">Get major VSU stories, breaking alerts, and curated digests straight to your inbox.</p>
      </div>
      {state.kind === 'sent' && (
        <Alert tone="success">
          {state.needsConfirm
            ? 'Almost done — check your inbox and click the confirmation link to activate your subscription.'
            : 'You’re subscribed to Amaranth Campus News Alerts.'}
        </Alert>
      )}
      {state.kind === 'error' && <Alert tone="error">{state.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" required>
          {({ id }) => (
            <Input
              id={id}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@vsu.edu.ph"
            />
          )}
        </Field>
        <Field label="Name" hint="Optional">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              autoComplete="name"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
      </div>
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      <Turnstile />
      <p className="text-meta font-normal text-ink-muted">
        We only use your email for Amaranth news alerts. Unsubscribe anytime. Read our{' '}
        <Link to="/privacy" className="font-semibold text-green-700 underline underline-offset-2">
          privacy notice
        </Link>
        .
      </p>
      <Button type="submit" className="self-start" loading={state.kind === 'sending'} disabled={!email.trim()}>
        Subscribe
      </Button>
    </form>
  );
}

/** /newsletter — Campus News Alerts signup page. */
export function NewsletterPage() {
  usePageMeta({
    title: 'Newsletter & News Alerts',
    description: 'Subscribe to Amaranth Campus News Alerts for major VSU stories and breaking updates.',
    path: '/newsletter',
    jsonLd: breadcrumbJsonLd(env.siteUrl, [
      { name: 'Amaranth', path: '/' },
      { name: 'Newsletter' },
    ]),
  });

  return (
    <div className="pb-16">
      <PageHeader title="Newsletter" intro="Stay informed with breaking campus news and curated stories from Amaranth." />
      <div className="container-page max-w-[720px] pt-10 md:pt-14">
        <NewsletterCard />
      </div>
    </div>
  );
}
