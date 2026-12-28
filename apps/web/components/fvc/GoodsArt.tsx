import { color } from '@fvc/engine';
import { COVER_VIEW as V, coverCulture, Culture, culturePath, fvcFood, type SpeciesId } from '@/lib/culture';
import { discPaths, stroke } from '@/lib/still';

const full = { display: 'block', width: '100%', height: 'auto' } as const;
const letters = (w: number, h: number, seed: number) => culturePath(new Culture({ seed, species: 'rod', food: fvcFood(w, h), hw: w / 2 + 4, hh: h / 2 + 4, max: 900, founders: 20 }).run(24));

/** Tote: FVC grown in bacteria, one ink on natural cloth. */
export function ToteArt() {
  return (
    <svg viewBox="0 0 500 500" role="img" aria-label="Tote bag printed with the letters FVC grown out of bacteria" style={full}>
      <rect width="500" height="500" fill={color.acid} />
      <path d="M190 150C190 20 310 20 310 150" fill="none" stroke={color.white} strokeWidth="15" />
      <path d="M96 140H404L416 462H84Z" fill={color.white} />
      <g transform="translate(250 304) scale(1.72)">
        <path d={letters(160, 76, 11)} stroke={color.ink} {...stroke('rod')} />
      </g>
    </svg>
  );
}

/** Slipmat: a swarm of corkscrews round the spindle. */
export function SlipmatArt() {
  return (
    <svg viewBox="0 0 500 500" role="img" aria-label="Black slipmat covered in white corkscrew bacteria" style={full}>
      <rect width="500" height="500" fill={color.red} />
      <g transform="translate(250 250) scale(2.2)">
        <circle r="100" fill={color.ink} />
        <path d={discPaths(12, 'spirillum', 1, 6, 97)[0]} stroke={color.white} {...stroke('spirillum')} />
        <circle r="2.6" fill={color.red} />
      </g>
    </svg>
  );
}

/** Sticker sheet: one species each, and the name. */
export function StickersArt() {
  const round: [SpeciesId, number, number, number, number, string, string][] = [
    ['coccus', 131, 128, 98, 5, color.ink, color.white],
    ['vibrio', 369, 128, 98, 417, color.yellow, color.ink],
    ['filament', 131, 372, 98, 1994, color.cobalt, color.white],
    ['spirillum', 369, 372, 98, 1991, color.acid, color.ink],
  ];
  return (
    <svg viewBox="0 0 500 500" role="img" aria-label="Sticker sheet: four round stickers with four kinds of bacteria, and an FVC sticker" style={full}>
      <defs>
        <clipPath id="g-st">
          <circle r={V} />
        </clipPath>
      </defs>
      <rect width="500" height="500" fill={color.magenta} />
      {round.map(([sp, x, y, r, seed, ground, body]) => (
        <g key={sp} transform={`translate(${x} ${y})`}>
          <circle r={r + 9} fill={color.white} />
          <g transform={`scale(${r / V})`} clipPath="url(#g-st)">
            <circle r={V} fill={ground} />
            <path d={culturePath(coverCulture(seed, sp).run(18))} stroke={body} {...stroke(sp)} />
          </g>
        </g>
      ))}
      <g transform="translate(250 250) rotate(-8)">
        <rect x="-116" y="-60" width="232" height="120" rx="60" fill={color.white} />
        <rect x="-108" y="-52" width="216" height="104" rx="52" fill={color.ink} />
        <g transform="scale(1.02)">
          <path d={letters(150, 62, 3)} stroke={color.white} {...stroke('rod')} />
        </g>
      </g>
    </svg>
  );
}
