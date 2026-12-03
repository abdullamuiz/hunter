import { useHunter } from '@/store/useHunter';
import { SystemWindow } from '@/components/SystemWindow';
import { ProgressBar } from '@/components/ProgressBar';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { TickRow } from '@/components/SideQuests';
import { QUESTS } from '@/data';
import { hydroStatus, litres, maxCups } from '@/engine/hydration';
import { todayCupTarget } from '@/store/selectors';
import { VitalsMore } from './VitalsMore';

/** Vitals inside the Hunter page: water today, the water ticks, then reminders, XP rules and fasting history folded away. */
export function VitalsPanel() {
  const s = useHunter();
  const target = todayCupTarget(s.snapshot());
  const cups = s.today.cups;
  return (
    <>
      <SystemWindow tab="VITALS · HYDRATION">
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          <div>
            <div className="disp c-cyan num" style={{ fontSize: 40, lineHeight: 1 }} aria-label={`${cups} cups`}>{cups}</div>
            <div className="sub">/ {target} cups · {litres(target)} L</div>
          </div>
          <div style={{ flex: 1 }}>
            <ProgressBar value={cups / target} label="Water progress" height={9} />
            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 5 }}>{hydroStatus(cups, target)}{s.today.hydratedBuff ? ' · BUFF HYDRATED' : ''}</div>
          </div>
        </div>
        <div className="cups" role="group" aria-label="Cups">
          {Array.from({ length: Math.max(target, cups) }, (_, i) => (
            <button key={i} type="button" className={`cup ${i < cups ? 'on' : ''}`} aria-label={i < cups ? `Cup ${i + 1} logged` : `Log cup ${i + 1}`} onClick={() => i >= cups && void s.addCup()} />
          ))}
        </div>
        <div className="row">
          <Button variant="primary" style={{ flex: 1 }} disabled={cups >= maxCups(target)} onClick={() => void s.addCup()}>+ Cup (250 ml)</Button>
          <Button aria-label="Remove a cup" disabled={cups === 0} onClick={() => void s.removeCup()}>−</Button>
        </div>
        <div style={{ marginTop: 10 }}>
          <Segmented label="Day type" value={s.today.trainingDay ? 'T' : 'R'} onChange={(v) => void s.setTrainingDay(v === 'T')}
            options={[{ value: 'T', label: `Training day · ${s.settings.hydroTargetTraining}` }, { value: 'R', label: `Rest day · ${s.settings.hydroTargetRest}` }]} />
        </div>
      </SystemWindow>

      <SystemWindow tight label="Water ticks">
        {QUESTS.vitals.map((q) => (
          <TickRow key={q.id} id={q.id} label={q.label} detail={q.detail ?? (q.id === 'morning_500' ? 'First thing, before coffee' : undefined)} xp={q.xp} on={!!s.today.ticks[q.id]} onToggle={() => void s.toggleTick(q.id)} />
        ))}
      </SystemWindow>

      <details className="win vmore">
        <summary>Reminders, XP rules and fasting history</summary>
        <VitalsMore />
      </details>
    </>
  );
}
