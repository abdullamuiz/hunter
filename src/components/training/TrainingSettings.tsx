import { format, parseISO } from 'date-fns';
import { useHunter } from '@/store/useHunter';
import { Segmented } from '../Segmented';
import { RoutinePicker } from './RoutinePicker';
import { routineFromPicks, routineReady, type TrainMode } from '@/engine/gymQuest';
import { daysToCheck, rankCheckNext } from '@/engine/rankCheck';
import { bodyCtx } from '@/screens/onboarding/AssessmentStep';

/** Settings: switch the Daily Quest between home and gym, edit the gym routine, see when the next Rank Check comes. */
export function TrainingSettings() {
  const s = useHunter();
  const t = s.profile.training ?? { mode: 'home' as TrainMode };
  const kg = s.body.filter((r) => r.weightKg).at(-1)?.weightKg ?? s.profile.startWeightKg;
  const setMode = (mode: TrainMode) => {
    const fromBaseline = s.kv.baseline?.mode === 'gym' ? s.kv.baseline.picks.map((p) => p.id) : [];
    void s.updateProfile({ training: { mode, routine: t.routine ?? routineFromPicks(fromBaseline) } });
  };
  const days = daysToCheck(s.game.rankCheck, s.game.programStartDate, s.today.date);
  return (
    <>
      <Segmented label="Daily Quest set" value={t.mode} onChange={setMode} options={[{ value: 'home', label: 'Home (bodyweight)' }, { value: 'gym', label: 'Gym routine' }]} />
      {t.mode === 'gym' && (
        <div style={{ marginTop: 12 }}>
          <RoutinePicker value={t.routine} onChange={(routine) => void s.updateProfile({ training: { mode: 'gym', routine } })} ctx={bodyCtx({ ...s.profile, startWeightKg: kg })} />
          {!routineReady(t.routine) && <p className="mono c-gold" style={{ fontSize: 12, marginTop: 8 }}>[SYSTEM] Pick at least one move for each. Until then your Daily Quest uses the home set.</p>}
        </div>
      )}
      <p className="it-d" style={{ marginTop: 12 }}>Changes apply from today’s quest. Ranks and targets stay the same; only the moves change.</p>
      <div className="sys" style={{ marginTop: 10 }}><p><span>[RANK CHECK]</span>{days === 0
        ? 'Your Rank Check is ready on the Quest tab.'
        : `Next Rank Check in ${days} day${days === 1 ? '' : 's'} (${format(parseISO(rankCheckNext(s.game.rankCheck, s.game.programStartDate)), 'd MMM yyyy')}), after 12 weeks of training.`}</p></div>
    </>
  );
}
