import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { markNotificationsRead } from '@/app/actions/student';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notificações' };
export default async function Page() {
  const u = await requireUser();
  const rows = await q<any>('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [u.id]);
  return (
    <div className="stack narrow" style={{ maxWidth: 720 }}>
      <div className="spread"><h1>Notificações</h1><form action={markNotificationsRead}><button className="btn small ghost">Marcar todas como lidas</button></form></div>
      {rows.length ? rows.map((n) => (
        <div className="card" key={n.id} style={{ borderLeft: n.read_at ? undefined : '5px solid var(--orange)' }}>
          <div className="spread"><b>{n.title}</b><span className="small muted">{new Date(n.created_at).toLocaleString('pt-PT', { timeZone: u.timezone })}</span></div>
          <p className="small" style={{ margin: '4px 0' }}>{n.body}</p>{n.link && <Link href={n.link}>Abrir</Link>}
        </div>
      )) : <p className="muted">Sem notificações.</p>}
    </div>
  );
}
