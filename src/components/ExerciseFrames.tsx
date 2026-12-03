import { useEffect, useState } from 'react';
import { Person } from '@/components/icons';
import { EXERCISES } from '@/data';
import { usePrefersReducedMotion } from '@/lib/hooks';

export const frameSlug = (stepId: string): string | null => (EXERCISES.media.noFrames.includes(stepId) ? null : EXERCISES.media.map[stepId] ?? null);

/** 3-frame pose loop (CC BY-SA 4.0, Bryl Lim / Everkinetic). Reduced motion → frame 2, static. */
export function ExerciseFrames({ stepId, name, size = 220 }: { stepId: string; name: string; size?: number }) {
  const slug = frameSlug(stepId);
  const reduced = usePrefersReducedMotion();
  const [f, setF] = useState(2);
  useEffect(() => {
    if (!slug || reduced) return;
    const id = setInterval(() => setF((x) => (x % 3) + 1), 700);
    return () => clearInterval(id);
  }, [slug, reduced]);
  if (!slug)
    return (
      <div className="frames" style={{ maxWidth: size }} role="img" aria-label={`${name}: no pose frames — follow the written cues`}>
        <Person size={64} color="var(--border)" />
      </div>
    );
  const frame = reduced ? 2 : f;
  return (
    <div className="frames" style={{ maxWidth: size }}>
      <img src={`${import.meta.env.BASE_URL}exercises/${slug}/frame-${frame}.png`} alt={`${name} pose, frame ${frame} of 3`} width={size} height={size} loading="lazy" decoding="async" />
    </div>
  );
}
