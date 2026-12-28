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

/** One line: the name, four links, Seoul time. `over`: white, on top of the key visual. */
export function SiteHeader({ current, over }: { current?: string; over?: boolean }) {
  return (
    <header className={`${s.header} ${over ? s.over : ''}`}>
      <Link href="/" className={s.logo}>
        FVC Records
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

/** The record: each side's cover (same size, side by side) with its own tracks under it. */
export function Sides({ strain: st, queue }: { strain: Strain; queue: QueueTrack[] }) {
  const ks = (['A', 'B'] as const).filter((k) => st.posters?.[k]);
  if (!ks.length)
    return (
      <div className={s.sides}>
        <Cover strain={st} />
        <TrackList strain={st} queue={queue} />
      </div>
    );
  return (
    <div className={s.sides}>
      {ks.map((k) => (
        <section key={k} aria-label={sideTitle(st, k)}>
          <div className={s.media}>
            <PosterMedia poster={st.posters![k]!} />
          </div>
          <TrackList strain={st} queue={queue} only={k} />
        </section>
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
export function TrackList({ strain: st, queue, only }: { strain: Strain; queue: QueueTrack[]; only?: 'A' | 'B' }) {
  const sides = (['A', 'B'] as const).filter((k) => (!only || k === only) && (k === 'A' ? st.sideA : st.sideB).length);
  const sided = !!only || sides.length > 1 || !!st.sides;
  return (
    <div className={sides.length > 1 ? s.row2 : undefined}>
      {sides.map((k) => {
        const tracks = k === 'A' ? st.sideA : st.sideB;
        return (
          <div key={k}>
            {sided && <h2 className={s.side}>{sideTitle(st, k)}</h2>}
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
