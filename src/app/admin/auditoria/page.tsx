import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Audit' };
export default async function Page() {
  await requireUser(['admin']);
  const logs = await q<any>('SELECT a.*, u.name FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.at DESC LIMIT 100');
  const sec = await q<any>('SELECT * FROM security_events ORDER BY at DESC LIMIT 50');
  return (
    <div className="stack">
      <h1>Audit</h1>
      <div className="card tablewrap"><h2>Sensitive operations</h2><table className="data"><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Object</th><th>Details</th></tr></thead><tbody>
        {logs.map((l) => <tr key={l.id}><td className="small">{new Date(l.at).toLocaleString('en-GB')}</td><td>{l.name ?? '—'}</td><td>{l.action}</td><td className="small">{l.object_type} {l.object_id?.slice(0, 8)}</td><td className="small"><code>{JSON.stringify(l.details)}</code></td></tr>)}</tbody></table></div>
      <div className="card tablewrap"><h2>Security events</h2><table className="data"><thead><tr><th>Date</th><th>Email</th><th>Event</th><th>IP</th></tr></thead><tbody>
        {sec.map((s) => <tr key={s.id}><td className="small">{new Date(s.at).toLocaleString('en-GB')}</td><td>{s.email ?? '—'}</td><td>{s.event}</td><td>{s.ip}</td></tr>)}</tbody></table></div>
    </div>
  );
}
