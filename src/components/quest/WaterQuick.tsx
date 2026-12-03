import { useHunter } from '@/store/useHunter';
import { litres, maxCups } from '@/engine/hydration';
import { todayCupTarget } from '@/store/selectors';
import { WaterDrop } from '../icons';
import { Button } from '../Button';

/** Log water from the Quest tab: one tap per 250 ml cup (same XP and buff rules as Vitals). */
export function WaterQuick() {
  const s = useHunter();
  const target = todayCupTarget(s.snapshot());
  const cups = s.today.cups;
  const pct = Math.min(1, cups / target);
  return (
    <section className="win water-q" aria-label="Water">
      <WaterDrop size={22} color="var(--cyan)" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>Water</b>
          <span className="num mono" aria-label={`${cups} of ${target} cups`}>{cups}/{target} cups · {litres(cups)} L</span>
        </div>
        <div className="mini" style={{ marginTop: 6 }}><i style={{ width: `${pct * 100}%` }} /></div>
        {s.today.hydratedBuff && <div className="mono c-cyan" style={{ fontSize: 10.5, marginTop: 4 }}>BUFF · HYDRATED</div>}
      </div>
      <Button aria-label="Remove a cup" small disabled={cups === 0} onClick={() => void s.removeCup()}>−</Button>
      <Button variant="primary" small aria-label="Add a cup of water (250 ml)" disabled={cups >= maxCups(target)} onClick={() => void s.addCup()}>+ Cup</Button>
    </section>
  );
}
