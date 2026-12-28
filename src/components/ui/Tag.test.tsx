import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fixtureArticle } from '@/dev/fixtures';
import { ArticleView } from '@/features/public/article/ArticleView';
import { CategoryPill } from './Tag';

describe('CategoryPill', () => {
  it('puts the specific category first, heavy, then the section', () => {
    const { container } = render(<CategoryPill label="News · Environment" />);
    const [lead, rest] = container.querySelectorAll('span > span');
    expect(lead).toHaveTextContent('Environment');
    expect(lead).toHaveClass('font-black');
    expect(rest).toHaveTextContent('News');
  });

  it('shows a single label on its own', () => {
    const { container } = render(<CategoryPill label="Sports" />);
    expect(container.querySelectorAll('span > span')).toHaveLength(1);
    expect(screen.getByText('Sports')).toBeInTheDocument();
  });
});

describe('article byline chip', () => {
  it('reads "via names | Amaranth" and links each author to their profile', () => {
    render(
      <MemoryRouter>
        <ArticleView article={fixtureArticle} url="https://amaranth.example/a" related={[]} />
      </MemoryRouter>,
    );
    const via = screen.getByText('via');
    expect(via).toBeInTheDocument();
    expect(via.parentElement).toHaveTextContent('viaMaria Santos and Paolo Reyes | Amaranth');
    expect(screen.getAllByRole('link', { name: 'Maria Santos' })[0]).toHaveAttribute('href', '/author/maria-santos');
    expect(screen.getAllByRole('link', { name: 'Paolo Reyes' })[0]).toHaveAttribute('href', '/author/paolo-reyes');
  });
});
