import { CultureCanvas } from '@/components/culture/CultureCanvas';
import { isCulturePoster, type Poster } from '@/lib/content';
import { coverInks, cultureUri } from '@/lib/still';
import { LoopVideo } from './LoopVideo';

/** A side's cover, moving: a live colony of its own species, or a looping clip. */
export function PosterMedia({ poster }: { poster: Poster }) {
  if (!isCulturePoster(poster)) return <LoopVideo src={poster.video} still={poster.still} label={poster.alt} />;
  const { seed, species, spot } = poster.culture;
  return (
    <div role="img" aria-label={poster.alt} style={{ position: 'relative', background: spot, width: '100%', height: '100%' }}>
      <CultureCanvas kind="cover" seed={seed} species={species} {...coverInks(spot)} />
    </div>
  );
}

/** A side's cover, still and small (catalogue). */
export function PosterStill({ poster, size = 96 }: { poster: Poster; size?: number }) {
  // static export: no image optimiser, and these are tiny
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={isCulturePoster(poster) ? cultureUri(poster.culture) : poster.still} alt="" width={size} height={size} />;
}
