import { color } from '@fvc/engine';
import Link from 'next/link';
import { TOOLS } from '@/app/lab/tools';
import { CultureCanvas } from '@/components/culture/CultureCanvas';
import { PlayFrom } from '@/components/site/PlayFrom';
import { Catalogue, Sides, SiteFooter, SiteHeader, siteStyles as s, srcsOf } from '@/components/site/Site';
import { allQueue, getLatestStrain, getStrainsNewest } from '@/lib/content';
import { isPlaceholder } from '@/lib/format';

/**
 * Home: the key visual (a culture growing into FVC, tracked as it spreads) fills the first
 * screen; below it the latest record, the releases and the Lab.
 */
export default function Home() {
  const latest = getLatestStrain();
  const queue = allQueue();
  const title = isPlaceholder(latest.title) ? latest.id : latest.title;

  return (
    <div className={s.page}>
      <div className={s.hero}>
        <CultureCanvas kind="fvc" seed={7} ink={latest.spot === color.ink ? color.spot : latest.spot} label="Bacteria under a microscope, multiplying until they spell FVC" />
        <SiteHeader over />
        <div className={s.heroLine}>
          <h1 className={s.heroTitle}>
            <span className="sr-only">FVC Records. New release: </span>
            <Link href={`/strains/${latest.id}`}>{title}</Link>
          </h1>
          <PlayFrom queue={queue} srcs={srcsOf(latest)} label={latest.id} text={`Play ${latest.id}`} />
        </div>
      </div>

      <main id="main">
        <Sides strain={latest} queue={queue} />

        <section className={s.section} aria-labelledby="rel-h">
          <h2 id="rel-h" className={s.h2}>
            Releases
          </h2>
          <Catalogue strains={getStrainsNewest()} queue={queue} />
        </section>

        <section className={s.section} aria-labelledby="lab-h">
          <h2 id="lab-h" className={s.h2}>
            Lab
          </h2>
          <ul className={s.labList}>
            {TOOLS.map((t) => (
              <li key={t.id}>
                <Link href={`/lab/${t.id}`}>{t.name}</Link> <span>{t.blurb}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
