import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fixtureArticle } from '@/dev/fixtures';
import { ArticleView } from './ArticleView';

describe('ReaderControls', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adjusts text size, toggles dark reading mode, and persists preferences', () => {
    const { container } = render(
      <MemoryRouter>
        <ArticleView article={fixtureArticle} url="https://amaranth.example/a" related={[]} />
      </MemoryRouter>,
    );
    const article = container.querySelector('article')!;
    expect(article).toHaveAttribute('data-reader-size', 'normal');
    expect(article).toHaveAttribute('data-reader-theme', 'light');

    const dec = screen.getByRole('button', { name: 'Decrease text size' });
    const inc = screen.getByRole('button', { name: 'Increase text size' });
    const theme = screen.getByRole('button', { name: 'Switch to dark reading mode' });

    expect(dec).toBeDisabled();
    fireEvent.click(inc);
    expect(article).toHaveAttribute('data-reader-size', 'large');
    fireEvent.click(inc);
    expect(article).toHaveAttribute('data-reader-size', 'xlarge');
    expect(inc).toBeDisabled();

    fireEvent.click(theme);
    expect(article).toHaveAttribute('data-reader-theme', 'dark');
    expect(screen.getByRole('button', { name: 'Switch to light reading mode' })).toHaveAttribute('aria-pressed', 'true');

    expect(JSON.parse(localStorage.getItem('amaranth:reader-prefs') ?? '{}')).toEqual({ size: 'xlarge', theme: 'dark' });
  });
});
