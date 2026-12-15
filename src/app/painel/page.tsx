import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { courseOutline } from '@/lib/content';
import { ActionForm } from '@/components/Forms';
import { submitAssignmentAction } from '@/app/actions/student';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Painel' };

export default async function Page({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const u = await requireUser();
  if (u.role !== 'student') redirect(u.role === 'teacher' ? '/professor' : '/admin');
  const sp = await searchParams;
  const enrols = await q<any>('SELECT e.*, c.slug, c.title, c.level FROM enrolments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=$1 ORDER BY e.created_at', [u.id]);
  const last = await q1<any>(
    `SELECT lp.lesson_id, l.title, a.slug, a.title AS act_title, lp.updated_at FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id
       LEFT JOIN activities a ON a.id=lp.last_activity_id WHERE lp.user_id=$1 ORDER BY lp.updated_at DESC LIMIT 1`, [u.id]);
  const live = await q<any>(
    `SELECT s.*, k.name AS class_name FROM live_sessions s JOIN classes k ON k.id=s.class_id JOIN class_members m ON m.class_id=k.id
      WHERE m.user_id=$1 AND s.ends_at > now() ORDER BY s.starts_at LIMIT 5`, [u.id]);
  const tasks = await q<any>(
    `SELECT a.*, s.status AS sub_status, s.grade, s.comment FROM assignments a JOIN class_members m ON m.class_id=a.class_id AND m.user_id=$1
       LEFT JOIN submissions s ON s.assignment_id=a.id AND s.user_id=$1 ORDER BY a.due_at`, [u.id]);
  const outlines = await Promise.all(enrols.filter((e) => ['active', 'completed'].includes(e.status)).map((e) => courseOutline(u, e.slug)));
  return (
    <div className="stack">
      {sp.senha && <div className="alert ok">Palavra-passe alterada. Sessões noutros dispositivos foram terminadas.</div>}
      <h1>Olá, {u.name.split(' ')[0]}!</h1>
      {last && (
        <div className="card spread" style={{ borderLeft: '6px solid var(--orange)' }}>
          <div><span className="small muted">Continuar de onde ficou</span><br /><b>{last.title}</b>{last.act_title && <> · {last.act_title}</>}<br />
            <span className="small muted">{new Date(last.updated_at).toLocaleString('pt-PT', { timeZone: u.timezone })}</span></div>
          <Link className="btn orange" href={`/aula/${last.lesson_id}${last.slug ? `?a=${last.slug}` : ''}`}>Continuar →</Link>
        </div>
      )}
      {!enrols.length && <div className="card"><p>Ainda não está inscrito em nenhum curso.</p><Link className="btn" href="/cursos">Escolher curso</Link></div>}
      {enrols.filter((e) => !['active', 'completed'].includes(e.status)).map((e) => (
        <div className="alert warn" key={e.id}>Inscrição em {e.title} {e.level}: {e.status === 'pending_payment' ? 'falta enviar o comprovativo.' : 'comprovativo em validação.'} <Link href={`/inscricao/${e.slug}`}>Ver inscrição</Link></div>
      ))}
      {outlines.map((o) => o && (
        <section className="card" key={o.course.id}>
          <h2>{o.course.title} · {o.course.level} — Unit 1</h2>
          <div className="grid three">
            {o.lessons.map((l: any) => {
              const pct = Math.round((l.required_done / Math.max(1, l.required_total)) * 100);
              return (
                <div className="item" key={l.id}>
                  <span className="tag">{l.kind === 'social_club' ? 'Social Club' : 'Aula'}</span>{l.status === 'review' && <span className="tag warn" style={{ marginLeft: 4 }}>versão de teste</span>}
                  <h3 style={{ marginTop: 8 }}>{l.title}</h3>
                  <div className="progress" aria-label={`${pct}% concluído`}><span style={{ width: `${pct}%` }} /></div>
                  <p className="small muted">{l.completed_at ? '✓ Concluída' : `${l.required_done}/${l.required_total} actividades`}</p>
                  <Link className="btn small" href={`/aula/${l.id}`}>{l.required_done ? 'Continuar' : 'Começar'}</Link>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <div className="grid two">
        <section className="card">
          <h2>Aulas ao vivo</h2>
          {live.length ? live.map((s) => (
            <div className="item" key={s.id}><b>{s.title}</b><br /><span className="small muted">{s.class_name} · {new Date(s.starts_at).toLocaleString('pt-PT', { timeZone: u.timezone, dateStyle: 'medium', timeStyle: 'short' })}</span><br />
              {s.meeting_url && <a className="btn small" href={s.meeting_url} target="_blank" rel="noopener noreferrer">Entrar na aula ({s.provider === 'zoom' ? 'Zoom' : 'Google Meet'})</a>}</div>
          )) : <p className="muted">Sem aulas ao vivo agendadas.</p>}
        </section>
        <section className="card">
          <h2>Tarefas</h2>
          {tasks.length ? tasks.map((t) => (
            <div className="item" key={t.id}>
              <b>{t.title}</b> {t.sub_status && <span className={`tag ${t.sub_status === 'graded' ? 'ok' : 'warn'}`}>{t.sub_status === 'graded' ? `Corrigida: ${t.grade}` : 'Entregue'}</span>}
              <p className="small">{t.instructions}</p>
              {t.comment && <p className="small"><b>Comentário do professor:</b> {t.comment}</p>}
              <details><summary className="small">Entregar / actualizar</summary>
                <ActionForm action={submitAssignmentAction} submit="Entregar">
                  <input type="hidden" name="assignment" value={t.id} />
                  <div className="field"><label htmlFor={`tx-${t.id}`}>Resposta</label><textarea id={`tx-${t.id}`} name="text" lang="en-GB" /></div>
                  <div className="field"><label htmlFor={`f-${t.id}`}>Ficheiro (opcional)</label><input id={`f-${t.id}`} name="file" type="file" accept="application/pdf,image/*" /></div>
                </ActionForm>
              </details>
            </div>
          )) : <p className="muted">Sem tarefas.</p>}
        </section>
      </div>
    </div>
  );
}
