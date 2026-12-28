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

/** /terms — terms of use, republication rights, and commenting guidelines. */
export function TermsPage() {
  usePageMeta({
    title: 'Terms of Use',
    description: 'Terms of use, republication guidelines, and community commenting rules for Amaranth.',
    path: '/terms',
    jsonLd: breadcrumbJsonLd(env.siteUrl, [
      { name: 'Amaranth', path: '/' },
      { name: 'Terms of Use' },
    ]),
  });

  return (
    <div className="pb-16">
      <PageHeader
        title="Terms of Use"
        intro="Guidelines for reading, sharing, republishing, and participating in discussions on Amaranth."
      />
      <div className="container-page flex flex-col gap-14 pt-10 md:pt-14">
        <Part id="republication" title="Copyright and republication">
          <p>
            Articles, photographs, illustrations, videos, and graphics published on this site belong to Amaranth and
            their credited creators unless otherwise noted.
          </p>
          <ul>
            <li>
              <strong>Sharing &amp; citation:</strong> You may freely link to stories, share excerpts for non-commercial
              academic or news discussion, and quote passages with clear attribution to the author and Amaranth.
            </li>
            <li>
              <strong>Full reprints:</strong> Reproducing full articles or original photography requires prior written
              permission from the editorial board via our <Link to="/contact">contact page</Link>.
            </li>
          </ul>
        </Part>

        <Part id="comments" title="Commenting and community guidelines">
          <p>
            Comments are reviewed by moderators before appearing publicly. We welcome constructive debate and diverse
            campus perspectives, but we will remove or decline comments that contain:
          </p>
          <ul>
            <li>Personal attacks, harassment, hate speech, or threats against individuals or groups.</li>
            <li>Defamatory claims, deliberate misinformation, or unverified accusations.</li>
            <li>Private personal information (addresses, phone numbers, ID numbers, or confidential records).</li>
            <li>Spam, commercial solicitations, or off-topic self-promotion.</li>
          </ul>
          <p>
            Email addresses submitted with comments are kept private for moderation purposes and are never published.
            See our <Link to="/privacy">privacy notice</Link> for details.
          </p>
        </Part>

        <Part id="submissions" title="Reader submissions">
          <p>
            When you submit a story, essay, poem, event report, or photo through our{' '}
            <Link to="/submit">submission form</Link>, you confirm that the work is original and that you hold the
            rights to share it. Amaranth reserves the right to edit submissions for length, clarity, grammar, and
            editorial style before publication.
          </p>
        </Part>

        <Part id="external" title="External links and changes">
          <p>
            Stories may link to external resources for context. Amaranth is not responsible for the content or privacy
            practices of third-party websites. These terms may be updated periodically; continued use of the site
            indicates acceptance of the current version.
          </p>
        </Part>
      </div>
    </div>
  );
}
