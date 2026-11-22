import type { Metadata } from 'next';
import { Catalogue, SiteFooter, SiteHeader, siteStyles as s } from '@/components/site/Site';
import { allQueue, getStrainsNewest } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Releases',
  description: 'Every FVC release is a strain: one seed, one catalog number.',
};

export default function StrainsPage() {
  const strains = getStrainsNewest();
  return (
    <div className={s.page}>
      <SiteHeader current="/strains" />
      <main id="main">
        <section className={s.section} aria-labelledby="rel-h">
          <div>
            <h1 id="rel-h" className={s.h2}>
              Releases
            </h1>
            <p className={s.note}>{strains.length === 1 ? 'One record so far.' : `${strains.length} records.`}</p>
          </div>
          <Catalogue strains={strains} queue={allQueue()} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
