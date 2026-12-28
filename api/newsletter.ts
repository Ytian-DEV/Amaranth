// POST /api/newsletter — confirms or unsubscribes a newsletter subscriber using their token.
import { readEnv } from './_lib/supabaseRest.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(request: Request) {
  const env = readEnv(request.url);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return json(501, { message: 'Newsletter isn’t set up yet.' });

  let body: { action?: unknown; token?: unknown };
  try {
    body = (await request.json()) as { action?: unknown; token?: unknown };
  } catch {
    return json(400, { message: 'Bad request.' });
  }

  const action = body.action;
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if ((action !== 'confirm' && action !== 'unsubscribe') || token.length < 16 || token.length > 200) {
    return json(400, { message: 'Invalid newsletter link.' });
  }

  const rpc = action === 'confirm' ? 'confirm_newsletter' : 'unsubscribe_newsletter';
  const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/${rpc}`, {
    method: 'POST',
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_token: token }),
  });
  const text = await res.text();
  if (!res.ok) return json(res.status >= 500 ? 502 : 400, { message: 'Could not update your subscription.' });
  const data = (text ? JSON.parse(text) : { ok: false }) as { ok?: boolean; email?: string };
  if (!data.ok) return json(404, { message: 'This link is invalid or has already expired.' });
  return json(200, { ok: true, email: data.email ?? null });
}

export function GET() {
  return json(405, { message: 'Use POST.' });
}
