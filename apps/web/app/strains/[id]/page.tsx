import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CultureRecord } from '@/components/fvc/CultureRecord';
import { ShareButton } from '@/components/fvc/ShareButton';
import { PlayFrom } from '@/components/site/PlayFrom';
import { Catalogue, SiteFooter, SiteHeader, siteStyles as s, Sides } from '@/components/site/Site';
import { allQueue, getStrain, getStrains, isCulturePoster } from '@/lib/content';
import { formatLabel, isPlaceholder, totalIncubation } from '@/lib/format';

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
    description: `${what}. ${isPlaceholder(strain.strainType) ? '' : `${strain.strainType}. `}Highly contagious.`,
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
          <h1 className={s.title}>{isPlaceholder(strain.title) ? strain.id : strain.title}</h1>
          <div className={s.detailMeta}>
            <p className={s.kicker}>
              {[strain.id, isPlaceholder(strain.strainType) ? '' : strain.strainType, strain.formats.map(formatLabel).join(', '), totalIncubation(strain)].filter(Boolean).join(' · ')}
            </p>
            {!isPlaceholder(strain.carrier) && <p className={s.who}>{strain.carrier}</p>}
            {!isPlaceholder(strain.blurb) && <p className={s.prose}>{strain.blurb}</p>}
            <div className={s.heroActions}>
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

        <Sides strain={strain} queue={queue} />

        {vinyl && (
          <section className={s.section} aria-labelledby="pp-h">
            <div>
              <h2 id="pp-h" className={s.h2}>
                The record
              </h2>
              <p className={s.note}>
                Pressing Nº {vinyl.seed}, {vinyl.base} base, {vinyl.palette} inks
              </p>
            </div>
            <div className={s.records}>
              {(['A', 'B'] as const)
                .filter((k) => (k === 'A' ? strain.sideA : strain.sideB).length)
                .map((k, i) => {
                  const [side, name = ''] = sideTitle(k).split(' — ');
                  const poster = strain.posters?.[k];
                  // each side is pressed with the bacteria of its own cover
                  const species = poster && isCulturePoster(poster) ? poster.culture.species : 'rod';
                  return <CultureRecord key={k} seed={vinyl.seed + i} species={species} base={vinyl.base} pal={vinyl.palette} label={{ catalog: strain.id, side, name }} />;
                })}
            </div>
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
