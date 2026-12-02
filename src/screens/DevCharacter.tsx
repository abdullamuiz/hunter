// Dev-only gallery (/dev/character): the hunter figure at every build and rank.
import { HunterFigure } from '@/components/character/HunterFigure';
import { rankStages } from '@/engine/physique';

const PROFILES = [
  { sex: 'male' as const, heightCm: 160, startWeightKg: 86, goalWeightKg: 58, name: 'Male · 160 cm · 86 → 58 kg' },
  { sex: 'female' as const, heightCm: 162, startWeightKg: 78, goalWeightKg: 56, name: 'Female · 162 cm · 78 → 56 kg' },
  { sex: 'male' as const, heightCm: 178, startWeightKg: 60, goalWeightKg: 70, name: 'Male · 178 cm · skinny start 60 → 70 kg' },
];

export default function DevCharacter() {
  return (
    <main className="app-main">
      <div className="wrap">
        {PROFILES.map((p) => (
          <section key={p.name} className="win" style={{ padding: 12 }}>
            <div className="lbl">{p.name}</div>
            <div style={{ display: 'flex', gap: 2, overflowX: 'auto' }}>
              {rankStages(p).filter((_, i) => !new URLSearchParams(location.search).has('pair') || i === 0 || i === 3 || i === 5).map((s, i) => (
                <div key={s.rank} className="center">
                  <HunterFigure sex={p.sex} build={s.build} rank={s.rank} height={new URLSearchParams(location.search).has("big") ? 420 : 170} flame={i ? 1 : 0} eyes={i > 1 ? 1 : 0} aura={i > 0} />
                  <div className="mono" style={{ fontSize: 10 }}>{s.rank} · {s.kg}kg</div>
                </div>
              ))}
            </div>
          </section>
        ))}
        <section className="win" style={{ padding: 12, display: 'flex', gap: 8 }}>
          {rankStages(PROFILES[0]).map((s) => <HunterFigure key={s.rank} sex="male" build={s.build} rank={s.rank} crop="portrait" height={52} eyes={s.rank === 'S' ? 1 : 0} />)}
        </section>
      </div>
    </main>
  );
}
