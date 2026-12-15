import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { setPilot, setUserRole, setUserStatus } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Users' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; papel?: string; estado?: string; p?: string }> }) {
  const me = await requireUser(['admin', 'coordinator']);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.p ?? 1));
  const rows = await q<any>(`SELECT u.id, u.name, u.email, u.role, u.status, u.created_at, u.prefs,
      (SELECT string_agg(k.name, ', ') FROM class_members m JOIN classes k ON k.id=m.class_id WHERE m.user_id=u.id) classes
    FROM users u WHERE ($1::text IS NULL OR u.name ILIKE '%'||$1||'%' OR u.email ILIKE '%'||$1||'%') AND ($2::text IS NULL OR u.role=$2) AND ($3::text IS NULL OR u.status=$3)
    ORDER BY u.created_at DESC LIMIT 25 OFFSET $4`, [sp.q || null, sp.papel || null, sp.estado || null, (page - 1) * 25]);
  const isAdmin = me.role === 'admin';
  return (
    <div className="stack">
      <div className="spread"><h1>Users</h1><a className="btn small ghost" href={`/api/relatorios/estudantes?formato=csv`}>Export CSV</a></div>
      <form className="row card">
        <input name="q" type="text" placeholder="Name or email" defaultValue={sp.q} aria-label="Search" style={{ maxWidth: 260 }} />
        <select name="papel" defaultValue={sp.papel ?? ''} aria-label="Role" style={{ width: 'auto' }}><option value="">All roles</option>{['student', 'teacher', 'coordinator', 'admin', 'finance'].map((r) => <option key={r}>{r}</option>)}</select>
        <select name="estado" defaultValue={sp.estado ?? ''} aria-label="Status" style={{ width: 'auto' }}><option value="">All statuses</option>{['active', 'pending', 'suspended', 'archived'].map((r) => <option key={r}>{r}</option>)}</select>
        <button className="btn small">Filter</button>
      </form>
      <div className="card tablewrap"><table className="data"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Classes</th><th>Pilot</th>{isAdmin && <th>Actions</th>}</tr></thead><tbody>
        {rows.map((u) => (
          <tr key={u.id}><td><b>{u.name}</b><br /><span className="small muted">{u.email}</span></td><td>{u.role}</td><td>{u.status}</td><td className="small">{u.classes ?? '—'}</td>
            <td>{u.role === 'student' && <form action={setPilot}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="on" value={u.prefs?.pilot ? '0' : '1'} />
              <button className="btn small ghost" aria-label={`${u.prefs?.pilot ? 'Remove' : 'Mark'} ${u.name} as pilot tester`}>{u.prefs?.pilot ? '✓ pilot' : 'mark as pilot'}</button></form>}</td>
            {isAdmin && <td>{u.id !== me.id && <div className="stack">
              <form action={setUserStatus} className="row"><input type="hidden" name="id" value={u.id} /><select name="status" defaultValue={u.status} aria-label="Status" style={{ width: 'auto' }}>{['active', 'pending', 'suspended', 'archived'].map((r) => <option key={r}>{r}</option>)}</select><button className="btn small">OK</button></form>
              <form action={setUserRole} className="row"><input type="hidden" name="id" value={u.id} /><select name="role" defaultValue={u.role} aria-label="Role" style={{ width: 'auto' }}>{['student', 'teacher', 'coordinator', 'admin', 'finance'].map((r) => <option key={r}>{r}</option>)}</select><button className="btn small">OK</button></form>
            </div>}</td>}
          </tr>
        ))}
      </tbody></table>
        <div className="row" style={{ marginTop: 8 }}>{page > 1 && <a href={`?${new URLSearchParams({ ...sp, p: String(page - 1) } as any)}`}>← Previous</a>}{rows.length === 25 && <a href={`?${new URLSearchParams({ ...sp, p: String(page + 1) } as any)}`}>Next →</a>}</div>
      </div>
    </div>
  );
}
