import { color } from '@fvc/engine';
import { isSolid, SPECIES, type SpeciesId } from '@/lib/culture';
import { discPaths, SPECIES_INFO, stroke } from '@/lib/still';
import { type BaseName, type PalName, VINYL_BASES, vinylColours } from './Vinyl';

export interface RecordLabel {
  catalog: string;
  /** e.g. "This Side A" */
  side: string;
  /** e.g. "RAVE" */
  name: string;
}

/** A 12" whose splatter is alive: every founder cell became a colony in one of four inks. */
export function CultureRecord({ seed, species, base, pal, label }: { seed: number; species: SpeciesId; base: BaseName; pal: PalName; label?: RecordLabel }) {
  const { c, l } = vinylColours(base, pal);
  return (
    <svg viewBox="-100 -100 200 200" role="img" aria-label={`${label ? `${label.catalog}, ${label.side}${label.name ? `, ${label.name}` : ''}. ` : ''}Vinyl record, pressing ${seed}, patterned with ${SPECIES_INFO[species].name.toLowerCase()} colonies`} style={{ display: 'block', width: '100%', height: '100%' }}>
      <circle r="98" fill={VINYL_BASES[base]} />
      <clipPath id="rec-edge">
        <circle r="98" />
      </clipPath>
      <g clipPath="url(#rec-edge)">
      {discPaths(seed, species, 4).map((d, i) => (
        <path key={i} suppressHydrationWarning d={d} stroke={c[i]} {...stroke(species)} fill={isSolid(SPECIES[species]) ? c[i] : 'none'} />
      ))}
      </g>
      {[92, 80, 68, 56, 46].map((r) => (
        <circle key={r} r={r} fill="none" stroke={color.ink} strokeOpacity="0.35" strokeWidth="0.35" />
      ))}
      <circle r="35" fill={l} />
      <text y="-14" textAnchor="middle" fontFamily="Instrument Sans, sans-serif" fontWeight="600" fontSize="7" fill={color.ink}>
        {label?.catalog ?? 'FVC Records'}
      </text>
      <text y={label ? 14 : 20} textAnchor="middle" fontFamily="Instrument Sans, sans-serif" fontSize="5" fill={color.ink}>
        {label?.side ?? `Pressing ${seed}`}
      </text>
      {label?.name && (
        <text y="22" textAnchor="middle" fontFamily="Instrument Sans, sans-serif" fontWeight="600" fontSize="7" fill={color.ink}>
          {label.name}
        </text>
      )}
      <circle r="2.2" fill={color.grey} />
    </svg>
  );
}
