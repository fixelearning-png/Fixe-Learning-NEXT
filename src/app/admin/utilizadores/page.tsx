import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { setPilot, setUserRole, setUserStatus } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Utilizadores' };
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
      <div className="spread"><h1>Utilizadores</h1><a className="btn small ghost" href={`/api/relatorios/estudantes?formato=csv`}>Exportar CSV</a></div>
      <form className="row card">
        <input name="q" type="text" placeholder="Nome ou e-mail" defaultValue={sp.q} aria-label="Pesquisar" style={{ maxWidth: 260 }} />
        <select name="papel" defaultValue={sp.papel ?? ''} aria-label="Papel" style={{ width: 'auto' }}><option value="">Todos os papéis</option>{['student', 'teacher', 'coordinator', 'admin', 'finance'].map((r) => <option key={r}>{r}</option>)}</select>
        <select name="estado" defaultValue={sp.estado ?? ''} aria-label="Estado" style={{ width: 'auto' }}><option value="">Todos os estados</option>{['active', 'pending', 'suspended', 'archived'].map((r) => <option key={r}>{r}</option>)}</select>
        <button className="btn small">Filtrar</button>
      </form>
      <div className="card tablewrap"><table className="data"><thead><tr><th>Nome</th><th>Papel</th><th>Estado</th><th>Turmas</th><th>Piloto</th>{isAdmin && <th>Acções</th>}</tr></thead><tbody>
        {rows.map((u) => (
          <tr key={u.id}><td><b>{u.name}</b><br /><span className="small muted">{u.email}</span></td><td>{u.role}</td><td>{u.status}</td><td className="small">{u.classes ?? '—'}</td>
            <td>{u.role === 'student' && <form action={setPilot}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="on" value={u.prefs?.pilot ? '0' : '1'} />
              <button className="btn small ghost" aria-label={`${u.prefs?.pilot ? 'Retirar' : 'Marcar'} ${u.name} como testador-piloto`}>{u.prefs?.pilot ? '✓ piloto' : 'marcar piloto'}</button></form>}</td>
            {isAdmin && <td>{u.id !== me.id && <div className="stack">
              <form action={setUserStatus} className="row"><input type="hidden" name="id" value={u.id} /><select name="status" defaultValue={u.status} aria-label="Estado" style={{ width: 'auto' }}>{['active', 'pending', 'suspended', 'archived'].map((r) => <option key={r}>{r}</option>)}</select><button className="btn small">OK</button></form>
              <form action={setUserRole} className="row"><input type="hidden" name="id" value={u.id} /><select name="role" defaultValue={u.role} aria-label="Papel" style={{ width: 'auto' }}>{['student', 'teacher', 'coordinator', 'admin', 'finance'].map((r) => <option key={r}>{r}</option>)}</select><button className="btn small">OK</button></form>
            </div>}</td>}
          </tr>
        ))}
      </tbody></table>
        <div className="row" style={{ marginTop: 8 }}>{page > 1 && <a href={`?${new URLSearchParams({ ...sp, p: String(page - 1) } as any)}`}>← Anterior</a>}{rows.length === 25 && <a href={`?${new URLSearchParams({ ...sp, p: String(page + 1) } as any)}`}>Seguinte →</a>}</div>
      </div>
    </div>
  );
}
