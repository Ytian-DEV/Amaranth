import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthorView } from './AuthorView';
import { cleanAuthorSocials, safeExternalHref } from './authorData';

describe('safeExternalHref', () => {
  it('allows http/https and prepends https for bare domains while blocking unsafe schemes', () => {
    expect(safeExternalHref('https://example.com/jane')).toBe('https://example.com/jane');
    expect(safeExternalHref('example.com')).toBe('https://example.com/');
    expect(safeExternalHref('javascript:alert(1)')).toBeNull();
    expect(safeExternalHref('data:text/html,<h1>x</h1>')).toBeNull();
    expect(safeExternalHref('')).toBeNull();
  });

  it('filters invalid social links cleanly', () => {
    const out = cleanAuthorSocials({ website: 'https://jane.dev', x: 'javascript:alert(1)', facebook: 'https://facebook.com/jane' });
    expect(out.map((s) => s.label)).toEqual(['Website', 'Facebook']);
  });
});

describe('AuthorView', () => {
  it('renders author profile, safe social links, and stories', () => {
    render(
      <MemoryRouter>
        <AuthorView
          author={{
            id: '1',
            slug: 'jane-doe',
            name: 'Jane Doe',
            position: 'News Editor',
            program: 'BS Development Communication 3',
            bio: 'Covers campus governance and science.',
            avatar: null,
            socialLinks: { website: 'https://jane.dev', x: 'javascript:alert(1)' },
          }}
          items={[
            {
              id: 'a1',
              slug: 'campus-story',
              title: 'New Library Hours',
              label: 'News',
              excerpt: 'Extended hours during finals week.',
              publishedAt: '2026-10-15T00:00:00Z',
            },
          ]}
          total={1}
          page={1}
          pageCount={1}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Jane Doe' })).toBeInTheDocument();
    expect(screen.getByText('News Editor')).toBeInTheDocument();
    expect(screen.getByText('1 story')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Website' })).toHaveAttribute('href', 'https://jane.dev/');
    expect(screen.queryByRole('link', { name: 'X' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'New Library Hours' })[0]).toHaveAttribute('href', '/article/campus-story');
  });
});
