import { readFileSync } from 'node:fs';

describe('vercel.json CSP header', () => {
  it('enforces Content-Security-Policy with required directives', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    const allHeaders = config.headers.flatMap((h) => h.headers);
    const reportOnly = allHeaders.find((h) => h.key.toLowerCase() === 'content-security-policy-report-only');
    const enforcing = allHeaders.find((h) => h.key === 'Content-Security-Policy');

    expect(reportOnly).toBeUndefined();
    expect(enforcing).toBeDefined();
    expect(enforcing!.value).toContain("default-src 'self'");
    expect(enforcing!.value).toContain("object-src 'none'");
    expect(enforcing!.value).toContain("frame-ancestors 'self'");
    expect(enforcing!.value).toContain('https://challenges.cloudflare.com');
    expect(enforcing!.value).toContain('https://*.supabase.co');
  });
});
