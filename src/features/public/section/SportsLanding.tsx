import { ArrowRight, Calendar, Newspaper, PenLine, Archive, Plus, Radio, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Img } from '@/components/ui/Img';
import { SectionHeader, StoryCard, StoryCompact } from '@/components/story/Story';
import { articlePath, storyMeta, type StoryItem } from '@/components/story/types';
import type { MediaAssetRow, SkAthleteRow, SkAwardRow, SkEditionRow, SkMatchRow, SkMedalTableRow } from '@/lib/database.types';
import { cn } from '@/lib/cn';
import { publicUrl, srcSet } from '@/lib/media';
import { dateSpan, latestResults, phasePill, resultsProgress, shortEventLabel, standingsDay, whenLabel, type HubPhase } from '@/features/public/salingkusog/hub';
import { SalingkusogMark } from '@/features/public/salingkusog/SalingkusogHeader';
import { FactionBadge, LiveDot, MedalChip } from '@/features/public/salingkusog/SkBits';
import { formatResult, rankEntries } from '@/lib/skContests';
import type { HubData } from '@/features/public/salingkusog/skData';

export type SportsSalingkusog = {
  edition: SkEditionRow;
  hub: HubData;
  table: SkMedalTableRow[];
  phase: HubPhase;
  spotlight: { award: SkAwardRow; athlete: SkAthleteRow; photo: MediaAssetRow | null } | null;
};

function HeroLeadCard({ lead }: { lead: StoryItem | undefined }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = lead?.image ? publicUrl(lead.image.bucket, lead.image.path) : undefined;
  const showPhoto = Boolean(src && !imgFailed);

  if (!lead) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-[20px] border border-dashed border-on-dark/20 bg-green-900/50 px-6 py-12 text-center text-body-m text-on-dark-muted sm:min-h-[380px]">
        Sports stories will show up here.
      </div>
    );
  }

  return (
    <article className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-[20px] border border-on-dark/12 bg-green-900 p-5 shadow-raised sm:min-h-[400px] sm:p-7">
      {showPhoto && src ? (
        <img
          src={src}
          srcSet={lead.image ? srcSet(lead.image) : undefined}
          sizes="(min-width: 1024px) 520px, 100vw"
          alt={lead.image?.alt ?? ''}
          loading="eager"
          decoding="sync"
          {...{ fetchpriority: 'high' }}
          onError={() => setImgFailed(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="absolute inset-0 overflow-hidden bg-gradient-to-br from-green-700 via-green-900 to-night"
          aria-hidden
        >
          <svg
            viewBox="0 0 600 420"
            fill="none"
            className="absolute inset-0 size-full text-lime/10"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle cx="470" cy="120" r="145" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="470" cy="120" r="78" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
            <path d="M-40 360 C 140 240, 340 260, 620 90" stroke="currentColor" strokeWidth="1.5" />
            <path d="M-40 400 C 170 290, 370 300, 640 150" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/75 to-night/15" aria-hidden />
      <div className="relative z-10 flex flex-col gap-2.5">
        <p className="text-kicker uppercase text-lime">{lead.label}</p>
        <h2 className="font-serif text-[24px] font-extrabold leading-[1.12] tracking-[-0.02em] text-on-dark transition-colors group-hover:text-lime sm:text-[30px] lg:text-[34px]">
          <Link to={articlePath(lead.slug)} className="after:absolute after:inset-0">
            {lead.title}
          </Link>
        </h2>
        {lead.excerpt && <p className="line-clamp-2 hidden text-body-m text-on-dark-muted sm:block">{lead.excerpt}</p>}
        <p className="text-meta text-on-dark-muted">{storyMeta(lead)}</p>
      </div>
    </article>
  );
}

function HeroSpotlightMini({ sk }: { sk: SportsSalingkusog }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  if (sk.spotlight) {
    const { athlete, photo } = sk.spotlight;
    const faction = sk.hub.factions.find((f) => f.id === athlete.faction_id);
    const photoUrl = photo ? publicUrl(photo.bucket, photo.path) : undefined;
    return (
      <a
        href="#spotlight"
        className="flex items-center gap-3 rounded-[14px] border border-on-dark/10 bg-night-2/80 p-3.5 transition-colors hover:border-lime/40"
      >
        {photoUrl && !photoFailed ? (
          <img
            src={photoUrl}
            srcSet={photo ? srcSet(photo) : undefined}
            sizes="44px"
            alt={athlete.name}
            onError={() => setPhotoFailed(true)}
            className="size-11 shrink-0 rounded-full object-cover ring-2 ring-lime/40"
          />
        ) : (
          <FactionBadge faction={faction} logos={sk.hub.logos} theme="dark" showName={false} size={40} className="shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-lime">Athlete spotlight</p>
          <p className="truncate font-serif text-[14px] font-bold text-on-dark">{athlete.name}</p>
          <p className="truncate text-meta text-on-dark-muted">{athlete.program ?? faction?.name ?? ''}</p>
        </div>
      </a>
    );
  }

  const leaderRow = sk.table[0];
  if (!leaderRow) return null;
  const leaderFaction = sk.hub.factions.find((f) => f.id === leaderRow.faction_id);
  return (
    <Link
      to="/salingkusog"
      className="flex items-center justify-between gap-3 rounded-[14px] border border-on-dark/10 bg-night-2/80 p-3.5 transition-colors hover:border-lime/40"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-lime">Overall leader</p>
        <div className="mt-1">
          <FactionBadge faction={leaderFaction} logos={sk.hub.logos} theme="dark" nameClassName="text-[13px] font-bold" />
        </div>
      </div>
      <span className="shrink-0 font-serif text-[18px] font-extrabold tabular-nums text-lime">{leaderRow.points} pts</span>
    </Link>
  );
}

function SportsHero({
  categories,
  lead,
  briefs,
  sk,
}: {
  categories: { slug: string; name: string }[];
  lead: StoryItem | undefined;
  briefs: StoryItem[];
  sk: SportsSalingkusog | null;
}) {
  const [backdropFailed, setBackdropFailed] = useState(false);
  const backdropSrc = lead?.image ? publicUrl(lead.image.bucket, lead.image.path) : undefined;
  const liveCount = sk ? sk.hub.matches.filter((m) => m.status === 'live').length : 0;
  const progress = sk ? resultsProgress(sk.hub.matches) : null;

  const phaseValue = sk
    ? sk.phase.kind === 'during'
      ? String(sk.phase.day).padStart(2, '0')
      : sk.phase.kind === 'after'
        ? 'END'
        : String(sk.phase.startsIn).padStart(2, '0')
    : '';
  const phaseSub = sk
    ? sk.phase.kind === 'during'
      ? `of ${sk.phase.of} days`
      : sk.phase.kind === 'after'
        ? 'Final'
        : 'Days'
    : '';

  return (
    <section aria-label="Sports highlight" className="relative isolate overflow-hidden bg-night text-on-dark">
      {/* Atmospheric layered stadium backdrop */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(60% 70% at 18% 20%, color-mix(in srgb, var(--color-green-700) 45%, transparent), transparent 70%), radial-gradient(50% 60% at 85% 25%, color-mix(in srgb, var(--color-lime) 10%, transparent), transparent 65%)',
        }}
        aria-hidden
      />
      {backdropSrc && !backdropFailed && (
        <img
          src={backdropSrc}
          alt=""
          onError={() => setBackdropFailed(true)}
          className="pointer-events-none absolute inset-0 -z-10 size-full scale-105 object-cover opacity-15 blur-2xl"
          aria-hidden
        />
      )}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-night/60 via-night/80 to-night" aria-hidden />

      <div className="container-page pb-8 pt-8 md:pb-10 md:pt-12">
        <div
          className={cn(
            'grid gap-7 lg:items-center',
            sk
              ? 'lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,248px)] xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,248px)_auto]'
              : 'lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-8',
          )}
        >
          {/* Left column: Display headline, quick links, category filters */}
          <div className="flex min-w-0 flex-col">
            {liveCount > 0 ? (
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-alert/40 bg-alert/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.09em] text-on-dark">
                <LiveDot />
                {liveCount} Live Now
              </p>
            ) : (
              <p className="text-kicker uppercase text-lime">{sk ? `${sk.edition.title} · Special Coverage` : 'Amaranth Sports Desk'}</p>
            )}

            <h1 className="mt-3 font-serif text-[46px] font-black uppercase leading-[0.94] tracking-[-0.03em] text-on-dark sm:text-[54px] lg:text-[62px]">
              <span className="block">All</span>{' '}
              <span className="block text-lime">Sports</span>{' '}
              <span className="block">News</span>
            </h1>

            {/* Quick-action icon row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-semibold text-on-dark-muted">
              {sk ? (
                <>
                  <Link to="/salingkusog/schedule" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <Calendar className="size-3.5 text-lime" aria-hidden />
                    Schedule
                  </Link>
                  <Link to="/salingkusog" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <Radio className="size-3.5 text-lime" aria-hidden />
                    Medal Tally
                  </Link>
                  <Link to="/salingkusog/winners" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <Trophy className="size-3.5 text-lime" aria-hidden />
                    Winners
                  </Link>
                </>
              ) : (
                <>
                  <a href="#sports-latest" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <Newspaper className="size-3.5 text-lime" aria-hidden />
                    Latest
                  </a>
                  <Link to="/archives" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <Archive className="size-3.5 text-lime" aria-hidden />
                    Archives
                  </Link>
                  <Link to="/submit" className="inline-flex items-center gap-1.5 transition-colors hover:text-lime">
                    <PenLine className="size-3.5 text-lime" aria-hidden />
                    Submit
                  </Link>
                </>
              )}
            </div>

            {/* Category filter pills */}
            <nav aria-label="Sports categories" className="mt-5">
              <ul data-scroll-x className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
                <li className="shrink-0">
                  <Link
                    to="/sports"
                    aria-current="page"
                    className="inline-flex h-9 items-center rounded-full bg-lime px-4 text-[13px] font-bold text-green-900 transition-colors hover:bg-lime/90"
                  >
                    All Sports
                  </Link>
                </li>
                {sk && (
                  <li className="shrink-0">
                    <Link
                      to="/salingkusog"
                      className="inline-flex h-9 items-center rounded-full border border-lime/45 bg-green-900 px-4 text-[13px] font-semibold text-lime transition-colors hover:bg-lime hover:text-green-900"
                    >
                      {sk.edition.title}
                    </Link>
                  </li>
                )}
                {categories.map((c) => (
                  <li key={c.slug} className="shrink-0">
                    <Link
                      to={`/sports?category=${encodeURIComponent(c.slug)}`}
                      className="inline-flex h-9 items-center rounded-full border border-on-dark/15 bg-on-dark/5 px-4 text-[13px] font-semibold text-on-dark transition-colors hover:border-lime hover:text-lime"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Center column: Lead story visual showcase */}
          <div className="min-w-0">
            <HeroLeadCard lead={lead} />
          </div>

          {/* Right column: Salingkusog matchday telemetry, mini-spotlight, big stat */}
          {sk && (
            <div className="flex min-w-0 flex-col gap-3.5">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.09em] text-on-dark-muted">
                  {dateSpan(sk.edition.starts_on, sk.edition.ends_on)}
                </p>
                <div className="grid grid-cols-3 divide-x divide-on-dark/12 rounded-[14px] border border-on-dark/10 bg-night-2/80 py-3 text-center">
                  <div className="px-2">
                    <p className="font-serif text-[20px] font-extrabold leading-none tabular-nums text-on-dark">{phaseValue}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.08em] text-on-dark-muted">{phaseSub}</p>
                  </div>
                  <div className="px-2">
                    <p className={cn('font-serif text-[20px] font-extrabold leading-none tabular-nums', liveCount > 0 ? 'text-lime' : 'text-on-dark')}>
                      {String(liveCount).padStart(2, '0')}
                    </p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.08em] text-on-dark-muted">Live</p>
                  </div>
                  <div className="px-2">
                    <p className="font-serif text-[20px] font-extrabold leading-none tabular-nums text-on-dark">
                      {String(sk.hub.sports.length).padStart(2, '0')}
                    </p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.08em] text-on-dark-muted">Sports</p>
                  </div>
                </div>
              </div>

              <HeroSpotlightMini sk={sk} />

              {progress && (
                <div className="rounded-[14px] border border-on-dark/10 bg-night-2/80 p-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-serif text-[44px] font-black leading-none tabular-nums text-on-dark">
                      {progress.done > 0 ? progress.done : sk.hub.matches.length}
                    </span>
                    <span className="h-1.5 w-8 rounded-full bg-lime" aria-hidden />
                  </div>
                  <p className="mt-1.5 text-meta text-on-dark-muted">
                    {progress.done > 0 ? `of ${progress.total} matches completed` : 'Matches on the schedule'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Far-right vertical faction crest rail */}
          {sk && sk.hub.factions.length > 0 && (
            <nav
              aria-label="Salingkusog factions"
              className="hidden flex-col items-center gap-2.5 rounded-full border border-on-dark/12 bg-night-2/85 px-2 py-3 xl:flex"
            >
              {sk.hub.factions.map((f) => (
                <Link
                  key={f.id}
                  to={`/salingkusog/factions/${f.slug}`}
                  aria-label={f.name}
                  title={f.name}
                  className="rounded-full ring-2 ring-transparent transition hover:ring-lime"
                >
                  <FactionBadge faction={f} logos={sk.hub.logos} showName={false} className="[&>span:first-child]:rounded-full" />
                </Link>
              ))}
              <Link
                to="/salingkusog/factions"
                aria-label="All factions"
                title="All factions"
                className="grid size-8 place-items-center rounded-full border border-on-dark/15 text-on-dark-muted transition-colors hover:border-lime hover:text-lime"
              >
                <Plus className="size-4" aria-hidden />
              </Link>
            </nav>
          )}
        </div>
      </div>

      {/* Docked 3-card quick-story strip */}
      {briefs.length > 0 && (
        <div className="container-page pb-8 md:pb-10">
          <ul className="grid gap-3 md:grid-cols-3">
            {briefs.map((s, idx) => {
              const hasThumb = Boolean(s.image && publicUrl(s.image.bucket, s.image.path));
              return (
                <li
                  key={s.id}
                  className="group relative flex items-center justify-between gap-3.5 rounded-[14px] border border-on-dark/10 bg-night-2/90 p-3.5 transition-colors hover:border-lime/50 hover:bg-green-900"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="truncate text-[10px] font-bold uppercase tracking-[0.09em] text-lime">{s.categoryName ?? s.label}</p>
                    <Link
                      to={articlePath(s.slug)}
                      className="line-clamp-2 font-serif text-[14px] font-bold leading-snug text-on-dark transition-colors after:absolute after:inset-0 group-hover:text-lime"
                    >
                      {s.title}
                    </Link>
                    <span className="mt-0.5 text-[12px] font-semibold text-on-dark-muted" aria-hidden>
                      Read more →
                    </span>
                  </div>
                  {hasThumb ? (
                    <Img {...s.image} ratio="1/1" sizes="72px" className="size-[72px] shrink-0 rounded-[10px] bg-green-800" />
                  ) : (
                    <span
                      className="grid size-[72px] shrink-0 place-items-center rounded-[10px] border border-on-dark/10 bg-green-900/90 font-serif text-[22px] font-black italic text-lime/80"
                      aria-hidden
                    >
                      {String(idx + 2).padStart(2, '0')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Faction color hairline */}
      {sk && sk.hub.factions.length > 0 && (
        <div className="flex h-1" aria-hidden>
          {sk.hub.factions.map((f) => (
            <span key={f.id} className="flex-1" style={{ backgroundColor: f.color }} />
          ))}
        </div>
      )}
    </section>
  );
}

function ResultCard({ match, hub }: { match: SkMatchRow; hub: HubData }) {
  const event = hub.events.find((e) => e.id === match.event_id);
  const sport = hub.sports.find((s) => s.id === event?.sport_id);
  const side = (id: string | null) => hub.factions.find((f) => f.id === id);
  const live = match.status === 'live';
  const eventLabel = event && sport ? shortEventLabel(sport.name, event) : '';

  const cardClass = cn(
    'flex h-full flex-col justify-between gap-3 rounded-[14px] border p-4 text-on-dark transition-colors',
    live
      ? 'border-lime bg-green-800 ring-1 ring-lime/35 hover:bg-green-700'
      : 'border-on-dark/10 bg-night/75 hover:border-lime/45 hover:bg-green-800/85',
  );

  if (match.is_contest && event && sport) {
    const top = rankEntries(event, (hub.entries ?? []).filter((e) => e.match_id === match.id)).slice(0, 2);
    return (
      <Link to={`/salingkusog/sports/${sport.slug}?event=${event.slug}`} className={cardClass}>
        <span className="flex items-center justify-between gap-2 text-[12px]">
          <span className="truncate font-semibold">{eventLabel}</span>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.9px]',
              live ? 'bg-lime text-green-900' : 'bg-on-dark/10 text-on-dark-muted',
            )}
          >
            {live && <LiveDot />}
            {live ? 'Live' : 'Final'}
          </span>
        </span>
        <span className="flex flex-col gap-2 py-1">
          {top.map((e) => (
            <span key={e.id} className="flex items-center justify-between gap-2">
              <FactionBadge
                faction={side(e.faction_id)}
                logos={hub.logos}
                theme="dark"
                className="min-w-0 [&>span:first-child]:size-6 [&>span:first-child]:text-[9px]"
                nameClassName={cn('text-[12px]', e.rank === 1 ? 'font-bold' : 'font-medium')}
              />
              <span className="shrink-0 text-[12px] font-semibold tabular-nums text-lime">
                {event.format === 'judged' ? (e.rank === 1 ? 'Winner' : '2nd') : formatResult(e.result, event.result_unit)}
              </span>
            </span>
          ))}
        </span>
        <span className="border-t border-on-dark/10 pt-2.5 text-center text-[12px] text-on-dark-muted">
          {[match.round, whenLabel(match.scheduled_at)].filter(Boolean).join(' · ')}
        </span>
      </Link>
    );
  }

  const factionA = side(match.side_a_id);
  const factionB = side(match.side_b_id);
  const footerText =
    live && match.live_note
      ? match.live_note
      : [match.round, whenLabel(match.scheduled_at)].filter(Boolean).join(' · ');

  return (
    <Link to={`/salingkusog/match/${match.id}`} className={cardClass}>
      <span className="flex items-center justify-between gap-2 text-[12px]">
        <span className="truncate font-semibold">{eventLabel}</span>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.9px]',
            live ? 'bg-lime text-green-900' : 'bg-on-dark/10 text-on-dark-muted',
          )}
        >
          {live && <LiveDot />}
          {live ? 'Live' : 'Final'}
        </span>
      </span>

      <span className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2">
        <span className="flex min-w-0 flex-col items-center gap-1.5 text-center">
          <FactionBadge faction={factionA} logos={hub.logos} theme="dark" showName={false} size={32} />
          <span
            className={cn(
              'line-clamp-2 text-[12px] leading-tight',
              match.winner_side === 'a' ? 'font-bold text-on-dark' : match.winner_side ? 'font-medium text-on-dark-muted' : 'font-semibold text-on-dark',
            )}
          >
            {factionA?.name ?? 'TBD'}
          </span>
        </span>

        <span className="shrink-0 font-serif text-[20px] font-extrabold tabular-nums text-on-dark">
          {match.score_a ?? '—'} : {match.score_b ?? '—'}
        </span>

        <span className="flex min-w-0 flex-col items-center gap-1.5 text-center">
          <FactionBadge faction={factionB} logos={hub.logos} theme="dark" showName={false} size={32} />
          <span
            className={cn(
              'line-clamp-2 text-[12px] leading-tight',
              match.winner_side === 'b' ? 'font-bold text-on-dark' : match.winner_side ? 'font-medium text-on-dark-muted' : 'font-semibold text-on-dark',
            )}
          >
            {factionB?.name ?? 'TBD'}
          </span>
        </span>
      </span>

      <span className="border-t border-on-dark/10 pt-2.5 text-center text-[12px] text-on-dark-muted">
        {footerText}
      </span>
    </Link>
  );
}

function ResultsSection({ sk }: { sk: SportsSalingkusog }) {
  const games = latestResults(sk.hub.matches);
  if (!games.length) return null;
  const liveCount = sk.hub.matches.filter((m) => m.status === 'live').length;

  return (
    <section aria-label="Latest Salingkusog results" className="border-b border-on-dark/10 bg-green-900 text-on-dark">
      <div className="container-page py-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-6 w-1.5 shrink-0 rounded-[2px] bg-lime" aria-hidden />
            <h2 className="font-serif text-[20px] font-extrabold uppercase tracking-[0.01em] md:text-[24px]">Latest results</h2>
            <span className="rounded-full border border-on-dark/15 bg-night/50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-lime">
              {phasePill(sk.phase)}
            </span>
          </div>
          {liveCount > 0 && (
            <p className="inline-flex items-center gap-2 text-meta font-semibold text-on-dark-muted">
              <LiveDot />
              {liveCount} {liveCount === 1 ? 'match' : 'matches'} live
            </p>
          )}
        </div>

        <ul className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((m) => (
            <li key={m.id}>
              <ResultCard match={m} hub={sk.hub} />
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end">
          <Link to="/salingkusog/schedule" className="inline-flex items-center gap-1.5 text-button text-lime hover:underline">
            Full schedule &amp; results <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function StandingsBlock({ sk }: { sk: SportsSalingkusog }) {
  const day = standingsDay(sk.phase);
  return (
    <div className="container-page pb-12 md:pb-16">
      <aside aria-labelledby="sk-block" className="rounded-[20px] bg-night p-5 text-on-dark md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <SalingkusogMark className="size-10 [--mark-scale:0.75]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.99px] text-lime">Special coverage</p>
              <h2 id="sk-block" className="font-serif text-[24px] font-extrabold leading-tight md:text-[30px]">
                {sk.edition.title}
              </h2>
              <p className="text-meta text-on-dark-muted">
                {sk.phase.kind === 'after' ? 'Final medal table' : day ? `Medal table after Day ${day}` : 'Medal table'}
              </p>
            </div>
          </div>
          <Link to="/salingkusog" className={buttonClasses('accent', 'md', 'self-start md:self-auto')}>
            Open the Salingkusog hub <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <ol className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {sk.table.slice(0, 4).map((r) => {
            const leader = r.rank === 1;
            const faction = sk.hub.factions.find((f) => f.id === r.faction_id);
            return (
              <li
                key={r.faction_id}
                className={cn(
                  'relative flex flex-col items-center gap-3 rounded-[16px] p-5 text-center',
                  leader ? 'bg-lime text-green-900' : 'border border-on-dark/10 bg-night-2 text-on-dark',
                )}
              >
                <span
                  className={cn(
                    'absolute right-3.5 top-3.5 grid size-7 place-items-center rounded-full border text-[12px] font-extrabold tabular-nums',
                    leader ? 'border-green-900/35 text-green-900' : 'border-on-dark/20 text-on-dark-muted',
                  )}
                >
                  {r.rank}
                </span>

                <FactionBadge
                  faction={faction}
                  logos={sk.hub.logos}
                  theme={leader ? 'light' : 'dark'}
                  showName={false}
                  size={40}
                  className="mt-2"
                />

                <p className="font-serif text-[15px] font-extrabold uppercase tracking-[0.02em]">
                  {faction?.name ?? r.name}
                </p>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-[30px] font-black leading-none tabular-nums">{r.points}</span>
                  <span className={cn('text-meta font-semibold', leader ? 'text-green-900/80' : 'text-on-dark-muted')}>pts</span>
                </div>

                <div className="flex items-center justify-center gap-2 pt-2">
                  <MedalChip medal="gold" count={r.gold} className={leader ? 'ring-1 ring-green-900/20' : undefined} />
                  <MedalChip medal="silver" count={r.silver} className={leader ? 'ring-1 ring-green-900/20' : undefined} />
                  <MedalChip medal="bronze" count={r.bronze} className={leader ? 'ring-1 ring-green-900/20' : undefined} />
                </div>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}

function Spotlight({ sk }: { sk: SportsSalingkusog }) {
  const s = sk.spotlight;
  if (!s) return null;
  const faction = sk.hub.factions.find((f) => f.id === s.athlete.faction_id);
  const href = s.award.match_id ? `/salingkusog/match/${s.award.match_id}` : '/salingkusog/winners';
  return (
    <section id="spotlight-section" aria-labelledby="spotlight" className="bg-green-900 text-on-dark">
      <div className="container-page grid items-center gap-6 py-10 md:grid-cols-2 md:gap-12 md:py-12">
        {s.photo ? (
          <Img
            bucket={s.photo.bucket}
            path={s.photo.path}
            variants={s.photo.variants}
            width={s.photo.width}
            alt={s.athlete.name}
            ratio="480/290"
            sizes="(min-width: 768px) 50vw, 100vw"
            className="rounded-[14px]"
          />
        ) : (
          <div
            className="relative grid aspect-[480/290] place-items-center overflow-hidden rounded-[14px] border border-on-dark/10 bg-gradient-to-br from-green-800 via-green-900 to-night p-6"
            aria-hidden
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <FactionBadge faction={faction} logos={sk.hub.logos} theme="dark" showName={false} size={40} />
              <span className="text-kicker uppercase text-lime/80">{faction?.name ?? sk.edition.title}</span>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.99px] text-lime">Athlete spotlight</p>
          <h2 id="spotlight" className="font-serif text-[26px] italic leading-snug md:text-[32px]">
            “{s.award.quote}”
          </h2>
          <p className="flex flex-wrap items-center gap-3 text-button">
            {s.athlete.name}
            {s.athlete.program && `, ${s.athlete.program}`}
            <FactionBadge faction={faction} logos={sk.hub.logos} theme="dark" nameClassName="text-[14px] font-medium" />
          </p>
          {s.award.stat_line.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Spotlight stats">
              {s.award.stat_line.map((st) => (
                <li key={st.label} className="rounded-[10px] border border-on-dark/15 bg-night/60 px-3 py-1.5 text-center">
                  <span className="block font-serif text-[16px] font-extrabold leading-none tabular-nums text-lime">{st.value}</span>
                  <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.08em] text-on-dark-muted">{st.label}</span>
                </li>
              ))}
            </ul>
          )}
          {s.award.headline && <p className="text-body-m text-on-dark-muted">{s.award.headline}</p>}
          <Link to={href} className={buttonClasses('accent', 'md', 'self-start')}>
            {s.award.match_id ? 'See the game' : 'See the winners'}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function SportsLanding({
  categories,
  items,
  hasMore,
  sk,
}: {
  categories: { slug: string; name: string }[];
  items: StoryItem[];
  hasMore: boolean;
  sk: SportsSalingkusog | null;
}) {
  const [lead, ...rest] = items;
  const hasDockedBriefs = items.length >= 7;
  const heroBriefs = hasDockedBriefs ? rest.slice(0, 3) : [];
  const latest = hasDockedBriefs ? rest.slice(3, 6) : rest.slice(0, 3);
  const more = hasDockedBriefs ? rest.slice(6, 10) : rest.slice(3, 7);

  return (
    <div className="pb-16">
      <SportsHero categories={categories} lead={lead} briefs={heroBriefs} sk={sk} />

      {sk && <ResultsSection sk={sk} />}

      {latest.length > 0 && (
        <section id="sports-latest-section" aria-labelledby="sports-latest" className="container-page pb-12 pt-10 md:pb-14 md:pt-14">
          <SectionHeader id="sports-latest" title="Latest in Sports" href={hasMore ? '/sports?page=2' : undefined} linkLabel="All stories" />
          <ul className="mt-6 hidden gap-12 md:grid md:grid-cols-3">
            {latest.map((s) => (
              <li key={s.id}>
                <StoryCard story={s} />
              </li>
            ))}
          </ul>
          <ul className="mt-5 flex flex-col gap-5 md:hidden">
            {latest.map((s) => (
              <li key={s.id}>
                <StoryCompact story={s} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {sk && <StandingsBlock sk={sk} />}

      {sk && <Spotlight sk={sk} />}

      {more.length > 0 && (
        <section aria-labelledby="sports-more" className="container-page pt-12 md:pt-14">
          <SectionHeader id="sports-more" title="More from the courts" href="/archives" linkLabel="Archives" />
          <ul className="mt-6 grid gap-5 md:grid-cols-2 md:gap-x-12">
            {more.map((s) => (
              <li key={s.id}>
                <StoryCompact story={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
