import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { q, q1 } from '@/lib/db';
import { courseOutline } from '@/lib/content';
import { ActionForm } from '@/components/Forms';
import { enrolAction } from '@/app/actions/student';
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = await getCurrentUser();
  const course = await q1<any>("SELECT * FROM courses WHERE slug=$1 AND status='published'", [slug]);
  if (!course) notFound();
  const enr = u ? await q1<any>('SELECT * FROM enrolments WHERE user_id=$1 AND course_id=$2', [u.id, course.id]) : null;
  const active = enr && ['active', 'completed'].includes(enr.status);
  const outline = u && active ? await courseOutline(u, slug) : null;
  const units = await q<any>(`SELECT un.title, (SELECT count(*) FROM lessons l WHERE l.unit_id=un.id AND l.status IN ('published','review'))::int n FROM units un WHERE un.course_id=$1 ORDER BY un.position`, [course.id]);
  return (
    <div className="stack">
      <div className="card">
        <h1>{course.title} · {course.level}</h1>
        <p>{course.description}</p>
        <p className="small muted">{course.modality} · {course.duration} · {Number(course.price_kz).toLocaleString('pt-PT')} Kz (nível completo)</p>
        {!u && <Link className="btn orange" href={`/registar`}>Criar conta para me inscrever</Link>}
        {u?.role === 'student' && !enr && (
          <ActionForm action={enrolAction} submit="Inscrever-me">
            <input type="hidden" name="course" value={slug} />
            <div className="field" style={{ maxWidth: 260 }}><label htmlFor="coupon">Cupão (opcional)</label><input id="coupon" name="coupon" type="text" /></div>
          </ActionForm>
        )}
        {enr && !active && <Link className="btn orange" href={`/inscricao/${slug}`}>Continuar inscrição / pagamento</Link>}
      </div>
      {outline ? (
        <div className="card"><h2>Unit 1 · Hello!</h2>
          {outline.lessons.map((l: any) => (
            <div key={l.id} className="spread item">
              <div><b>{l.title}</b> <span className="tag">{l.kind === 'social_club' ? 'Social Club' : 'Aula'}</span>{l.status === 'review' && <span className="tag warn">em revisão</span>}<br />
                <span className="small muted">{l.summary_pt}</span>
                <div className="progress" style={{ marginTop: 6, maxWidth: 260 }}><span style={{ width: `${(l.required_done / Math.max(1, l.required_total)) * 100}%` }} /></div></div>
              <Link className="btn small" href={`/aula/${l.id}`}>{l.required_done ? 'Continuar' : 'Começar'}</Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card"><h2>Conteúdos</h2><ul>{units.map((x: any) => <li key={x.title}>{x.title} — {x.n} sessões</li>)}</ul></div>
      )}
    </div>
  );
}
