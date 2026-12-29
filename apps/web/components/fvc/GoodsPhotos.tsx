import type { Good, GoodPhoto } from '@/lib/content';
import s from './goods.module.css';

/** Follows the page's grid: as many 300px columns as fit. */
const SIZES = '(max-width: 615px) 100vw, (max-width: 915px) 50vw, (max-width: 1215px) 34vw, 25vw';

function Shot({ photo, lazy, className }: { photo: GoodPhoto; lazy: boolean; className?: string }) {
  return (
    // static export has no image optimiser; the sizes are made by hand
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={photo.fallback}
      srcSet={photo.widths.map((w) => `${photo.base}-${w}.${photo.formats[0]} ${w}w`).join(', ')}
      sizes={SIZES}
      width={1600}
      height={1600}
      alt={photo.alt}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
    />
  );
}

/**
 * Two square shots of one item. With a mouse, pointing at the card (or tabbing to the photo)
 * shows the second; on touch they sit side by side and swipe.
 */
export function GoodsPhotos({ good, eager }: { good: Good & { images: NonNullable<Good['images']> }; eager: boolean }) {
  return (
    <div className={s.photos} style={{ background: good.background }} tabIndex={0} role="group" aria-label={`${good.name}, 2 photos`}>
      <Shot photo={good.images.main} lazy={!eager} />
      <Shot photo={good.images.hover} lazy className={s.second} />
    </div>
  );
}
