import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { copyText } from '@/lib/clipboard';
import { last7Report, todayReport } from '@/lib/reportData';
import { MEAL_TAGS } from '@/engine/guardrails';
import { Sheet } from './Sheet';
import { Segmented } from './Segmented';
import { Button } from './Button';
import { TextField, NumField } from '@/screens/onboarding/fields';

const SCALE = [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }));

export function JournalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useHunter();
  const existing = s.journals.find((j) => j.date === s.today.date);
  const [energy, setEnergy] = useState(existing?.energy ?? 3);
  const [mood, setMood] = useState(existing?.mood ?? 3);
  const [knee, setKnee] = useState(existing?.kneePain ?? 0);
  const [thigh, setThigh] = useState(existing?.thighTingling ?? 0);
  const [win, setWin] = useState(existing?.win ?? '');
  const [tomorrow, setTomorrow] = useState(existing?.tomorrow ?? '');
  const [lightsOut, setLightsOut] = useState(existing?.lightsOut ?? '');
  const [fallback, setFallback] = useState<string | null>(null);
  const saved = s.today.xpAwarded.journal !== undefined;

  const save = () => s.saveJournal({ energy, mood, kneePain: knee, thighTingling: thigh, win, tomorrow, lightsOut: lightsOut || undefined });
  const copy = async (week: boolean) => {
    await save();
    const text = week ? last7Report(useHunter.getState()) : todayReport(useHunter.getState());
    if (await copyText(text)) s.toast('Report copied — paste it into your System Analyst chat', 'teal');
    else setFallback(text);
  };

  return (
    <Sheet open={open} onClose={onClose} title="NIGHTLY REPORT">
      <div className="fld"><span className="fl">Energy</span><Segmented label="Energy 1 to 5" value={energy} onChange={setEnergy} options={SCALE} /></div>
      <div className="fld"><span className="fl">Mood</span><Segmented label="Mood 1 to 5" value={mood} onChange={setMood} options={SCALE} /></div>
      <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <NumField label="Knee pain 0–10" step={1} min={0} max={10} value={knee} onChange={(v) => setKnee(Math.max(0, Math.min(10, v || 0)))} />
        <NumField label="Thigh tingling 0–10" step={1} min={0} max={10} value={thigh} onChange={(v) => setThigh(Math.max(0, Math.min(10, v || 0)))} />
      </div>
      <div className="fld"><label htmlFor="lights-out">Lights out</label><input id="lights-out" className="inp" type="time" value={lightsOut} onChange={(e) => setLightsOut(e.target.value)} /></div>
      <div className="fld">
        <span className="fl">Meal tags (gout watch)</span>
        <div className="row">
          {MEAL_TAGS.map((t) => (
            <button key={t} type="button" className="chip" style={{ minHeight: 36 }} aria-pressed={s.today.mealTags.includes(t)} onClick={() => void s.toggleMealTag(t)}>
              {s.today.mealTags.includes(t) ? '✓ ' : ''}{t}
            </button>
          ))}
        </div>
      </div>
      <TextField label="1% win today" value={win} onChange={setWin} />
      <TextField label="Future me, tomorrow" value={tomorrow} onChange={setTomorrow} />
      <div className="row" style={{ marginTop: 14 }}>
        <Button variant="primary" style={{ flex: 1 }} onClick={() => void save().then(() => s.toast(saved ? 'Journal updated' : 'Journal saved', 'teal'))}>{saved ? 'Update' : 'Save · +25 XP'}</Button>
        <Button style={{ flex: 1 }} onClick={() => void copy(false)}>Copy report</Button>
      </div>
      <Button variant="ghost" full style={{ marginTop: 8 }} onClick={() => void copy(true)}>Copy last 7 days</Button>
      {fallback && (
        <div className="fld">
          <label htmlFor="report-text">Copy this report (select all)</label>
          <textarea id="report-text" className="inp mono" style={{ minHeight: 200, fontSize: 12 }} readOnly value={fallback} onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}
    </Sheet>
  );
}
