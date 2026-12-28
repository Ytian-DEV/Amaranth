import { sanitizeArticleHtml } from './sanitize';

describe('sanitizeArticleHtml', () => {
  it('removes scripts, handlers and inline styles', () => {
    const out = sanitizeArticleHtml('<p style="color:red" onclick="x()">Hi<script>alert(1)</script></p>');
    expect(out).toBe('<p>Hi</p>');
  });

  it('keeps known embeds and drops unknown iframes', () => {
    const ok = sanitizeArticleHtml('<iframe src="https://www.youtube.com/embed/abc"></iframe>');
    const bad = sanitizeArticleHtml('<iframe src="https://evil.example/x"></iframe>');
    expect(ok).toContain('youtube.com/embed/abc');
    expect(bad).toBe('');
  });

  it('opens external links in a new tab safely', () => {
    const out = sanitizeArticleHtml('<a href="https://example.com">x</a>');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('target="_blank"');
  });

  it('blocks javascript: URLs', () => {
    expect(sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
  });

  it('preserves editorial figures, credits, pull quotes, callouts, and tables', () => {
    const figure = sanitizeArticleHtml('<figure><img src="https://example.com/p.webp" alt="Campus" /><figcaption><span>Opening ceremony.</span> <cite data-credit="">Photo by Ana / Amaranth</cite></figcaption></figure>');
    expect(figure).toContain('<figure>');
    expect(figure).toContain('<figcaption>');
    expect(figure).toContain('data-credit');
    expect(figure).toContain('Photo by Ana / Amaranth');

    const quote = sanitizeArticleHtml('<figure data-pullquote=""><blockquote><p>Truth endures.</p></blockquote><figcaption>— Editor</figcaption></figure>');
    expect(quote).toContain('data-pullquote');
    expect(quote).toContain('Truth endures.');

    const callout = sanitizeArticleHtml('<aside data-callout="factbox"><p>Key fact</p></aside>');
    expect(callout).toContain('data-callout="factbox"');

    const table = sanitizeArticleHtml('<table><thead><tr><th colspan="2">Summary</th></tr></thead><tbody><tr><td>A</td><td>1</td></tr></tbody></table>');
    expect(table).toContain('colspan="2"');
  });
});
