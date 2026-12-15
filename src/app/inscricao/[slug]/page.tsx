import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { uploadProofAction } from '@/app/actions/student';
import { Tr } from '@/components/i18n';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Enrolment and payment' };
const ST: Record<string, [string, string]> = {
  pending_payment: ['Waiting for proof of payment', 'warn'], pending_validation: ['Proof being checked', 'warn'], active: ['Active', 'ok'], suspended: ['Suspended', 'bad'], cancelled: ['Cancelled', 'bad'], completed: ['Completed', 'ok'],
  submitted: ['Submitted', 'warn'], validated: ['Confirmed', 'ok'], rejected: ['Rejected', 'bad'], correction_requested: ['Correction requested', 'bad'],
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
      <h1>Enrolment · {e.title} {e.level}</h1>
      <div className="card">
        <div className="spread"><span>Status</span><span className={`tag ${st[1]}`}><Tr en={st[0]} /></span></div>
        <p className="small muted" style={{ marginTop: 8 }}>Amount to pay: <b>{Number(e.price_kz).toLocaleString('en-GB')} Kz</b>{e.coupon ? ` · coupon ${e.coupon} (−${Number(e.discount_kz).toLocaleString('en-GB')} Kz)` : ''}</p>
        {e.status === 'active' && <Link className="btn orange" href={`/cursos/${slug}`}>Start studying</Link>}
      </div>
      {['pending_payment', 'pending_validation'].includes(e.status) && (
        <div className="card">
          <h2>Payment by bank transfer</h2>
          <p className="small">{bank?.bank}<br />IBAN: {bank?.iban}<br />{bank?.note}</p>
          <ActionForm action={uploadProofAction} submit="Send proof of payment">
            <input type="hidden" name="enrolment" value={e.id} />
            <div className="field"><label htmlFor="reference">Transfer reference (optional)</label><input id="reference" name="reference" type="text" /></div>
            <div className="field"><label htmlFor="proof">Proof of payment (PDF, JPG or PNG, up to 5 MB)</label><input id="proof" name="proof" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required /></div>
          </ActionForm>
        </div>
      )}
      <div className="card">
        <h2>Payment history</h2>
        {pays.length ? (
          <div className="tablewrap"><table className="data"><thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Note</th><th>Proof</th></tr></thead><tbody>
            {pays.map((p) => <tr key={p.id}><td>{new Date(p.created_at).toLocaleString('en-GB')}</td><td>{Number(p.amount_kz).toLocaleString('en-GB')} Kz</td><td><span className={`tag ${ST[p.status][1]}`}>{ST[p.status][0]}</span></td><td>{p.review_note ?? '—'}</td><td><a href={`/api/files/payments/${p.id}`}>open</a></td></tr>)}
          </tbody></table></div>
        ) : <p className="muted"><Tr en="You haven’t sent any proof of payment yet." /></p>}
      </div>
    </div>
  );
}
