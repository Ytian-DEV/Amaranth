---
title: "Public News & Articles Standards Audit"
subtitle: "Amaranth v2 — implemented inventory, gap analysis, and prioritized launch roadmap"
version: "1.0"
date: "2026-12-29"
---

# Document control

| Field | Value |
|---|---|
| Title | Public News & Articles Standards Audit |
| Document ID | AMR-DOC-15 |
| Version | 1.0 |
| Date | 2026-12-29 |
| Author | Amaranth development team |
| Status | Active implementation checklist |
| Scope | `src/`, `api/`, `middleware.ts`, `supabase/v2/`, `vercel.json`, `scripts/`, `docs/` |

# Contents

1. Executive summary
2. Implemented features inventory
3. Not yet implemented — public news & articles standards gap analysis
4. Recommended implementation roadmap (phased checklist)

\newpage

# 1. Executive summary

Amaranth v2 already covers the core foundation of a modern student newsroom and public publication: a responsive public news site with 12 custom section landings, a full article reading experience with moderated threaded comments, a role-based newsroom CMS (`/admin`) backed by PostgreSQL Row Level Security (50 tables, 97 RLS policies), cookie-less first-party analytics, crawler-friendly Open Graph middleware, basic SEO endpoints (`/sitemap.xml`, `/rss.xml`, `/robots.txt`), and the Salingkusog intramurals hub.

Baseline verification run during this audit:

- **Typography:** Self-hosted `Montserrat Variable` (UI, body, and headlines) paired with `Trajan Pro Regular` (`src/assets/fonts/TrajanPro-Regular.ttf`, wordmark only; replaced `@fontsource/cinzel`).
- **Accessibility contrast:** `npm run check:contrast` passes WCAG AA across all design-token color pairs.
- **Automated tests:** 48 Vitest files (259 unit/component tests; 1 parallel-run timeout on `SportsLanding.test.tsx`, passed 7/7 on rerun) and 6 SQL test files (278 RLS/trigger/RPC checks via `npm run db:test`).
- **Static checks & build:** `eslint .`, `tsc -b`, and `vite build` pass cleanly.

This document catalogs everything **already implemented** and tracks **29 remaining gaps (`GAP-01`–`GAP-29`)** measured against industry standards for a public news and articles website (news SEO, journalism UX, half-wired CMS workflows, web platform hardening, privacy, and DevOps).

# 2. Implemented features inventory

## 2.1 Public news & articles site

| Area | What is implemented | Key files |
|---|---|---|
| Routing & sections | Front page (`/`), `/latest`, 12 custom section landings (`News`, `Sports`, `Feature`, `Literary`, `Blogs`, `Specials`, `Views`, `Science & Technology`, `Investigative`, `Explainer`, `Bulletin`, `Stories`), and legacy v1 URL redirects | `src/app/router.tsx`, `src/features/public/home/`, `src/features/public/section/` |
| Front page curation | Hero/featured slots and configurable "Latest" news ticker | `src/features/public/home/HomeView.tsx`, `src/features/cms/settings/HomeTab.tsx` |
| Article reading page | Breadcrumb, category pill, headline and dek, cover image with caption/alt, byline and avatars, published & updated dates, reading time, DOMPurify-sanitized HTML body, tag chips, author bio cards, related stories, staff draft preview banner, news-tip CTA | `src/features/public/article/ArticlePage.tsx`, `src/features/public/article/ArticleView.tsx`, `src/lib/sanitize.ts` |
| Social sharing | Facebook, Messenger, X, Copy Link, and native Web Share API buttons with share tracking | `src/features/public/article/ShareButtons.tsx` |
| Comments | Threaded replies, global and per-article enable toggles, moderation queue, Turnstile verification, and server-side rate limiting | `src/features/public/article/Comments.tsx`, `api/submit.ts` |
| Search & archives | Full-text search and tag filtering (`/search`), monthly archives (`/archives/:month`), and public print-issues shelf (`/archives`) | `src/features/public/search/`, `src/features/public/archives/` |
| Intake & info pages | Story submission (`/submit`), event report (`/submit/event`), contact form and desk directory (`/contact`), About (`/about`), Editorial Board (`/editorial-board`), Privacy notice (`/privacy`), 404 page, and route error boundary | `src/features/public/intake/`, `src/features/public/about/`, `src/features/public/NotFoundPage.tsx`, `src/app/RouteError.tsx` |
| Accessibility & styling | Skip link, semantic landmarks, reduced-motion support, self-hosted `Montserrat Variable` + `Trajan Pro Regular`, WCAG AA verified color tokens | `src/features/public/layout/PublicLayout.tsx`, `src/styles/tokens.css`, `src/styles/app.css`, `scripts/check-contrast.mjs` |

## 2.2 Newsroom CMS (`/admin`)

| Area | What is implemented | Key files |
|---|---|---|
| Auth & RBAC | 7 staff roles (`super_admin`, `editor_in_chief`, `managing_editor`, `business_manager`, `section_editor`, `staff_writer`, `contributor`) plus Salingkusog team flag, invite-only signup, password reset, enforced by Postgres RLS (97 policies across 50 tables) | `src/features/auth/`, `supabase/v2/schema.sql`, `src/features/cms/people/` |
| Editorial workflow & editor | TipTap rich-text editor (autosave, up to 50 revisions with restore, editorial notes), enforced state machine (`draft → submitted → in_review → scheduled/published/archived/rejected`), SEO title/description/OG image overrides, featured flags | `src/features/cms/articles/editor/RichText.tsx`, `src/features/cms/articles/editor/ArticleEditorPage.tsx`, `src/features/cms/articles/editor/WorkflowPanel.tsx`, `src/features/cms/articles/editor/HistoryPanels.tsx` |
| Media library | Multi-size WebP compression on upload, alt-text flagging, search, usage tracking, and web-size backfill | `src/features/cms/media/`, `src/lib/images.ts` |
| Intake, moderation & people | Submission and event report review with one-click convert-to-draft, comment moderation, contact inbox, front-page slot curation, sections/categories/desks/general settings, staff accounts, invites, contributors, and editorial board terms | `src/features/cms/intake/`, `src/features/cms/settings/`, `src/features/cms/people/` |
| First-party analytics | Cookie-less tracking of pageviews, readers, read time, scroll depth, shares, referrers, devices, and staff active time; honors Do Not Track and Global Privacy Control; nightly rollup and 13-month raw retention via `pg_cron` | `api/e.ts`, `api/_lib/traffic.ts`, `src/features/public/analytics/`, `src/features/cms/statistics/`, `supabase/v2/stats.sql` |

## 2.3 Salingkusog intramurals module

| Area | What is implemented | Key files |
|---|---|---|
| Public hub (`/salingkusog/*`) | Medal tally, points-race timeline, schedule with URL filters, winners by category, faction profiles, sport brackets/standings/contest results, match recaps, venues, full-screen countdown (`/salingkusog-2026/countdown`), and Supabase Realtime updates | `src/features/public/salingkusog/` |
| Newsroom tools (`/admin/salingkusog/*`) | Edition setup, factions, sports/events, venues, athletes, CSV schedule import, automatic bracket/round-robin generator with auto-advance, live game and contest scorekeepers, podium/medal confirmation, awards, team access, and downloadable canvas PNG social cards | `src/features/cms/salingkusog/`, `supabase/v2/salingkusog.sql` |

## 2.4 Server layer, basic SEO & quality gates

| Area | What is implemented | Key files |
|---|---|---|
| Edge/serverless endpoints | `/api/r` (edge-cached public reads), `/api/e` (analytics ingest), `/api/submit` (Turnstile + signed intake uploads), `/sitemap.xml`, `/rss.xml`, `/robots.txt` | `api/r.ts`, `api/e.ts`, `api/submit.ts`, `api/sitemap.ts`, `api/rss.ts`, `api/robots.ts` |
| Crawler Open Graph middleware | Injects `<title>`, description, canonical URL, `og:*`, `twitter:*`, `article:published_time`, and `article:section` for social and search crawlers | `middleware.ts`, `api/_lib/seo.ts`, `src/lib/usePageMeta.ts` |
| Security headers & tests | Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS, report-only CSP), Vitest suite (48 files), SQL RLS/trigger/RPC test suite (6 files), WCAG contrast checker | `vercel.json`, `scripts/db-test.mjs`, `scripts/check-contrast.mjs`, `supabase/tests/` |

# 3. Not yet implemented — public news & articles standards gap analysis

Priority levels:

- **P1:** Essential for a public news launch (SEO, journalism fundamentals, security/privacy blockers).
- **P2:** High-value standards and already-backed CMS features.
- **P3:** Editorial workflow polish, reader retention, and engineering automation.
- **P4:** Longer-term expansion and edge-case enhancements.

## A. News SEO & discoverability standards

| Status | ID | Missing feature | Current state / evidence | Public-news standard target | Priority |
|---|---|---|---|---|---|
| [x] | GAP-01 | **JSON-LD structured data (`schema.org`)** | Added shared JSON-LD builders in `api/_lib/seo.ts` (`NewsArticle`, `NewsMediaOrganization`, `WebSite`, `BreadcrumbList`, `ProfilePage`, `CollectionPage`), injected in `middleware.ts` and mirrored client-side via `src/lib/usePageMeta.ts`. | Emit `NewsArticle` (`headline`, `image`, `datePublished`, `dateModified`, `author`, `publisher`), `Organization`, `BreadcrumbList`, and `WebSite` (`SearchAction`) for Google News, Discover, and rich results. | P1 |
| [x] | GAP-02 | **Google News sitemap (`/news-sitemap.xml`) & sitemap completeness** | Added `api/news-sitemap.ts`, rewrite in `vercel.json`, `api/robots.ts` reference, and expanded `api/sitemap.ts` with monthly archives, authors, and tags. | Add `/news-sitemap.xml` (`xmlns:news`) covering the last 48 hours of published articles, rewrite in `vercel.json`, reference it in `api/robots.ts`, and include archive/author URLs in `/sitemap.xml`. | P1 |
| [x] | GAP-03 | **Complete crawler & client meta tags** | Expanded `middleware.ts` to cover all public routes and article tags/authors/dimensions, mirrored `twitter:*`/`article:*`/`og:image:alt` in `src/lib/usePageMeta.ts`, and resolved absolute default `og:image` in `vite.config.ts`. | Serve route-specific crawler meta across all public pages, complete article Open Graph tags, mirror them in `usePageMeta.ts`, and use an absolute default `og:image` URL. | P1 |
| [x] | GAP-04 | **Author / journalist profile pages (`/author/:slug`)** | Added `/author/:slug` (`src/features/public/author/`), linked bylines and bio cards in `ArticleView.tsx`, added `contributors` to `/api/r` cache whitelist, and added optional `social_links` support in `schema.sql` and CMS `ContributorsTab.tsx`. | Add `/author/:slug` displaying bio, role, avatar, social links, and all published articles by that writer; link bylines and author bio cards to the profile page. | P1 |
| [x] | GAP-05 | **RSS 2.0 news completeness & discoverability** | Upgraded `api/rss.ts` and `api/_lib/seo.ts` with `<enclosure>`, `<media:content>`, `<content:encoded>`, and dynamic section `<atom:link rel="self">`; added RSS links in `Footer.tsx`, `SectionView.tsx`, and `SectionIntro`, plus `<link rel="alternate">` in `usePageMeta.ts`. | Include media enclosures, full/clean `<content:encoded>`, dynamic `<atom:link rel="self">` matching `?section=`, and expose RSS links in `Footer.tsx` and section headers. | P1 |
| [x] | GAP-06 | **Dedicated topic / tag landing pages (`/tag/:slug`)** | Added `/tag/:slug` (`src/features/public/tag/`), optional `tags.description` in `schema.sql`, updated tag chips in `ArticleView.tsx`, and added tags to `/sitemap.xml` and `middleware.ts`. | Add `/tag/:slug` routes with tag heading/description, pagination, canonical URL, crawler meta, and inclusion in `/sitemap.xml`. | P3 |

## B. Journalism & public reading experience standards

| Status | ID | Missing feature | Current state / evidence | Public-news standard target | Priority |
|---|---|---|---|---|---|
| [x] | GAP-07 | **Print stylesheet (`@media print`) & print button** | Added `@media print` rules in `src/styles/app.css`, print-only masthead/source URL in `ArticleView.tsx`, and Print button in `ShareButtons.tsx`. | Add print CSS hiding site chrome and interactive widgets while keeping masthead, headline, byline, body, figures, and canonical URL; add an optional Print action on articles. | P1 |
| [x] | GAP-08 | **Body image captions, photo credits & editorial blocks** | Extended TipTap (`editorialNodes.ts`, `RichText.tsx`) with captioned figures + photo credit modal, attributed pull quotes, factbox callouts, and `@tiptap/extension-table`; updated `sanitize.ts` and `.prose-article` styles. | Extend TipTap with a captioned figure node (caption + photo credit), pull-quote attribution, tables, and editorial callout/factbox blocks, styled cleanly in `.prose-article`. | P1 |
| [x] | GAP-09 | **Corrections / editor's note system** | Added optional `correction_note` and `correction_updated_at` columns in `supabase/v2/schema.sql`, editor panel in `ArticleEditorPage.tsx`, and dated banner in `ArticleView.tsx`. | Add a structured correction / editor's note field (text + timestamp) in the schema and editor, rendering a prominent dated banner on published articles when populated. | P1 |
| [x] | GAP-10 | **Breaking news banner** | Added `BreakingBanner` (`PublicLayout.tsx`), pure validation helper in `settings.ts`, and `BreakingBannerCard` in `HomeTab.tsx` backed by `site_settings` key `breaking_banner` with dismissibility and expiry. | Add a dismissible, toggleable breaking-news banner in site settings for campus emergencies or major developing stories (with optional article link and expiry time). | P2 |
| [x] | GAP-11 | **Newsletter / story alerts subscription** | Added `newsletter_subscribers` table/RPCs in `supabase/v2/schema.sql`, Turnstile-protected signup in `/api/submit` with optional Resend double opt-in, `/api/newsletter` confirm/unsubscribe endpoint, `/newsletter` pages, and admin `SubscribersTab` CSV export. | Add a reader subscription form (with confirmation/double opt-in and unsubscribe flow) to deliver digests or major news alerts. | P3 |
| [x] | GAP-12 | **Reader comfort controls** | Added `ReadingProgressBar`, `ReaderToolbar` (`A−`/`A+` text sizes and light/dark reading mode toggle persisted in `localStorage`), and scoped `[data-reader-size]`/`[data-reader-theme]` styles in `app.css`. | Add a subtle scroll-progress indicator for long-form stories, accessible font-size adjustment, and optional light/dark reading preference. | P3 |
| [x] | GAP-13 | **Editorial policy, corrections policy & terms of use** | Added `/editorial-policy` (`EditorialPolicyPage.tsx`) and `/terms` (`TermsPage.tsx`), wired into router, nav, footer, comments moderation notice, `middleware.ts`, and `api/sitemap.ts`. | Publish transparent pages summarizing the editorial charter/standards, corrections policy, and commenting/terms-of-use guidelines, linked from the footer. | P2 |
| [x] | GAP-14 | **Stray `ComingSoon` fallback in Salingkusog** | Removed `ComingSoon` from `src/features/public/salingkusog/SalingkusogPage.tsx`; unknown routes and missing match IDs now render `NotFoundPage`, and empty faction/sport lists render honest `EmptyState` messages. | Render `NotFoundPage` (or a domain-appropriate 404 state) for unknown hub routes and missing match IDs. | P2 |

## C. Newsroom CMS gaps (including half-wired database features)

| Status | ID | Missing feature | Current state / evidence | Public-news standard target | Priority |
|---|---|---|---|---|---|
| [x] | GAP-15 | **Print issues management UI (`publication_issues`)** | Added `/admin/issues` (`IssuesPage.tsx`, `issuesApi.ts`) with PDF/cover uploads, publish toggle, and article linking for publishers. | Add a Print Issues screen in `/admin` allowing publishers to create/edit issues, upload PDFs and cover images, and link articles to issues. | P2 |
| [x] | GAP-16 | **Audit log viewer UI (`audit_log`)** | Added filterable, paginated `AuditLogTab` (`/admin/settings/audit`) for `super_admin` and `editor_in_chief` with entity, action, actor, date filters, and expandable JSON details. | Add a filterable, paginated Audit Log viewer (actor, action, entity, date range) accessible to `super_admin` and `editor_in_chief`. | P2 |
| [x] | GAP-17 | **Editorial workflow notifications** | Added additive `staff_notifications` table, RLS, and workflow/intake triggers in `supabase/v2/schema.sql`, `NotificationBell` in `AdminLayout.tsx`, and optional Resend endpoint `api/notify.ts`. | Notify editors/writers on article submission, review return/rejection, publication, and incoming public submissions or comments. | P3 |
| [x] | GAP-18 | **Self-service staff profile page** | Added `/admin/profile` (`ProfilePage.tsx`) linked from the sidebar user block in `AdminLayout.tsx` so staff can edit their writer profile, bio, avatar, social links, and password. | Add `/admin/profile` for signed-in staff to update personal profile details and change passwords directly. | P3 |
| [x] | GAP-19 | **Built-in scheduled-article auto-publisher** | Wired idempotent `pg_cron` job (`publish-due-articles`) and service-role RPC `publish_due_articles_cron()` into `supabase/v2/schema.sql`, plus `CRON_SECRET`-protected `api/cron-publish.ts` and `vercel.json` cron entry. | Wire automated scheduled publishing directly into `supabase/v2/schema.sql` (`pg_cron`) or a secured Vercel Cron route so scheduled stories publish reliably. | P2 |
| [x] | GAP-20 | **Admin MFA enrollment UI** | Added in-app TOTP enrollment/unenrollment (`MfaSection.tsx` in `/admin/profile`) and AAL2 verification prompt (`MfaChallenge.tsx` in `RequireStaff`). | Provide in-app TOTP MFA enrollment and verification prompts, prioritizing `super_admin` and `editor_in_chief` accounts. | P2 |

## D. Web platform, security, privacy, performance & DevOps standards

| Status | ID | Missing feature | Current state / evidence | Public-news standard target | Priority |
|---|---|---|---|---|---|
| [x] | GAP-21 | **Enforcing Content-Security-Policy (CSP)** | Switched `vercel.json` from `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy` with automated directive verification in `api/_lib/csp.test.ts`. | After verifying zero violations in preview/production reports, switch the header to enforcing `Content-Security-Policy`. | P2 |
| [x] | GAP-22 | **PWA manifest & full icon set** | Added `public/manifest.webmanifest`, generated `favicon-32x32.png`, `apple-touch-icon.png` (180×180), `icon-192.png`, and `icon-512.png` from `amaranth-logo.svg`, and linked them in `index.html`. | Add `manifest.webmanifest`, `apple-touch-icon` (`180x180`), and PNG favicon fallbacks (`192x192`, `512x512`, `32x32`) for iOS, Android, and search results. | P2 |
| [x] | GAP-23 | **Wordmark font size optimization** | Subsetted `TrajanPro-Regular.ttf` (519.6 kB) to Latin and converted to `src/assets/fonts/TrajanPro-Regular.woff2` (32.8 kB, 93.7% reduction); updated `tokens.css` and `vite.config.ts` preload. | Subset to Latin characters and convert to `.woff2` (~25–50 kB) to reduce LCP and mobile bandwidth, updating `vite.config.ts` preload pattern and `@font-face`. | P2 |
| [x] | GAP-24 | **Data Privacy Act (RA 10173) completeness** | Updated `PrivacyPage.tsx` with Salingkusog athlete/photo disclosure, newsletter section, and DPO contact (`#dpo`); added `app.cleanup_retention()` and nightly `pg_cron` job in `supabase/v2/schema.sql`. | Update `/privacy` to cover athlete data, photo consent, and DPO contact; add scheduled retention cleanup jobs for comments, submissions, event reports, contact messages, and orphaned `intake` files. | P1 |
| [x] | GAP-25 | **CI/CD pipeline & end-to-end tests** | Added `.github/workflows/ci.yml` (`web`, `database`, and `e2e` jobs), `playwright.config.ts`, `e2e/smoke.spec.ts`, and `npm run test:e2e`. | Add GitHub Actions running `npm run check` and `npm run db:test` on PRs, plus Playwright E2E tests covering reading, search, intake, login, publishing, and Salingkusog flows. | P2 |
| [x] | GAP-26 | **Generated database types** | Added `scripts/check-db-types.mjs`, `npm run db:types`, `npm run db:types:check` (enforced in CI), verifying all `public.*` tables, views, and enums in `supabase/v2/*.sql` match `src/lib/database.types.ts`. | Generate types directly from the PostgreSQL schema via Supabase CLI and verify sync in CI. | P3 |
| [x] | GAP-27 | **Multilingual support (Filipino / Waray)** | Added `I18nProvider`, `useI18n()`, `src/lib/i18nData.ts` (`en` / `fil` / `war`), and an accessible `EN | FIL | WAR` switcher in the header utility bar and mobile drawer, persisted in `localStorage` with `<html lang>` sync. | Consider localized UI strings and/or bilingual article metadata if Filipino and Waray readership is targeted. | P4 |

## E. Salingkusog edge cases

| Status | ID | Missing feature | Current state / evidence | Public-news standard target | Priority |
|---|---|---|---|---|---|
| [x] | GAP-28 | **Contest-aware recap & faction contest history** | `RecapView` now renders a ranked `ContestScoreboard` for contest sessions (`is_contest` / entries) instead of empty TBD sides, and `factionProfile` / `FactionView` include a `Contest results` panel linking to `/salingkusog/match/:id`. | Show contest line-up/results cleanly on the recap route and include contest entries and placements on faction profiles. | P3 |
| [x] | GAP-29 | **Score edit audit history & offline scorekeeping** | Added additive `public.sk_score_history` + trigger in `supabase/v2/salingkusog.sql`, collapsible Score edit history card in `Scorekeeper.tsx`, and a `localStorage` offline queue (`offlineQueue.ts`) with auto-sync and manual **Sync now** button. | Record an append-only score/result edit log for accountability; evaluate queued offline writes if venue connectivity is unreliable. | P4 |

# 4. Recommended implementation roadmap (phased checklist)

## Phase 1 — News launch essentials (highest public impact)

- [x] **GAP-01:** Add JSON-LD (`NewsArticle`, `Organization`, `BreadcrumbList`, `WebSite`) in `middleware.ts` / `api/_lib/seo.ts` and client-side article pages.
- [x] **GAP-02:** Add `/news-sitemap.xml` and expand `/sitemap.xml` with archive and author URLs.
- [x] **GAP-03:** Complete crawler meta tags in `middleware.ts`, mirror tags in `usePageMeta.ts`, and use an absolute default `og:image` in `index.html`.
- [x] **GAP-04:** Build `/author/:slug` profile pages and link article bylines and bio cards to them.
- [x] **GAP-05:** Upgrade `/rss.xml` with media enclosures, `<content:encoded>`, dynamic section `<atom:link>`, and visible RSS links.
- [x] **GAP-07:** Add `@media print` styles in `src/styles/app.css` and an article print button.
- [x] **GAP-08:** Extend TipTap (`RichText.tsx`) with inline captioned figures/photo credits, pull-quote attributions, tables, and editorial callouts.
- [x] **GAP-09:** Add structured Corrections / Editor's Note field and article banner.
- [x] **GAP-24:** Update `/privacy` for Salingkusog athlete data and DPO contact, and add retention/orphan-file cleanup jobs.

## Phase 2 — Half-wired CMS & production web standards

- [x] **GAP-15:** Build the Print Issues manager UI (`publication_issues`) in `/admin`.
- [x] **GAP-16:** Build the Audit Log viewer UI (`audit_log`) in `/admin`.
- [x] **GAP-19:** Wire scheduled-article auto-publishing into `schema.sql` (`pg_cron`) or a Vercel Cron endpoint.
- [x] **GAP-10:** Add a toggleable site-wide Breaking News banner.
- [x] **GAP-13:** Publish Editorial Standards, Corrections Policy, and Terms of Use pages.
- [x] **GAP-14:** Replace `ComingSoon` fallbacks in `SalingkusogPage.tsx` with `NotFoundPage`.
- [x] **GAP-21:** Enforce `Content-Security-Policy` in `vercel.json` after clean report-only checks.
- [x] **GAP-22:** Add `manifest.webmanifest`, `apple-touch-icon`, and PNG favicon fallbacks.
- [x] **GAP-23:** Subset `TrajanPro-Regular.ttf` to Latin `.woff2` and update `@font-face` and Vite preload pattern.
- [x] **GAP-20:** Add in-app TOTP MFA enrollment/challenge flow for `super_admin` and `editor_in_chief`.
- [x] **GAP-25 (CI):** Add GitHub Actions workflow running `npm run check` and `npm run db:test` on pull requests.

## Phase 3 — Editorial growth, reader experience & engineering polish

- [x] **GAP-06:** Build dedicated `/tag/:slug` topic landing pages.
- [x] **GAP-11:** Add newsletter / story-alert email subscriptions.
- [x] **GAP-12:** Add reading progress bar, text-size toggle, and optional dark reading mode.
- [x] **GAP-17:** Add email and/or in-app workflow notifications.
- [x] **GAP-18:** Add `/admin/profile` self-service staff profile page.
- [x] **GAP-25 (E2E):** Add Playwright end-to-end tests for critical public and CMS flows.
- [x] **GAP-26:** Generate `src/lib/database.types.ts` via Supabase CLI.
- [x] **GAP-28:** Make `/salingkusog/match/:id` contest-aware and show contest results on faction profiles.
- [x] **GAP-27:** Add English / Filipino / Waray UI localization switcher (`I18nProvider` + `EN | FIL | WAR`).
- [x] **GAP-29:** Add score-edit audit history (`sk_score_history`) and offline scorekeeper queue.
