import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Management' };
export default async function Page({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  await requireUser(['admin', 'coordinator', 'finance']);
  const days = Math.min(365, Math.max(1, Number((await searchParams).dias ?? 30)));
  const k = await q1<any>(`SELECT
    (SELECT count(*) FROM users WHERE role='student' AND status='active')::int students,
    (SELECT count(*) FROM enrolments WHERE status='active')::int active_enrol,
    (SELECT count(*) FROM enrolments WHERE created_at > now() - ($1 || ' days')::interval)::int new_enrol,
    (SELECT count(*) FROM payments WHERE status='submitted')::int pending_pay,
    (SELECT coalesce(sum(amount_kz),0) FROM payments WHERE status='validated' AND reviewed_at > now() - ($1 || ' days')::interval) revenue,
    (SELECT count(DISTINCT user_id) FROM learning_events WHERE at > now() - interval '7 days')::int weekly_active,
    (SELECT count(*) FROM lesson_progress WHERE completed_at IS NOT NULL)::int lessons_done,
    (SELECT count(*) FROM attempts WHERE created_at > now() - ($1 || ' days')::interval)::int attempts`, [String(days)]);
  const lessons = await q<any>(`SELECT l.title, l.status,
      (SELECT count(*) FROM lesson_progress lp WHERE lp.lesson_id=l.id)::int started,
      (SELECT count(*) FROM lesson_progress lp WHERE lp.lesson_id=l.id AND lp.completed_at IS NOT NULL)::int completed,
      (SELECT round(avg(a2.score/nullif(a2.max_score,0))*100) FROM attempts a2 JOIN activities x ON x.id=a2.activity_id WHERE x.lesson_id=l.id) avg_score
    FROM lessons l ORDER BY l.position`);
  const alerts = await q<any>(`SELECT u.name, max(e.at) last FROM users u JOIN enrolments en ON en.user_id=u.id AND en.status='active' LEFT JOIN learning_events e ON e.user_id=u.id
     WHERE u.role='student' GROUP BY u.id HAVING max(e.at) IS NULL OR max(e.at) < now() - interval '7 days' LIMIT 10`);
  return (
    <div className="stack">
      <div className="spread"><h1>Dashboard</h1>
        <form className="row"><label htmlFor="dias" className="small">Period</label><select id="dias" name="dias" defaultValue={String(days)} style={{ width: 'auto' }}>{[7, 30, 90, 365].map((d) => <option key={d} value={d}>{d} days</option>)}</select><button className="btn small">Apply</button></form></div>
      <div className="kpis">
        <div className="kpi"><b>{k.students}</b>Active students</div>
        <div className="kpi"><b>{k.active_enrol}</b>Active enrolments</div>
        <div className="kpi"><b>{k.new_enrol}</b>New enrolments ({days} d)</div>
        <div className="kpi"><b>{k.pending_pay}</b><Link href="/admin/pagamentos">Payment proofs to check</Link></div>
        <div className="kpi"><b>{Number(k.revenue).toLocaleString('en-GB')} Kz</b>Confirmed payments ({days} d)</div>
        <div className="kpi"><b>{k.weekly_active}</b>Active in the last 7 days</div>
        <div className="kpi"><b>{k.lessons_done}</b>Sessions completed</div>
        <div className="kpi"><b>{k.attempts}</b>Exercise attempts ({days} d)</div>
      </div>
      <div className="grid two">
        <div className="card"><h2>Sessions</h2><div className="tablewrap"><table className="data"><thead><tr><th>Session</th><th>Status</th><th>Started</th><th>Completed</th><th>Exercise average</th></tr></thead>
          <tbody>{lessons.map((l) => <tr key={l.title}><td>{l.title}</td><td>{l.status}</td><td>{l.started}</td><td>{l.completed}</td><td>{l.avg_score ?? '—'}%</td></tr>)}</tbody></table></div></div>
        <div className="card"><h2>Alerts</h2>{alerts.length ? <ul>{alerts.map((a) => <li key={a.name}>{a.name}: no activity for more than 7 days</li>)}</ul> : <p className="muted">No alerts.</p>}</div>
      </div>
    </div>
  );
}
