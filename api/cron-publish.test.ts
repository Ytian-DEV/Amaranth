import { GET } from './cron-publish.js';

describe('/api/cron-publish', () => {
  const origEnv = { ...process.env };
  afterEach(() => {
    process.env = { ...origEnv };
    vi.unstubAllGlobals();
  });

  it('rejects requests without the matching CRON_SECRET', async () => {
    process.env.CRON_SECRET = 'top-secret';
    const r1 = await GET(new Request('https://site.test/api/cron-publish'));
    expect(r1.status).toBe(401);
    const r2 = await GET(new Request('https://site.test/api/cron-publish', { headers: { authorization: 'Bearer wrong' } }));
    expect(r2.status).toBe(401);
  });

  it('calls publish_due_articles_cron when authorized', async () => {
    process.env.CRON_SECRET = 'top-secret';
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service';
    const mockFetch = vi.fn(async () => new Response('2', { status: 200 }));
    vi.stubGlobal('fetch', mockFetch);

    const res = await GET(new Request('https://site.test/api/cron-publish', { headers: { authorization: 'Bearer top-secret' } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ published: 2 });
    expect(mockFetch).toHaveBeenCalledWith(
      'https://proj.supabase.co/rest/v1/rpc/publish_due_articles_cron',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
