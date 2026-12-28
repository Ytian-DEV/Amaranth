import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { activeBreakingBanner } from '../settings';
import { BreakingBannerView } from './BreakingBanner';

describe('activeBreakingBanner', () => {
  it('returns active non-expired banners and hides disabled or expired ones', () => {
    const now = Date.parse('2026-12-29T00:00:00Z');
    expect(activeBreakingBanner({ enabled: false, text: 'Alert' }, now)).toBeNull();
    expect(activeBreakingBanner({ enabled: true, text: '   ' }, now)).toBeNull();
    expect(activeBreakingBanner({ enabled: true, text: 'Old', expiresAt: '2026-12-28T23:59:59Z' }, now)).toBeNull();

    const active = activeBreakingBanner(
      { id: 'b1', enabled: true, label: 'Campus Advisory', text: 'Classes suspended', href: '/article/suspension', expiresAt: '2026-12-29T12:00:00Z' },
      now,
    );
    expect(active?.label).toBe('Campus Advisory');
    expect(active?.href).toBe('/article/suspension');
  });

  it('strips unsafe javascript: URLs', () => {
    const active = activeBreakingBanner({ enabled: true, text: 'Alert', href: 'javascript:alert(1)' });
    expect(active?.href).toBeNull();
  });
});

describe('BreakingBannerView', () => {
  it('renders label, link, and dismiss button', () => {
    const onDismiss = vi.fn();
    render(
      <MemoryRouter>
        <BreakingBannerView
          banner={{ id: 'b1', enabled: true, label: 'Developing', text: 'Board releases statement', href: '/article/statement' }}
          onDismiss={onDismiss}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Breaking news' })).toBeInTheDocument();
    expect(screen.getByText('Developing')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Board releases statement' })).toHaveAttribute('href', '/article/statement');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss breaking news banner' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
