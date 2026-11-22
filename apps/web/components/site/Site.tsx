import Link from 'next/link';
import { Clock } from '@/components/fvc/Clock';
import { Cover } from '@/components/fvc/Cover';
import { TrackButton } from '@/components/player/TrackButton';
import { type QueueTrack, site, type Strain } from '@/lib/content';
import { formatLabel, isPlaceholder, totalIncubation, trackTime } from '@/lib/format';
import { PosterMedia, PosterStill } from './PosterMedia';
import { PlayFrom } from './PlayFrom';
import s from './site.module.css';

export { s as siteStyles };

const NAV = [
  ['Releases', '/strains'],
  ['Lab', '/lab'],
  ['Goods', '/goods'],
  ['About', '/about'],
] as const;

/** One line: the FVC dish, four links, Seoul time. */
export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className={s.header}>
      <Link href="/" className={`fvc-dish ${s.logo}`} aria-label="FVC Records, home">
        FVC
      </Link>
      <nav aria-label="Main" className={s.nav}>
        {NAV.map(([t, href]) => (
          <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}>
            {t}
          </Link>
        ))}
      </nav>
      <span className={s.city}>
        {site.city} <Clock format="short" />
      </span>
    </header>
  );
}

/** One line of links and the legal line. Leaves room for the player bar. */
export function SiteFooter() {
  const links: [string, string][] = [
    ['Outbreaks', '/outbreaks'],
    ['Submit a sample', '/submit'],
    ['Spread Report', '/spread-report'],
  ];
  if (site.social.instagram) links.push(['Instagram', site.social.instagram]);
  return (
    <footer className={s.footer}>
      <span className={s.footBrand}>Fat Virus Carrier Records</span>
      {links.map(([t, href]) =>
        href.startsWith('http') ? (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            {t}
          </a>
        ) : (
          <Link key={href} href={href}>
            {t}
          </Link>
        ),
      )}
      <span className={s.legal}>
        ©2026 {site.name} · {site.domain} · {site.city}
      </span>
    </footer>
  );
}

const artist = (st: Strain) => (isPlaceholder(st.carrier) ? '' : st.carrier);
export const srcsOf = (st: Strain) => [...st.sideA, ...st.sideB].map((t) => t.audio).filter((x): x is string => !!x);
export const sideTitle = (st: Strain, k: 'A' | 'B') => st.sideTitles?.[k] ?? `Side ${k}${st.sides?.[k] ? ` — ${st.sides[k]}` : ''}`;

/** A small square of a release: its first poster, else its cover. */
export function Thumb({ strain: st }: { strain: Strain }) {
  const p = st.posters?.A ?? st.posters?.B;
  return <div className={s.media}>{p ? <PosterStill poster={p} /> : <Cover strain={st} />}</div>;
}

/** The two side posters as overlapping sleeves (A large top left, B smaller bottom right). */
export function Sleeves({ strain: st }: { strain: Strain }) {
  const ks = (['A', 'B'] as const).filter((k) => st.posters?.[k]);
  if (!ks.length) return <Cover strain={st} />;
  return (
    <div className={s.sleeves}>
      {ks.map((k, i) => (
        <figure key={k} className={i === 0 ? s.sleeveA : s.sleeveB}>
          <div className={s.media}>
            <PosterMedia poster={st.posters![k]!} />
          </div>
          <figcaption>{sideTitle(st, k)}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Catalogue: one row per release (no., thumb, title, artist, formats, length, play). */
export function Catalogue({ strains, queue }: { strains: Strain[]; queue: QueueTrack[] }) {
  return (
    <table className={s.catalogue}>
      <caption className="sr-only">FVC releases</caption>
      <tbody>
        {strains.map((st) => (
          <tr key={st.id}>
            <td className={s.catNo}>{st.id}</td>
            <td className={s.catThumb}>
              <Thumb strain={st} />
            </td>
            <td className={s.catTitle}>
              <Link href={`/strains/${st.id}`}>{isPlaceholder(st.title) ? st.id : st.title}</Link>
            </td>
            <td>{artist(st)}</td>
            <td className={s.catMeta}>
              {st.formats.map(formatLabel).join(', ')} · {totalIncubation(st)}
            </td>
            <td style={{ textAlign: 'right' }}>
              <PlayFrom queue={queue} srcs={srcsOf(st)} label={st.id} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Tracklist, one column per side: number, title (plays), BPM, length. */
export function TrackList({ strain: st, queue }: { strain: Strain; queue: QueueTrack[] }) {
  const sides = (['A', 'B'] as const).filter((k) => (k === 'A' ? st.sideA : st.sideB).length);
  const sided = sides.length > 1 || !!st.sides;
  return (
    <div className={sides.length > 1 ? s.row2 : undefined}>
      {sides.map((k) => {
        const tracks = k === 'A' ? st.sideA : st.sideB;
        return (
          <div key={k}>
            {sided && <h3 className={s.side}>{sideTitle(st, k)}</h3>}
            <ol className={s.tracks}>
              {tracks.map((t) => {
                const i = queue.findIndex((q) => q.src === t.audio);
                return (
                  <li key={t.no} className={s.track}>
                    <span className={s.num}>
                      {sided ? k : ''}
                      {t.no}
                    </span>
                    <span>{i >= 0 ? <TrackButton queue={queue} index={i} /> : t.title}</span>
                    <span className={s.bpm} aria-label={t.bpm ? `${t.bpm} BPM` : t.bpm === null ? 'no beat' : undefined}>
                      {t.bpm ?? (t.bpm === null ? '—' : '')}
                    </span>
                    <span className={s.time}>{trackTime(t)}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </div>
  );
}
