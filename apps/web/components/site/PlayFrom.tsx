'use client';

import { usePlayer } from '@/components/player/PlayerProvider';
import type { QueueTrack } from '@/lib/content';
import s from './site.module.css';

/**
 * Play the shared queue from the first track whose src is in `srcs` (a release or one side);
 * shows Pause while any of those tracks is playing.
 */
export function PlayFrom({ queue, srcs, label, text = 'Play' }: { queue: QueueTrack[]; srcs: string[]; label: string; text?: string }) {
  const p = usePlayer();
  const start = queue.findIndex((t) => srcs.includes(t.src));
  if (start < 0) return null;
  const active = p.playing && !!p.track && srcs.includes(p.track.src);
  return (
    <button type="button" className={s.btn} aria-label={`${active ? 'Pause' : 'Play'} ${label}`} onClick={() => (active ? p.toggle() : p.playQueue(queue, start))}>
      <span aria-hidden="true">{active ? '▮▮' : '▶'}</span>
      {active ? 'Pause' : text}
    </button>
  );
}
