// POST /api/notify — optional email notifications for authenticated staff via Resend.
// Falls back cleanly with { sent: false } when RESEND_API_KEY / MAIL_FROM are not configured.
import { readEnv } from './_lib/supabaseRest.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(request: Request) {
  const env = readEnv(request.url);
  if (!env) return json(501, { sent: false, message: 'Not configured.' });

  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return json(401, { sent: false, message: 'Unauthorized.' });

  const userRes = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
    headers: { apikey: env.anonKey, Authorization: auth },
  });
  if (!userRes.ok) return json(401, { sent: false, message: 'Unauthorized.' });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) return json(200, { sent: false, reason: 'mail_not_configured' });

  let body: { to?: unknown; subject?: unknown; text?: unknown };
  try {
    body = (await request.json()) as { to?: unknown; subject?: unknown; text?: unknown };
  } catch {
    return json(400, { sent: false, message: 'Bad request.' });
  }
  const to = typeof body.to === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.to) ? body.to : null;
  const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 180) : '';
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 5000) : '';
  if (!to || !subject || !text) return json(400, { sent: false, message: 'Missing email fields.' });

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  return json(res.ok ? 200 : 502, { sent: res.ok });
}

export function GET() {
  return json(405, { message: 'Use POST.' });
}
