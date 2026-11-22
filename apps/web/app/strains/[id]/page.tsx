import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ShareButton } from '@/components/fvc/ShareButton';
import { type TextLabel, VinylRecord } from '@/components/fvc/Vinyl';
import { PlayFrom } from '@/components/site/PlayFrom';
import { Catalogue, SiteFooter, SiteHeader, siteStyles as s, Sleeves, TrackList } from '@/components/site/Site';
import { allQueue, getStrain, getStrains } from '@/lib/content';
import { formatLabel, isPlaceholder, ph, totalIncubation, trackTime } from '@/lib/format';

export function generateStaticParams() {
  return getStrains().map((x) => ({ id: x.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const strain = getStrain((await params).id);
  if (!strain) return {};
  const who = isPlaceholder(strain.carrier) ? '' : ` by ${strain.carrier}`;
  const what = isPlaceholder(strain.title) ? strain.id : `${strain.title}${who}`;
  return {
    title: strain.id,
    description: `${what}. ${ph(strain.strainType, 'Genre')}. Highly contagious.`,
    openGraph: { images: [{ url: `/og/${strain.id}.png`, width: 1200, height: 630, alt: `${strain.id}, FVC RECORDS` }] },
  };
}

/** A release: the picture(s), what it is, Play, the tracks, the pressing. Nothing else. */
export default async function StrainPage({ params }: { params: Promise<{ id: string }> }) {
  const strain = getStrain((await params).id);
  if (!strain) notFound();
  const queue = allQueue();
  const tracks = [...strain.sideA, ...strain.sideB];
  const srcs = tracks.map((t) => t.audio).filter((x): x is string => !!x);
  const sideTitle = (k: 'A' | 'B') => strain.sideTitles?.[k] ?? `Side ${k}${strain.sides?.[k] ? ` — ${strain.sides[k]}` : ''}`;
  const textLabel = (k: 'A' | 'B'): TextLabel => {
    const [side, name] = sideTitle(k).split(' — ');
    return { side: side.toUpperCase(), name: (name ?? '').toUpperCase(), tracks: (k === 'A' ? strain.sideA : strain.sideB).map((t) => ({ no: `${k}${t.no}`, title: t.title.toUpperCase(), time: trackTime(t) })) };
  };
  const links = [
    ['Listen', strain.links.listen],
    ['Buy', strain.links.buy],
    ['Bandcamp', strain.links.bandcamp],
  ].filter((l): l is [string, string] => !!l[1]);
  const others = getStrains().filter((x) => x.id !== strain.id);
  const vinyl = strain.vinyl && strain.formats.some((f) => f.endsWith('vinyl')) ? strain.vinyl : null;

  return (
    <div className={s.page}>
      <SiteHeader current="/strains" />
      <main id="main">
        <section className={s.detailTop}>
          <Sleeves strain={strain} />
          <div className={s.detailMeta}>
            <p className={s.kicker}>
              {strain.id} · {ph(strain.strainType, 'Genre')} · {strain.formats.map(formatLabel).join(', ')}
            </p>
            <h1 className={s.heroTitle}>{isPlaceholder(strain.title) ? strain.id : strain.title}</h1>
            {!isPlaceholder(strain.carrier) && <p className={s.heroSub}>{strain.carrier}</p>}
            {!isPlaceholder(strain.blurb) && <p className={s.prose}>{strain.blurb}</p>}
            <dl className={s.facts}>
              <div>
                <dt>Tracks</dt>
                <dd>{tracks.length}</dd>
              </div>
              <div>
                <dt>Length</dt>
                <dd>{totalIncubation(strain)}</dd>
              </div>
              <div>
                <dt>Seed</dt>
                <dd>{strain.seed}</dd>
              </div>
            </dl>
            <div className={s.heroActions} style={{ justifyContent: 'flex-start' }}>
              <PlayFrom queue={queue} srcs={srcs} label={strain.id} text="Play the record" />
              {links.map(([label, href]) => (
                <a key={label} href={href} className={s.link} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              ))}
              <ShareButton title={`${strain.id}, FVC RECORDS`} className={s.link} />
              {strain.coverStyle === 'colony' && (
                <Link href={`/lab/colony/?seed=${strain.seed}&pal=${strain.palette ?? 'robotron'}`} className={s.link}>
                  Grow it in the Lab
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className={s.section} aria-labelledby="tracks-h">
          <div>
            <h2 id="tracks-h" className={s.h2}>
              Tracks
            </h2>
          </div>
          <TrackList strain={strain} queue={queue} />
        </section>

        {vinyl && (
          <section className={s.section} aria-labelledby="pp-h">
            <div>
              <h2 id="pp-h" className={s.h2}>
                The record
              </h2>
              <p className={s.note}>
                Pressing Nº {vinyl.seed}, {vinyl.base} base, {vinyl.palette} splat
              </p>
            </div>
            {vinyl.label === 'text' ? (
              <div className={s.records}>
                {(['A', 'B'] as const)
                  .filter((k) => (k === 'A' ? strain.sideA : strain.sideB).length)
                  .map((k) => (
                    <VinylRecord key={k} seed={vinyl.seed} base={vinyl.base} pal={vinyl.palette} catalog={strain.id} size={520} text={textLabel(k)} side={k} />
                  ))}
              </div>
            ) : (
              <div className={s.records} style={{ gridTemplateColumns: '1fr' }}>
                <VinylRecord seed={vinyl.seed} base={vinyl.base} pal={vinyl.palette} labelSeed={strain.seed + 3} catalog={strain.id} size={560} />
              </div>
            )}
          </section>
        )}

        {others.length > 0 && (
          <section className={s.section} aria-labelledby="more-h">
            <div>
              <h2 id="more-h" className={s.h2}>
                More releases
              </h2>
            </div>
            <Catalogue strains={others} queue={queue} />
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
