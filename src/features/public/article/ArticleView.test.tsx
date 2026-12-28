import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fixtureArticle } from '@/dev/fixtures';
import { ArticleView } from './ArticleView';

describe('ArticleView correction notice', () => {
  it('hides the correction banner when no note is present', () => {
    render(
      <MemoryRouter>
        <ArticleView article={fixtureArticle} url="https://amaranth.example/a" related={[]} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('note', { name: /correction/i })).not.toBeInTheDocument();
  });

  it('renders a dated correction banner linking to the corrections policy when populated', () => {
    render(
      <MemoryRouter>
        <ArticleView
          article={{
            ...fixtureArticle,
            correctionNote: 'An earlier version misstated the budget figure as P2 million. It is P2.4 million.',
            correctionUpdatedAt: '2026-10-16T08:00:00+08:00',
          }}
          url="https://amaranth.example/a"
          related={[]}
        />
      </MemoryRouter>,
    );
    const note = screen.getByRole('note', { name: /correction/i });
    expect(note).toBeInTheDocument();
    expect(note).toHaveTextContent('P2.4 million');
    expect(note).toHaveTextContent('Oct 16, 2026');
    expect(screen.getByRole('link', { name: 'corrections policy' })).toHaveAttribute('href', '/editorial-policy#corrections');
  });
});
