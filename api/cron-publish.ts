// /api/cron-publish — Vercel Cron fallback that flips due scheduled articles to published.
// Secured with CRON_SECRET Bearer header (Vercel injects this automatically for configured crons).
import { readEnv } from './_lib/supabaseRest.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function run(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  if (!secret || auth !== `Bearer ${secret}`) {
    return json(401, { message: 'Unauthorized.' });
  }

  const env = readEnv(request.url);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return json(501, { message: 'Not configured.' });

  const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/publish_due_articles_cron`, {
    method: 'POST',
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' },
    body: '{}',
  });
  const text = await res.text();
  if (!res.ok) return json(502, { message: 'Could not publish due articles.' });
  return json(200, { published: text ? JSON.parse(text) : 0 });
}

export function GET(request: Request) {
  return run(request);
}

export function POST(request: Request) {
  return run(request);
}
