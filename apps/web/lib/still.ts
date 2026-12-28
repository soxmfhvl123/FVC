import { color } from '@fvc/engine';
import type { CulturePoster } from './content';
import { COVER_VIEW, coverCulture, Culture, culturePath, dishFood, type Food, isSolid, penWidth, SPECIES, type SpeciesId } from './culture';

/* Cultures as SVG: thumbs, social cards, goods, records, downloads. No hooks, no DOM. */

/** Cells print in ink, or in white where the ground is too dark for ink. */
export function coverInks(ground: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16));
  const dark = 0.299 * r + 0.587 * g + 0.114 * b < 110;
  return dark ? { body: color.white, dust: color.ink } : { body: color.ink, dust: color.white };
}

const box = `${-COVER_VIEW} ${-COVER_VIEW} ${COVER_VIEW * 2} ${COVER_VIEW * 2}`;
/** The colony fully grown, as SVG markup (thumbs, social cards). */
export function cultureStill({ seed, species, spot }: CulturePoster['culture']) {
  const c = coverCulture(seed, species).run(20);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><path d="M${-COVER_VIEW} ${-COVER_VIEW}h${COVER_VIEW * 2}v${COVER_VIEW * 2}h${-COVER_VIEW * 2}z" fill="${spot}"/><path d="${culturePath(c)}" fill="${isSolid(SPECIES[species]) ? coverInks(spot).body : 'none'}" stroke="${coverInks(spot).body}" stroke-width="${penWidth(SPECIES[species])}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export const cultureUri = (c: CulturePoster['culture']) => `data:image/svg+xml;base64,${btoa(cultureStill(c))}`;


/** Names and one line each, in the order the Lab lists them. */
export const SPECIES_INFO: Record<SpeciesId, { name: string; note: string }> = {
  rod: { name: 'Rod', note: 'Packs side by side' },
  coccus: { name: 'Coccus', note: 'Round, splits in two' },
  vibrio: { name: 'Vibrio', note: 'A comma' },
  spirillum: { name: 'Spirillum', note: 'Corkscrews about' },
  chain: { name: 'Chain', note: 'Beads that never let go' },
  filament: { name: 'Filament', note: 'Long threads, in bundles' },
  square: { name: 'Square', note: 'Tiles the plate' },
  star: { name: 'Star', note: 'Five arms' },
  ring: { name: 'Ring', note: 'Nothing in the middle' },
  fork: { name: 'Fork', note: 'Splits at one end' },
  club: { name: 'Club', note: 'A drumstick' },
  comet: { name: 'Comet', note: 'Drags a tail' },
  pili: { name: 'Pili', note: 'Hair all over' },
  spring: { name: 'Spring', note: 'Coiled tight' },
};
export const SPECIES_IDS = Object.keys(SPECIES_INFO) as SpeciesId[];
/** The first six: numbered tracks pick from these, so adding species never changes a published one. */
export const CORE_SPECIES = SPECIES_IDS.slice(0, 6);

export const stroke = (species: SpeciesId) => ({ fill: 'none', strokeWidth: penWidth(SPECIES[species]), strokeLinecap: 'round', strokeLinejoin: 'round' }) as const;

/** A small colony, for a track that is only a number. */
export function seedPath(seed: number) {
  const species = CORE_SPECIES[Math.floor(seed / 7) % CORE_SPECIES.length];
  const c = new Culture({ seed, species, food: dishFood(10, seed), hw: 15, hh: 15, max: 80, founders: 4 }).run(16);
  return { species, d: culturePath(c) };
}

/** Colonies on a disc of radius 100 between `inner` and `outer`: one path per ink. */
const discs = new Map<string, string[]>();
export function discPaths(seed: number, species: SpeciesId, inks: number, inner = 42, outer = 95) {
  const key = [seed, species, inks, inner, outer].join();
  let out = discs.get(key);
  if (!out) {
    const k = SPECIES[species].r * 0.9;
    const food: Food = (x, y) => Math.max(inner + k - Math.hypot(x, y), Math.hypot(x, y) - outer + k);
    const c = new Culture({ seed, species, food, hw: 100, hh: 100, max: 1100, founders: 34 }).run(9);
    out = Array.from({ length: inks }, (_, q) => culturePath(c, (i) => c.line[i] % inks === q));
    if (discs.size > 40) discs.clear();
    discs.set(key, out);
  }
  return out;
}
