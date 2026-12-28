import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageSwitcher } from '@/features/public/layout/LanguageSwitcher';
import { I18nProvider } from '@/lib/I18nProvider';
import { LOCALE_STORAGE_KEY } from '@/lib/i18nData';
import { useI18n } from '@/lib/useI18n';

function Probe() {
  const { locale, t } = useI18n();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="label">{t('submitStory')}</span>
      <LanguageSwitcher />
    </div>
  );
}

describe('i18n', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('defaults to English when used without a provider', () => {
    render(<Probe />);
    expect(screen.getByTestId('locale')).toHaveTextContent('en');
    expect(screen.getByTestId('label')).toHaveTextContent('Submit a Story');
  });

  it('switches between EN, FIL, and WAR, persisting to localStorage and <html lang>', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('label')).toHaveTextContent('Submit a Story');

    fireEvent.click(screen.getByRole('button', { name: 'Filipino' }));
    expect(screen.getByTestId('locale')).toHaveTextContent('fil');
    expect(screen.getByTestId('label')).toHaveTextContent('Magpasa ng Balita');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('fil');
    expect(document.documentElement.lang).toBe('tl');
    expect(screen.getByRole('button', { name: 'Filipino' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Waray' }));
    expect(screen.getByTestId('locale')).toHaveTextContent('war');
    expect(screen.getByTestId('label')).toHaveTextContent('Magpasa hin Sumat');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('war');
    expect(document.documentElement.lang).toBe('war');
  });

  it('restores stored locale on mount', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'war');
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('locale')).toHaveTextContent('war');
    expect(screen.getByTestId('label')).toHaveTextContent('Magpasa hin Sumat');
  });
});
