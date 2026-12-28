import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fixtureSection } from '@/dev/fixtures';
import { skFixture } from '@/dev/skFixtures';
import { latestResults, shortEventLabel } from '@/features/public/salingkusog/hub';
import { SportsLanding } from './SportsLanding';

const hub = { factions: skFixture.factions, sports: skFixture.sports, events: skFixture.events, venues: skFixture.venues, logos: [], matches: skFixture.matches };
const sk = {
  edition: skFixture.edition,
  hub,
  table: skFixture.medalTable,
  phase: { kind: 'during', day: 4, of: 6 } as const,
  spotlight: { award: skFixture.awards.find((a) => a.id === 'aw2')!, athlete: skFixture.athletes[1], photo: null },
};
const renderLanding = (props: Partial<Parameters<typeof SportsLanding>[0]> = {}) =>
  render(
    <MemoryRouter>
      <SportsLanding categories={[{ slug: 'basketball', name: 'Basketball' }]} items={fixtureSection.items} hasMore sk={sk} {...props} />
    </MemoryRouter>,
  );

it('results strip helpers', () => {
  expect(latestResults(skFixture.matches).map((m) => m.id)).toEqual(['m2', 'm8', 'm9', 'm1', 'm5']);
  expect(shortEventLabel('Volleyball', { name: 'Women', division: 'women' })).toBe('Volleyball W');
  expect(shortEventLabel('Athletics', { name: '100m Dash · Women', division: 'women' })).toBe('100m Dash · Women');
});

describe('SportsLanding', () => {
  it('shows results, the Salingkusog block, latest stories and the spotlight', () => {
    renderLanding();
    const strip = screen.getByRole('region', { name: 'Latest Salingkusog results' });
    expect(within(strip).getAllByRole('link')[0]).toHaveAttribute('href', '/salingkusog/match/m2');
    expect(within(strip).getAllByRole('link')[0]).toHaveTextContent(/Basketball M\s*Live/);
    const block = screen.getByRole('complementary', { name: 'Salingkusog 2026' });
    expect(within(block).getAllByRole('listitem')).toHaveLength(4);
    expect(within(block).getByRole('link', { name: /Open the Salingkusog hub/ })).toHaveAttribute('href', '/salingkusog');
    expect(screen.getByRole('link', { name: 'Salingkusog 2026' })).toHaveAttribute('href', '/salingkusog');
    expect(screen.getByRole('link', { name: 'Basketball' })).toHaveAttribute('href', '/sports?category=basketball');
    expect(screen.getByRole('heading', { name: fixtureSection.items[0].title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Latest in Sports' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '“I ran for my block.”' })).toBeInTheDocument();
  });

  it('works without a Salingkusog edition', () => {
    renderLanding({ sk: null, hasMore: false });
    expect(screen.queryByRole('region', { name: 'Latest Salingkusog results' })).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: fixtureSection.items[0].title })).toBeInTheDocument();
  });

  it('renders the hero heading, quick Salingkusog links, and faction crest rail', () => {
    renderLanding();
    expect(screen.getByRole('heading', { level: 1, name: /All Sports News/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Schedule' })).toHaveAttribute('href', '/salingkusog/schedule');
    expect(screen.getByRole('link', { name: 'Medal Tally' })).toHaveAttribute('href', '/salingkusog');
    expect(screen.getByRole('link', { name: 'Winners' })).toHaveAttribute('href', '/salingkusog/winners');
    const factionsNav = screen.getByRole('navigation', { name: 'Salingkusog factions' });
    expect(within(factionsNav).getByRole('link', { name: 'Primordial Tiamat' })).toHaveAttribute(
      'href',
      '/salingkusog/factions/primordial-tiamat',
    );
  });

  it('docks 3 quick stories in the hero without duplicating lead or Latest in Sports when 7+ items exist', () => {
    renderLanding();
    const hero = screen.getByRole('region', { name: 'Sports highlight' });
    for (const item of fixtureSection.items.slice(1, 4)) {
      expect(within(hero).getByRole('link', { name: item.title })).toBeInTheDocument();
    }
    const latestSection = screen.getByRole('region', { name: 'Latest in Sports' });
    for (const item of fixtureSection.items.slice(4, 7)) {
      expect(within(latestSection).getAllByRole('link', { name: item.title }).length).toBeGreaterThan(0);
    }
    for (const item of fixtureSection.items.slice(1, 4)) {
      expect(within(latestSection).queryByRole('link', { name: item.title })).not.toBeInTheDocument();
    }
  });

  it('omits the docked hero strip when fewer than 7 stories are provided', () => {
    const shortItems = fixtureSection.items.slice(0, 4);
    renderLanding({ items: shortItems });
    const hero = screen.getByRole('region', { name: 'Sports highlight' });
    expect(within(hero).getByRole('heading', { name: shortItems[0].title })).toBeInTheDocument();
    expect(within(hero).queryByRole('link', { name: shortItems[1].title })).not.toBeInTheDocument();
    const latestSection = screen.getByRole('region', { name: 'Latest in Sports' });
    expect(within(latestSection).getAllByRole('link', { name: shortItems[1].title }).length).toBeGreaterThan(0);
  });

  it('renders an empty state cleanly when there are no stories', () => {
    renderLanding({ items: [], hasMore: false });
    expect(screen.getByText('Sports stories will show up here.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Latest in Sports' })).not.toBeInTheDocument();
  });
});
