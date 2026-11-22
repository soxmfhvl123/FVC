'use client';

import { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from '@/lib/hooks';

/**
 * Muted looping clip that plays only while on screen; with reduced motion it stays on its
 * still frame. Always mounted so the on-screen observer has an element to watch.
 */
export function LoopVideo({ src, still, label, className }: { src: string; still: string; label?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (inView && !reduce) v.play().catch(() => {});
    else v.pause();
  }, [inView, reduce]);
  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={still}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      width={640}
      height={640}
    />
  );
}
