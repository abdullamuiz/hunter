import { useState } from 'react';
import { SystemMessages } from '@/components/SystemMessages';
import { PenaltyWindow } from '@/components/PenaltyWindow';
import { MarksWindow } from '@/components/MarksWindow';
import { PlacementCard } from '@/components/PlacementCard';
import { RankCheckCard } from '@/components/RankCheckCard';
import { RecoveryCard } from '@/components/postpartum/RecoveryCard';
import { DailyQuestWindow } from '@/components/DailyQuestWindow';
import { StealthCard } from '@/components/StealthCard';
import { WaterQuick } from '@/components/quest/WaterQuick';
import { BossCard } from '@/components/BossCard';
import { SideQuests } from '@/components/SideQuests';
import { JournalSheet } from '@/components/Journal';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';

export function QuestScreen() {
  const [journal, setJournal] = useState(false);
  return (
    <>
      <SystemMessages />
      <PenaltyWindow />
      <MarksWindow />
      <PlacementCard />
      <RankCheckCard />
      <RecoveryCard />
      <WaterQuick />
      <DailyQuestWindow />
      <StealthCard />
      <BossCard />
      <SideQuests />
      <SystemWindow tab="NIGHTLY REPORT" tabTone="g">
        <h2>Report to the System</h2>
        <p className="sub" style={{ margin: '4px 0 12px' }}>Journal your day (+25 XP), then copy the report for Claude’s nightly check.</p>
        <Button variant="primary" full onClick={() => setJournal(true)}>Open journal</Button>
      </SystemWindow>
      {journal && <JournalSheet open onClose={() => setJournal(false)} />}
    </>
  );
}
