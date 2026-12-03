import { useHunter } from '@/store/useHunter';
import { useNow } from '@/lib/hooks';
import { claimState, dqSetRank, overallPct, stepsFor } from '@/engine/dailyQuest';
import { formatHms, msToReset } from '@/engine/time';
import { RANKS } from '@/data';
import { activeRoutine, commitmentInfo, dqItems, inRecovery, questWhere } from '@/store/selectors';
import { Segmented } from './Segmented';
import { Goal, PenaltyWarning, SystemWindow } from './SystemWindow';
import { PortalRing } from './PortalRing';
import { QuestRow } from './QuestRow';
import { Button } from './Button';
import { IndoorSwapSheet } from './IndoorSwapSheet';
import { FormCoachSheet } from './form/FormCoachSheet';
import { SessionBar } from './quest/SessionBar';
import { useState } from 'react';

const CLAIM_LABEL = {
  incomplete: 'Complete all to claim', claimable: 'Claim rewards', claimed: 'Claimed ✓ — see you after midnight',
  locked: 'Locked — survive the Penalty Zone', excused: 'Rest Day Pass used',
} as const;

export function DailyQuestWindow() {
  const s = useHunter();
  const t = useNow(1000);
  const items = dqItems(s.snapshot());
  const p = s.today.dailyQuest;
  const pct = overallPct(p, items);
  const st = claimState(p, items, s.today.penalty.active);
  const firstOpen = items.find((i) => p[i.key] < i.target)?.key;
  const fromC = RANKS.indexOf(s.game.rank) >= RANKS.indexOf('C');
  const restDay = !commitmentInfo(s.snapshot()).questToday;
  const optional = s.game.rank === 'M' || restDay;
  const [swap, setSwap] = useState(false);
  const [help, setHelp] = useState<string | null>(null);
  const swapped = !!p.walkSwap;
  const gymHunter = !!activeRoutine(s);
  const where = questWhere(s);
  // Pregnancy and postpartum recovery: a gentle set with no indoor swap (the walk is already the gentle option).
  const recovery = inRecovery(s.profile, s.today.date);
  return (
    <SystemWindow header="QUEST INFO" subtitle="Daily Quest: Preparation to Become Powerful has arrived." footer={restDay ? 'Rest day: not one of your committed days. Train if you like for XP; nothing is lost if you rest.' : optional ? 'The System is no longer needed. The quest is optional; your streak still counts.' : <PenaltyWarning />}>
      <div className="portal">
        <PortalRing pct={pct} big={`${Math.round(pct * 100)}%`} small={`RESET ${formatHms(msToReset(t))}`} label="Daily Quest progress" />
        <div className="dq-head">
          <div className="dq-name">{restDay ? 'Rest day' : 'Daily Quest'}</div>
          <div className="dq-meta">{recovery ? 'Gentle recovery set' : `${dqSetRank(s.game.rank)}-Rank ${where === 'gym' ? 'gym' : 'home'} set`} · counts all day</div>
          <div className="dq-meta">Reward: Recovery · +3 stat pts · Loot box</div>
        </div>
      </div>
      <Goal />
      {!p.excused && <SessionBar now={t} claimed={p.claimed} />}
      {gymHunter && !p.claimed && !p.excused && (
        <div style={{ marginBottom: 10 }}>
          <Segmented label="Where today" value={where} onChange={(v) => void s.setQuestWhere(v)} options={[{ value: 'gym', label: 'At the gym' }, { value: 'home', label: 'At home today' }]} />
        </div>
      )}
      {items.map((it) => (
        <QuestRow key={it.key} label={it.label} value={p[it.key]} target={it.target} unit={it.unit} steps={stepsFor(it.unit)} selected={it.key === firstOpen}
          altNote={it.substituted ? (it.reason === 'walk swapped indoors' || it.reason?.endsWith('for the walk') ? it.reason : `${it.reason} — same target`) : undefined} onAdd={(n) => void s.addCounter(it.key, n)} onHelp={() => setHelp(it.label)} />
      ))}
      {!p.claimed && !p.excused && !recovery && (
        <Button variant="ghost" full small className="swap-link" onClick={() => setSwap(true)}>{swapped ? 'Change the indoor swap' : 'Staying in? Swap the walk for indoor work'}</Button>
      )}
      {swap && <IndoorSwapSheet open onClose={() => setSwap(false)} />}
      {help && <FormCoachSheet key={help} open name={help} onClose={() => setHelp(null)} />}
      <Button variant="gold" full style={{ marginTop: 12 }} disabled={st !== 'claimable'} onClick={() => void s.claimDailyQuest()}>{CLAIM_LABEL[st]}</Button>
      <div className="hidden-q">
        {s.game.hiddenQuestDiscovered ? (
          <span>◈ Hidden quest: push every counter to 200% (once a week{s.today.hiddenQuestDone ? ' — cleared this week' : ''})</span>
        ) : (
          <span>🔒 ??? Hidden quest — {fromC ? 'the System is watching' : 'unlocks at C-Rank'}</span>
        )}
      </div>
    </SystemWindow>
  );
}
