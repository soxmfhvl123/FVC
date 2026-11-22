import { color, germ2, parseGenome } from '@fvc/engine';
import { LiveGerm } from '@/components/lab/LiveGerm';
import { isGermPoster, type Poster } from '@/lib/content';
import { LoopVideo } from './LoopVideo';

/** Paper behind germ covers (eye whites show it). */
export const GERM_PAPER = '#F2F1ED';

/** A side poster, moving: a looping clip, or a live germ (breathes, blinks, looks around). */
export function PosterMedia({ poster }: { poster: Poster }) {
  if (!isGermPoster(poster)) return <LoopVideo src={poster.video} still={poster.still} label={poster.alt} />;
  const g = parseGenome(poster.germ.g);
  if (!g) return null;
  return (
    <div style={{ background: GERM_PAPER, width: '100%', height: '100%' }}>
      <LiveGerm seed={poster.germ.seed} genome={g} N={90} two spot={poster.germ.spot} ink={color.ink} bg={GERM_PAPER} label={poster.alt} className="fvc-fill" />
    </div>
  );
}

/** A side poster, still and small (catalogue thumbs). */
export function PosterStill({ poster, size = 96 }: { poster: Poster; size?: number }) {
  if (!isGermPoster(poster)) {
    // static export: no image optimiser, the still is already small
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={poster.still} alt="" width={size} height={size} />;
  }
  const g = parseGenome(poster.germ.g);
  if (!g) return null;
  const G = germ2(poster.germ.seed, g, { N: 80 });
  return (
    <svg viewBox="0 0 300 300" width={size} height={size} aria-hidden="true" style={{ background: GERM_PAPER }}>
      <path d={G.spot} fill={poster.germ.spot} />
      <path d={G.ink} fill={color.ink} />
    </svg>
  );
}
