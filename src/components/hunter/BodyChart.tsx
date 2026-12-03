import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { sevenDayAvg } from '@/engine/bosses';
import type { BodyEntry } from '@/engine/types';

export default function BodyChart({ body, metric }: { body: BodyEntry[]; metric: 'weight' | 'waist' }) {
  const byDay = new Map<string, BodyEntry>();
  for (const b of body) if ((metric === 'weight' ? b.weightKg : b.waistCm) !== undefined) byDay.set(b.date, b);
  const days = [...byDay.keys()].sort();
  const data = days.map((d) => ({
    d: d.slice(5), v: metric === 'weight' ? byDay.get(d)!.weightKg : byDay.get(d)!.waistCm, avg: metric === 'weight' ? sevenDayAvg(body, d) : undefined,
  }));
  if (data.length < 2) return <p className="sub">Log at least two days to see the trend.</p>;
  return (
    <div style={{ width: '100%', height: 180 }} role="img" aria-label={`${metric} chart, ${data.length} entries, latest ${data[data.length - 1].v}`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="d" stroke="var(--muted)" fontSize={10} />
          <YAxis stroke="var(--muted)" fontSize={10} domain={['dataMin - 1', 'dataMax + 1']} />
          <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
          <Line type="monotone" dataKey="v" name={metric === 'weight' ? 'kg' : 'cm'} stroke="var(--cyan)" dot={{ r: 2 }} strokeWidth={1.5} />
          {metric === 'weight' && <Line type="monotone" dataKey="avg" name="7-day avg" stroke="var(--gold)" dot={false} strokeWidth={2.5} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
