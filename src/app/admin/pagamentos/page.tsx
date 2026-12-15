import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { reviewPaymentAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pagamentos' };
const ST: Record<string, string> = { submitted: 'Por validar', validated: 'Validado', rejected: 'Rejeitado', correction_requested: 'Correcção pedida' };
export default async function Page({ searchParams }: { searchParams: Promise<{ feito?: string }> }) {
  await requireUser(['admin', 'finance']);
  const feito = (await searchParams).feito;
  const pending = await q<any>(`SELECT p.*, u.name, u.email, c.title, c.level, c.id course_id FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id WHERE p.status='submitted' ORDER BY p.created_at`);
  const history = await q<any>(`SELECT p.*, u.name, c.title, r.name reviewer FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id LEFT JOIN users r ON r.id=p.reviewed_by WHERE p.status<>'submitted' ORDER BY p.reviewed_at DESC LIMIT 50`);
  const classes = await q<any>(`SELECT k.id, k.name, k.course_id, k.capacity, (SELECT count(*) FROM class_members m WHERE m.class_id=k.id)::int n FROM classes k WHERE k.status='active'`);
  return (
    <div className="stack">
      <h1>Pagamentos por transferência</h1>
      {feito && <div className="alert ok" role="status">Decisão registada e estudante notificado ({feito}).</div>}
      {pending.length === 0 && <p className="muted">Sem comprovativos por validar.</p>}
      {pending.map((p) => (
        <div className="card" key={p.id}>
          <div className="spread"><div><b>{p.name}</b> · {p.email}<br /><span className="small muted">{p.title} {p.level} · {Number(p.amount_kz).toLocaleString('pt-PT')} Kz · ref. {p.reference ?? '—'} · {new Date(p.created_at).toLocaleString('pt-PT')}</span></div>
            <a className="btn small ghost" href={`/api/files/payments/${p.id}`} target="_blank" rel="noopener">Ver comprovativo</a></div>
          <ActionForm action={reviewPaymentAction} submit="Registar decisão">
            <input type="hidden" name="payment" value={p.id} />
            <div className="grid two">
              <div className="field"><label htmlFor={`d-${p.id}`}>Decisão</label><select id={`d-${p.id}`} name="decision"><option value="validate">Validar e activar acesso</option><option value="correction">Pedir correcção</option><option value="reject">Rejeitar</option></select></div>
              <div className="field"><label htmlFor={`k-${p.id}`}>Turma (ao validar)</label><select id={`k-${p.id}`} name="class"><option value="">— sem turma —</option>
                {classes.filter((k) => k.course_id === p.course_id).map((k) => <option key={k.id} value={k.id} disabled={k.n >= k.capacity}>{k.name} ({k.n}/{k.capacity})</option>)}</select></div>
            </div>
            <div className="field"><label htmlFor={`n-${p.id}`}>Nota para o estudante (obrigatória ao rejeitar/pedir correcção)</label><input id={`n-${p.id}`} name="note" type="text" /></div>
          </ActionForm>
        </div>
      ))}
      <div className="card"><h2>Histórico</h2><div className="tablewrap"><table className="data"><thead><tr><th>Estudante</th><th>Curso</th><th>Valor</th><th>Estado</th><th>Por</th><th>Data</th></tr></thead><tbody>
        {history.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.title}</td><td>{Number(p.amount_kz).toLocaleString('pt-PT')} Kz</td><td>{ST[p.status]}</td><td>{p.reviewer}</td><td>{p.reviewed_at ? new Date(p.reviewed_at).toLocaleString('pt-PT') : ''}</td></tr>)}
      </tbody></table></div></div>
    </div>
  );
}
