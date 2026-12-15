import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { reviewPaymentAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Payments' };
const ST: Record<string, string> = { submitted: 'To check', validated: 'Confirmed', rejected: 'Rejected', correction_requested: 'Correction requested' };
export default async function Page({ searchParams }: { searchParams: Promise<{ feito?: string }> }) {
  await requireUser(['admin', 'finance']);
  const feito = (await searchParams).feito;
  const pending = await q<any>(`SELECT p.*, u.name, u.email, c.title, c.level, c.id course_id FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id WHERE p.status='submitted' ORDER BY p.created_at`);
  const history = await q<any>(`SELECT p.*, u.name, c.title, r.name reviewer FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id LEFT JOIN users r ON r.id=p.reviewed_by WHERE p.status<>'submitted' ORDER BY p.reviewed_at DESC LIMIT 50`);
  const classes = await q<any>(`SELECT k.id, k.name, k.course_id, k.capacity, (SELECT count(*) FROM class_members m WHERE m.class_id=k.id)::int n FROM classes k WHERE k.status='active'`);
  return (
    <div className="stack">
      <h1>Bank transfer payments</h1>
      {feito && <div className="alert ok" role="status">Decision saved and student notified ({feito}).</div>}
      {pending.length === 0 && <p className="muted">No payment proofs to check.</p>}
      {pending.map((p) => (
        <div className="card" key={p.id}>
          <div className="spread"><div><b>{p.name}</b> · {p.email}<br /><span className="small muted">{p.title} {p.level} · {Number(p.amount_kz).toLocaleString('en-GB')} Kz · ref. {p.reference ?? '—'} · {new Date(p.created_at).toLocaleString('en-GB')}</span></div>
            <a className="btn small ghost" href={`/api/files/payments/${p.id}`} target="_blank" rel="noopener">View proof</a></div>
          <ActionForm action={reviewPaymentAction} submit="Save decision">
            <input type="hidden" name="payment" value={p.id} />
            <div className="grid two">
              <div className="field"><label htmlFor={`d-${p.id}`}>Decision</label><select id={`d-${p.id}`} name="decision"><option value="validate">Confirm and activate access</option><option value="correction">Request correction</option><option value="reject">Reject</option></select></div>
              <div className="field"><label htmlFor={`k-${p.id}`}>Class (when confirming)</label><select id={`k-${p.id}`} name="class"><option value="">— no class —</option>
                {classes.filter((k) => k.course_id === p.course_id).map((k) => <option key={k.id} value={k.id} disabled={k.n >= k.capacity}>{k.name} ({k.n}/{k.capacity})</option>)}</select></div>
            </div>
            <div className="field"><label htmlFor={`n-${p.id}`}>Note for the student (required to reject / request correction)</label><input id={`n-${p.id}`} name="note" type="text" /></div>
          </ActionForm>
        </div>
      ))}
      <div className="card"><h2>History</h2><div className="tablewrap"><table className="data"><thead><tr><th>Student</th><th>Course</th><th>Amount</th><th>Status</th><th>By</th><th>Date</th></tr></thead><tbody>
        {history.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.title}</td><td>{Number(p.amount_kz).toLocaleString('en-GB')} Kz</td><td>{ST[p.status]}</td><td>{p.reviewer}</td><td>{p.reviewed_at ? new Date(p.reviewed_at).toLocaleString('en-GB') : ''}</td></tr>)}
      </tbody></table></div></div>
    </div>
  );
}
