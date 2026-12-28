'use client';

import { color } from '@fvc/engine';
import { useState } from 'react';
import { CultureCanvas } from '@/components/culture/CultureCanvas';
import type { SpeciesId } from '@/lib/culture';
import { coverInks } from '@/lib/still';
import { randomSeed } from '@/lib/useUrlState';

const SLOGANS: { text: string; ground: string; species: SpeciesId }[] = [
  { text: 'CATCH IT', ground: color.magenta, species: 'vibrio' },
  { text: 'HIGHLY CONTAGIOUS', ground: color.ink, species: 'rod' },
  { text: 'SPREAD', ground: color.acid, species: 'coccus' },
];

/** Slogans that bacteria grow into, one species and one ground each. */
export function BannerSeries() {
  const [seed, setSeed] = useState(7);
  return (
    <section aria-label="Slogans" className="fvc-banners">
      <div className="fvc-banners-head">
        <span className="fvc-note">Outbreak banners</span>
        <button type="button" className="fvc-btn" style={{ background: color.white }} onClick={() => setSeed(randomSeed())}>
          Grow again
        </button>
      </div>
      {SLOGANS.map((b, i) => {
        const inks = coverInks(b.ground);
        const dark = b.ground === color.ink;
        return (
          <div key={b.text} className="fvc-banner" style={{ background: b.ground }}>
            <CultureCanvas kind="word" text={b.text} seed={seed + i} species={b.species} ink={dark ? color.acid : inks.body} {...(dark ? {} : inks)} label={`Bacteria growing into the words ${b.text}`} />
          </div>
        );
      })}
    </section>
  );
}
