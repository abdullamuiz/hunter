import { useRef } from 'react';
import { GlowUp } from '@/components/character/GlowUp';
import { HunterAvatar } from '@/components/character/HunterAvatar';
import { Button } from '@/components/Button';
import { buildFor } from '@/engine/physique';
import { resizeImage } from '@/lib/avatar';
import type { StepProps } from './steps';
import { StartingStats } from './StartingStats';

/** "Your form": the glow-up reveal, then pick a profile picture (hunter portrait or own photo). */
export function FormStep({ d, up }: StepProps) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <GlowUp input={d} height={290} />
      <StartingStats d={d} />
      <div className="lbl" style={{ marginTop: 14 }}>Profile picture</div>
      <div className="row" style={{ alignItems: 'center', marginTop: 6 }}>
        <HunterAvatar photo={d.avatarPhoto} sex={d.sex} build={buildFor(d.startWeightKg, d.heightCm, 'E')} rank="E" size={56} label="Profile picture preview" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Button small onClick={() => file.current?.click()}>Upload a photo</Button>
          <Button small variant="ghost" disabled={!d.avatarPhoto} onClick={() => up({ avatarPhoto: undefined })}>Use my hunter portrait</Button>
        </div>
      </div>
      <input ref={file} type="file" accept="image/*" hidden aria-label="Choose a profile photo"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void resizeImage(f).then((u) => up({ avatarPhoto: u })); }} />
      <p className="note">Your portrait upgrades every time you rank up. A photo stays on this device only.</p>
    </>
  );
}
