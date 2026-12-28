import { color } from '@fvc/engine';

/* Record colours, shared by the Pressing Plant and release pages. */

export const VINYL_BASES = { smoke: '#2A2A2A', clear: '#CFCFC8', black: color.ink, white: color.white, silver: '#A8AAAD' } as const;
export const VINYL_PALETTES = {
  outbreak: { n: 'Outbreak', c: [color.ink, color.spot, color.acid, color.white], l: color.spot },
  photocopy: { n: 'Photocopy', c: [color.ink, '#6A6A6A', '#B5B5B0', color.white], l: color.white },
  riso: { n: 'Riso', c: [color.cobalt, color.magenta, color.yellow, color.spot], l: color.yellow },
  acid: { n: 'Acid', c: [color.acid, '#5E6064', color.acid, '#E4E5E7'], l: color.paper },
} as const;
export type BaseName = keyof typeof VINYL_BASES;
export type PalName = keyof typeof VINYL_PALETTES;

/** Palette swap on a black base so the first splat colour stays visible (as in the Lab board). */
export function vinylColours(base: BaseName, pal: PalName) {
  const p = VINYL_PALETTES[pal];
  const c: string[] = [...p.c];
  if (base === 'black') return { c: [c[3], c[1], c[2], c[0] === color.ink ? '#6A6A6A' : c[0]], l: p.l, n: p.n };
  return { c, l: p.l, n: p.n };
}
