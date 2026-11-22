import { color } from '@fvc/engine';
import Link from 'next/link';
import { TOOLS } from '@/app/lab/tools';
import { HeroGerm } from '@/components/fvc/HeroGerm';
import { PlayFrom } from '@/components/site/PlayFrom';
import { Catalogue, SiteFooter, SiteHeader, siteStyles as s, Sleeves, srcsOf, TrackList } from '@/components/site/Site';
import { allQueue, getLatestStrain, getStrainsNewest, isGermPoster } from '@/lib/content';
import { formatLabel, isPlaceholder, totalIncubation } from '@/lib/format';

/**
 * Home, kept quiet: the latest record (name, a line, Play, its two sleeves), its tracks,
 * the catalogue and the Lab. Grey paper, serif names, mono numbers, one coral dot.
 */
export default function Home() {
  const latest = getLatestStrain();
  const strains = getStrainsNewest();
  const queue = allQueue();
  const tracks = [...latest.sideA, ...latest.sideB];
  const title = isPlaceholder(latest.title) ? latest.id : latest.title;
  const who = isPlaceholder(latest.carrier) ? '' : latest.carrier;
  const genre = isPlaceholder(latest.strainType) ? '' : latest.strainType.toLowerCase().replace(' / ', ' and ');
  const spot = latest.spot === color.ink ? color.spot : latest.spot;

  return (
    <div className={s.page}>
      <SiteHeader />
      <header className={s.hero}>
        <div className={s.heroText}>
          {/* the germ covers are the germs; photo releases get the small live-eyed germ */}
          {!(latest.posters?.A && isGermPoster(latest.posters.A)) && <HeroGerm seed={latest.seed} spot={spot} eyes={latest.eyes} className={s.heroGerm} />}
          <p className={s.kicker}>
            {latest.id} · {latest.formats.map(formatLabel).join(', ')} · {totalIncubation(latest)}
          </p>
          <h1 className={s.heroTitle}>{title}</h1>
          <p className={s.heroSub}>
            {who && <strong>{who}. </strong>}
            {tracks.length} tracks{genre ? ` of ${genre}` : ''}, out now on FVC Records, Seoul.
          </p>
          <div className={s.heroActions}>
            <PlayFrom queue={queue} srcs={srcsOf(latest)} label={latest.id} text="Play the record" />
            <Link href={`/strains/${latest.id}`} className={s.link}>
              About {latest.id}
            </Link>
          </div>
        </div>
        <Sleeves strain={latest} />
      </header>

      <main id="main">
        <section className={s.section} aria-labelledby="tracks-h">
          <div>
            <h2 id="tracks-h" className={s.h2}>
              Tracks
            </h2>
            <p className={s.note}>Click a title to play.</p>
          </div>
          <TrackList strain={latest} queue={queue} />
        </section>

        <section className={s.section} aria-labelledby="rel-h">
          <div>
            <h2 id="rel-h" className={s.h2}>
              Releases
            </h2>
            <p className={s.note}>
              <Link href="/strains">The whole catalogue</Link>
            </p>
          </div>
          <Catalogue strains={strains} queue={queue} />
        </section>

        <section className={s.section} aria-labelledby="lab-h">
          <div>
            <h2 id="lab-h" className={s.h2}>
              Lab
            </h2>
            <p className={s.note}>Tools that grow our artwork from a number.</p>
          </div>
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
