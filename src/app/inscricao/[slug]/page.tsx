import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { uploadProofAction } from '@/app/actions/student';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Inscrição e pagamento' };
const ST: Record<string, [string, string]> = {
  pending_payment: ['Aguarda comprovativo', 'warn'], pending_validation: ['Comprovativo em validação', 'warn'], active: ['Activa', 'ok'], suspended: ['Suspensa', 'bad'], cancelled: ['Cancelada', 'bad'], completed: ['Concluída', 'ok'],
  submitted: ['Enviado', 'warn'], validated: ['Validado', 'ok'], rejected: ['Rejeitado', 'bad'], correction_requested: ['Correcção pedida', 'bad'],
};
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = await requireUser(['student']);
  const e = await q1<any>('SELECT e.*, c.title, c.level FROM enrolments e JOIN courses c ON c.id=e.course_id WHERE c.slug=$1 AND e.user_id=$2', [slug, u.id]);
  if (!e) notFound();
  const pays = await q<any>('SELECT * FROM payments WHERE enrolment_id=$1 ORDER BY created_at DESC', [e.id]);
  const bank = (await q1<any>("SELECT value FROM settings WHERE key='payment_instructions'"))?.value;
  const st = ST[e.status];
  return (
    <div className="stack narrow" style={{ maxWidth: 720 }}>
      <h1>Inscrição · {e.title} {e.level}</h1>
      <div className="card">
        <div className="spread"><span>Estado</span><span className={`tag ${st[1]}`}>{st[0]}</span></div>
        <p className="small muted" style={{ marginTop: 8 }}>Valor a pagar (guardado na inscrição): <b>{Number(e.price_kz).toLocaleString('pt-PT')} Kz</b>{e.coupon ? ` · cupão ${e.coupon} (−${Number(e.discount_kz).toLocaleString('pt-PT')} Kz)` : ''}</p>
        {e.status === 'active' && <Link className="btn orange" href={`/cursos/${slug}`}>Começar a estudar</Link>}
      </div>
      {['pending_payment', 'pending_validation'].includes(e.status) && (
        <div className="card">
          <h2>Pagamento por transferência</h2>
          <p className="small">{bank?.bank}<br />IBAN: {bank?.iban}<br />{bank?.note}</p>
          <ActionForm action={uploadProofAction} submit="Enviar comprovativo">
            <input type="hidden" name="enrolment" value={e.id} />
            <div className="field"><label htmlFor="reference">Referência da transferência (opcional)</label><input id="reference" name="reference" type="text" /></div>
            <div className="field"><label htmlFor="proof">Comprovativo (PDF, JPG ou PNG, até 5 MB)</label><input id="proof" name="proof" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required /></div>
          </ActionForm>
        </div>
      )}
      <div className="card">
        <h2>Histórico de pagamentos</h2>
        {pays.length ? (
          <div className="tablewrap"><table className="data"><thead><tr><th>Data</th><th>Valor</th><th>Estado</th><th>Nota</th><th>Comprovativo</th></tr></thead><tbody>
            {pays.map((p) => <tr key={p.id}><td>{new Date(p.created_at).toLocaleString('pt-PT')}</td><td>{Number(p.amount_kz).toLocaleString('pt-PT')} Kz</td><td><span className={`tag ${ST[p.status][1]}`}>{ST[p.status][0]}</span></td><td>{p.review_note ?? '—'}</td><td><a href={`/api/files/payments/${p.id}`}>abrir</a></td></tr>)}
          </tbody></table></div>
        ) : <p className="muted">Ainda não enviou comprovativos.</p>}
      </div>
    </div>
  );
}
