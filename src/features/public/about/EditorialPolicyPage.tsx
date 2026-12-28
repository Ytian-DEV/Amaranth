import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/story/Story';
import { env } from '@/lib/env';
import { usePageMeta } from '@/lib/usePageMeta';
import { breadcrumbJsonLd } from '../../../../api/_lib/seo.js';
import { PageHeader } from '../PageHeader';

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-4">
      <SectionHeader id={`${id}-title`} title={title} />
      <div className="prose-article max-w-[720px]">{children}</div>
    </section>
  );
}

/** /editorial-policy — editorial standards, sourcing, ethics, and corrections policy. */
export function EditorialPolicyPage() {
  usePageMeta({
    title: 'Editorial Policy',
    description: 'Amaranth’s editorial independence, sourcing standards, corrections policy, and newsroom ethics.',
    path: '/editorial-policy',
    jsonLd: breadcrumbJsonLd(env.siteUrl, [
      { name: 'Amaranth', path: '/' },
      { name: 'Editorial Policy' },
    ]),
  });

  return (
    <div className="pb-16">
      <PageHeader
        title="Editorial Policy"
        intro="Our commitment to accurate, independent, and accountable campus journalism at Visayas State University."
      />
      <div className="container-page flex flex-col gap-14 pt-10 md:pt-14">
        <Part id="independence" title="Editorial independence">
          <p>
            Amaranth is the official student media organization of Visayas State University, operating under the
            principles of press freedom and student-led governance. Editorial decisions—including story selection,
            framing, headlines, and publication—are made independently by the editorial board.
          </p>
          <p>
            Opinion columns, editorial cartoons, and literary pieces represent the views of their respective writers or
            the editorial board and are clearly labeled separately from straight news reporting.
          </p>
        </Part>

        <Part id="sourcing" title="Sourcing and verification">
          <ul>
            <li>
              <strong>Accuracy first:</strong> Names, titles, dates, figures, and direct quotations are verified against
              primary documents or on-the-record interviews before publication.
            </li>
            <li>
              <strong>Right of reply:</strong> Subjects of critical reporting or investigative stories are contacted for
              comment prior to publication whenever practicable.
            </li>
            <li>
              <strong>Anonymous sources:</strong> Granted only when the information is of strong public interest and the
              source faces credible risk of retaliation, with approval from senior editors.
            </li>
            <li>
              <strong>Attribution:</strong> Photos, graphics, data, and external reporting are credited clearly.
            </li>
          </ul>
        </Part>

        <Part id="corrections" title="Corrections and clarifications">
          <p>
            When we make a factual error, we correct it promptly and transparently rather than quietly altering a
            published story.
          </p>
          <ul>
            <li>
              <strong>Minor fixes:</strong> Typos, formatting issues, or broken links that do not change meaning may be
              corrected without a formal note.
            </li>
            <li>
              <strong>Factual corrections:</strong> Errors involving names, numbers, dates, locations, or key facts are
              updated in the article body and accompanied by a dated <strong>Correction / Editor’s Note</strong> banner
              above the story stating what changed and when.
            </li>
            <li>
              <strong>Clarifications:</strong> When wording is factually accurate but potentially misleading, we add a
              dated clarification explaining the context.
            </li>
            <li>
              <strong>Spot an error?</strong> Report it through our{' '}
              <Link to="/contact">contact form</Link> (choose “Editorial / corrections”) with the story link and details.
            </li>
          </ul>
        </Part>

        <Part id="ethics" title="Ethics and conflicts of interest">
          <p>
            Staff writers and editors disclose potential conflicts of interest and recuse themselves from covering
            organizations, campaigns, or events in which they hold leadership roles or personal stakes. Amaranth does
            not accept gifts, favors, or payments in exchange for favorable coverage.
          </p>
          <p>
            Plagiarism, fabrication, and unattributed AI-generated reporting are strictly prohibited and may result in
            retraction and disciplinary action under the publication charter.
          </p>
        </Part>
      </div>
    </div>
  );
}
