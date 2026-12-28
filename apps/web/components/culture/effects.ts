/** What happens to the picture after the culture is drawn (shaders in view.ts). */
export const EFFECTS = {
  none: 'None',
  trails: 'Trails',
  liquid: 'Liquid',
  contour: 'Contour',
  halftone: 'Halftone',
  bitmap: 'Bitmap',
  heat: 'Heat',
  scan: 'Scan',
  mirror: 'Mirror',
} as const;
export type EffectId = keyof typeof EFFECTS;
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[];
