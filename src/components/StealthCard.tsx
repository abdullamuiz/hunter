import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { fastingOff } from '@/engine/healthFlags';
import { HUNGER_SOS_LABEL, MIN_CUPS, STAGES, XP_CAP_HOURS, evaluateStages, fastHours, nextStage, shouldBreakNow } from '@/engine/fasting';
import { localHHMM } from '@/engine/time';
import { SystemWindow } from './SystemWindow';
import { PortalRing } from './PortalRing';
import { Button } from './Button';

export function StealthCard() {
  const f = useHunter((s) => s.activeFast);
  const cutoff = useHunter((s) => s.settings.cutoff);
  const { lastBite, breakFast, hungerSos } = useHunter.getState();
  const off = useHunter((s) => fastingOff(s.profile.healthFlags));
  const t = useNow(30_000);
  if (off) return (
    <SystemWindow tab="STEALTH MODE · FASTING" tabTone="v">
      <p className="sub">Stealth Mode is off for your health flags. Eat on a regular schedule inside your eating window; nothing here rewards going without food.</p>
    </SystemWindow>
  );
  const h = f ? fastHours(f, t) : 0;
  const pending = f ? evaluateStages(f, t).pending.map((x) => x.h) : [];
  const ns = f ? nextStage(f, t) : undefined;
  const breakNow = f ? shouldBreakNow(f, t) : false;
  return (
    <SystemWindow tab="STEALTH MODE · FASTING" tabTone="v" red={breakNow}>
      <div className="portal">
        <PortalRing violet pct={h / XP_CAP_HOURS} big={`${h.toFixed(1)}h`} small={f ? (h >= 12 ? 'STEALTH' : 'FASTING') : 'NOT FASTING'} label="Fasting hours" />
        <div className="dq-head">
          <div className="dq-name">{breakNow ? 'Break your fast now' : f ? (h >= XP_CAP_HOURS ? 'Stealth Max — XP complete' : `Next: ${ns?.name ?? '—'} at ${ns?.h ?? ''} h`) : 'Fast not started'}</div>
          <div className="dq-meta">{f ? `Started ${localHHMM(f.startedAt)}` : `Auto-starts at ${cutoff} cut-off`}</div>
          <div className="dq-meta" aria-label="Water during fast">Water during fast: {f?.cupsDuring ?? 0} / {MIN_CUPS} cups{pending.length ? ' — stage XP waiting for water' : ''}</div>
        </div>
      </div>
      <div className="stages">
        {STAGES.map((st) => {
          const on = f?.stagesAwarded.includes(st.h);
          const pend = pending.includes(st.h);
          return (
            <div key={st.h} className={`stg ${on ? 'on' : pend ? 'pend' : ''}`} aria-label={`${st.name}: ${on ? 'earned' : pend ? 'waiting for water' : 'locked'}`}>
              <b>{st.h}h</b>+{st.xp}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <Button style={{ flex: 1 }} onClick={() => void lastBite()}>Last bite</Button>
        <Button variant="primary" style={{ flex: 1 }} disabled={!f} onClick={() => void breakFast()}>Break fast</Button>
      </div>
      <Button variant="ghost" full style={{ marginTop: 8 }} disabled={!f} onClick={() => void hungerSos()} aria-describedby="sos-note">Hunger SOS · no penalty</Button>
      <p id="sos-note" className="note">{HUNGER_SOS_LABEL}. Ends the fast and keeps earned XP.</p>
    </SystemWindow>
  );
}
