'use client';

import { color } from '@fvc/engine';
import { useMemo } from 'react';
import type { QueueTrack } from '@/lib/content';
import { trackName } from '@/lib/format';
import { seedPath, stroke } from '@/lib/still';
import { usePlayer } from './PlayerProvider';
import s from './player.module.css';

const PHASE_DOT = { FEVER: color.spot, DORMANT: '#8F8E8A' } as const;

/**
 * A track in a tracklist; plays (or pauses) it in the global queue.
 * Tracks with a seed show their colony and #number instead of a title (FVC-002);
 * hidden tracks read #???? until they have been played.
 */
/** A numbered track's colony: the number is the seed, so each has its own. */
function SeedCulture({ seed }: { seed: number }) {
  const { species, d } = useMemo(() => seedPath(seed), [seed]);
  return (
    <svg viewBox="-13 -13 26 26" width={30} height={30} aria-hidden="true" style={{ display: 'block', margin: '-5px 0' }}>
      {/* Node and browsers round sin/cos differently, so the same seed drifts; keep the server drawing */}
      <path suppressHydrationWarning d={d} stroke="currentColor" {...stroke(species)} />
    </svg>
  );
}

export function TrackButton({ queue, index }: { queue: QueueTrack[]; index: number }) {
  const p = usePlayer();
  const t = queue[index];
  const current = p.track?.src === t.src;
  const playing = current && p.playing;
  const revealed = p.revealed.has(t.src) || playing;
  const name = trackName(t, revealed);

  return (
    <button type="button" className={`${s.track} ${current ? s.trackOn : ''}`} onClick={() => p.playQueue(queue, index)} aria-label={`${playing ? 'Pause' : 'Play'} ${name}${t.phase ? `, ${t.phase.toLowerCase()}` : ''}`} aria-pressed={playing}>
      <span className={s.trackIcon} aria-hidden="true">
        {playing ? '▮▮' : '▶'}
      </span>
      {t.seed == null ? (
        name
      ) : (
        <span className={s.seedTitle} aria-hidden="true">
          {t.hidden && !revealed ? <span className={s.seedUnknown}>?</span> : <SeedCulture seed={t.seed} />}
          <span>{name}</span>
        </span>
      )}
      {t.phase && <span className={s.phaseDot} style={{ background: PHASE_DOT[t.phase] }} aria-hidden="true" title={t.phase} />}
    </button>
  );
}
