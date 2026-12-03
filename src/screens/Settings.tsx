import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { SystemWindow } from '@/components/SystemWindow';
import { HealthFlagsForm } from '@/components/HealthFlagsForm';
import { Button } from '@/components/Button';
import { TextField } from './onboarding/fields';
import { EquipmentStep } from './onboarding/steps';
import { TrainingSettings } from '@/components/training/TrainingSettings';
import { PlanSettings } from '@/components/settings/PlanSettings';
import { DISCLAIMER } from '@/engine/guardrails';
import { downloadText } from '@/lib/ics';
import { validateBackup, type Backup } from '@/lib/backup';
import { navigate } from '@/lib/router';
import { useCloud } from '@/cloud/state';
import { ThemePicker } from '@/components/ThemeSwitch';
import { CommitPicker } from '@/components/settings/CommitPicker';
import { questDaysOf } from '@/engine/commitment';
import type { Settings } from '@/engine/types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = `t-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return <div className="fld"><label htmlFor={id}>{label}</label><input id={id} className="inp" type="time" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} /></div>;
}

export function SettingsScreen() {
  const s = useHunter();
  const signedIn = useCloud((c) => !!c.user);
  /** Cloud first (so the old hunter can't be pulled back), then this device, then back to step 1 of registration. */
  const startOver = async () => {
    if (signedIn) {
      try {
        const { wipeMyCloud } = await import('@/cloud/runtime');
        await wipeMyCloud();
      } catch {
        s.toast('Could not reach the cloud. Go online and try again: nothing was deleted.', 'red');
        return;
      }
    }
    sessionStorage.removeItem('hp-onboarding-step');
    await s.resetAll();
    navigate('quest');
  };
  const st = s.settings;
  const set = (p: Partial<Settings>) => void s.updateSettings(p);
  const [pending, setPending] = useState<Backup | null>(null);
  const [confirm, setConfirm] = useState<'reset' | 'onboarding' | null>(null);
  const [supps, setSupps] = useState(s.kv.supplements.join(', '));

  const exportJson = async () => downloadText(`hunter-backup-${s.today.date}.json`, JSON.stringify(await s.exportBackup(), null, 1), 'application/json');
  const pick = async (f?: File) => {
    if (!f) return;
    try {
      const b = JSON.parse(await f.text());
      if (validateBackup(b)) setPending(b);
      else s.toast('Not a Hunter Protocol backup (schemaVersion 2)', 'red');
    } catch {
      s.toast('Could not read that file', 'red');
    }
  };

  return (
    <>
      <SystemWindow tab="APPEARANCE">
        <ThemePicker inSettings />
      </SystemWindow>
      <SystemWindow tab="QUEST DAYS · COMMITMENT">
        <CommitPicker value={questDaysOf(st)} onChange={(d) => set({ questDays: d })} />
      </SystemWindow>
      <SystemWindow tab="SCHEDULE">
        <div className="fld"><span className="fl">Gate training days</span>
          <div className="row">{DAYS.map((d, i) => (
            <button key={d} type="button" className="chip" style={{ minHeight: 44, minWidth: 44 }} aria-pressed={st.trainingDays.includes(i)}
              onClick={() => set({ trainingDays: st.trainingDays.includes(i) ? st.trainingDays.filter((x) => x !== i) : [...st.trainingDays, i].sort() })}>
              {st.trainingDays.includes(i) ? '✓ ' : ''}{d}
            </button>
          ))}</div>
        </div>
        <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <TimeField label="Training time" value={st.trainingTime} onChange={(v) => set({ trainingTime: v })} />
          <TimeField label="Food cut-off" value={st.cutoff} onChange={(v) => set({ cutoff: v })} />
          <TimeField label="Eating window start" value={st.eatWindow.start} onChange={(v) => set({ eatWindow: { ...st.eatWindow, start: v } })} />
          <TimeField label="Eating window end" value={st.eatWindow.end} onChange={(v) => set({ eatWindow: { ...st.eatWindow, end: v } })} />
          <TimeField label="Phone off" value={st.phoneOff} onChange={(v) => set({ phoneOff: v })} />
        </div>
      </SystemWindow>

      <SystemWindow tab="WATER TARGETS & REMINDERS">
        <div className="grid3">
          {([['Training cups', 'hydroTargetTraining'], ['Rest cups', 'hydroTargetRest'], ['Remind every (min)', 'hydroReminderEveryMin']] as const).map(([l, k]) => (
            <div key={k} className="fld"><label htmlFor={k}>{l}</label><input id={k} className="inp num" type="number" min={1} value={st[k]} onChange={(e) => parseInt(e.target.value) > 0 && set({ [k]: parseInt(e.target.value) })} /></div>
          ))}
        </div>
        <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <TimeField label="Reminders from" value={st.hydroReminderWindow.start} onChange={(v) => set({ hydroReminderWindow: { ...st.hydroReminderWindow, start: v } })} />
          <TimeField label="Reminders until" value={st.hydroReminderWindow.end} onChange={(v) => set({ hydroReminderWindow: { ...st.hydroReminderWindow, end: v } })} />
        </div>
      </SystemWindow>

      <SystemWindow tab="YOUR PLAN · DIET & LIFE STAGE (PRIVATE)">
        <PlanSettings />
      </SystemWindow>

      <SystemWindow tab="TRAINING · HOME OR GYM">
        <TrainingSettings />
      </SystemWindow>

      <SystemWindow tab="EQUIPMENT · PULL TRACK">
        <EquipmentStep d={{ equipment: s.profile.equipment } as never} up={(p) => p.equipment && void s.updateProfile({ equipment: p.equipment })} />
      </SystemWindow>

      <SystemWindow tab="PROFILE & HEALTH (PRIVATE)">
        <TextField label="Hunter name" value={s.profile.hunterName} onChange={(v) => void s.updateProfile({ hunterName: v })} />
        <HealthFlagsForm flags={s.profile.healthFlags} sex={s.profile.sex} onChange={(f) => void s.updateProfile({ healthFlags: f })} />
        <TextField area label="Supplements (comma separated — reminders only)" value={supps} onChange={setSupps} />
        <Button small onClick={() => void s.setSupplements(supps.split(',').map((x) => x.trim()).filter(Boolean))}>Save supplements</Button>
      </SystemWindow>

      <SystemWindow tab="BACKUP">
        <p className="sub">Your data lives on this device. Export a backup regularly.</p>
        <Button variant="primary" full style={{ marginTop: 10 }} onClick={() => void exportJson()}>Export backup (.json)</Button>
        <label className="btn full" style={{ marginTop: 8, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          Import backup…
          <input type="file" accept="application/json,.json" className="sr-only" aria-label="Import backup file" onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {pending && (
          <div className="win red" style={{ marginTop: 10, padding: 14 }} role="alertdialog" aria-label="Confirm import">
            <p className="sub">Replace ALL data on this device with the backup from {pending.exportedAt.slice(0, 10)}?</p>
            <div className="row" style={{ marginTop: 8 }}>
              <Button style={{ flex: 1 }} onClick={() => setPending(null)}>Cancel</Button>
              <Button variant="red" style={{ flex: 1 }} onClick={() => void s.importBackup(pending).then(() => { setPending(null); s.toast('Backup restored', 'teal'); })}>Replace</Button>
            </div>
          </div>
        )}
      </SystemWindow>

      <SystemWindow tab="SYSTEM">
        <div className="row">
          <Button style={{ flex: 1 }} onClick={() => navigate('shop')}>Shop</Button>
          <Button style={{ flex: 1 }} onClick={() => navigate('privacy')}>Privacy</Button>
          <Button style={{ flex: 1 }} onClick={() => navigate('credits')}>Credits</Button>
        </div>
        <Button full style={{ marginTop: 8 }} onClick={() => setConfirm('onboarding')}>Re-run onboarding</Button>
        <Button variant="red" full style={{ marginTop: 8 }} onClick={() => setConfirm('reset')}>Start over as a new hunter</Button>
        {confirm && (
          <div className="win red" style={{ marginTop: 10, padding: 14 }} role="alertdialog" aria-label="Confirm">
            <p className="sub">{confirm === 'reset' ? `Start over from registration as a brand-new hunter? This deletes all progress on this device${signedIn ? ' and your private cloud copy' : ''}. Guild memberships stay. Export a backup first if you might want it back.` : 'Run the Awakening again? Your progress is kept; starting steps are re-tested.'}</p>
            <div className="row" style={{ marginTop: 8 }}>
              <Button style={{ flex: 1 }} onClick={() => setConfirm(null)}>Cancel</Button>
              <Button variant="red" style={{ flex: 1 }} onClick={() => void (confirm === 'reset' ? startOver() : s.rerunOnboarding()).then(() => setConfirm(null))}>Confirm</Button>
            </div>
          </div>
        )}
        <p className="note" style={{ textAlign: 'left', marginTop: 12 }}>{DISCLAIMER}</p>
      </SystemWindow>
    </>
  );
}
