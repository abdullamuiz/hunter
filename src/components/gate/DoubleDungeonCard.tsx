import { useHunter } from '@/store/useHunter';
import { DOUBLE_DUNGEON_MISSION } from '@/engine/gates';
import { SystemWindow } from '../SystemWindow';
import { Button } from '../Button';

export function DoubleDungeonCard() {
  const clear = useHunter((s) => s.clearDoubleDungeon);
  const dismiss = useHunter((s) => s.dismissDouble);
  return (
    <SystemWindow header="DOUBLE DUNGEON" subtitle="The Hidden Lagoon">
      <p className="sub center">A secret chamber opened behind the gate. One optional bonus mission: {DOUBLE_DUNGEON_MISSION.detail}. Rare loot.</p>
      <div className="row" style={{ marginTop: 12 }}>
        <Button style={{ flex: 1 }} onClick={dismiss}>Leave it</Button>
        <Button variant="gold" style={{ flex: 1 }} onClick={() => void clear()}>Bonus done</Button>
      </div>
    </SystemWindow>
  );
}
