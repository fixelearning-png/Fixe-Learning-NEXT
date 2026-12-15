import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { courseOutline } from '@/lib/content';
import { ActionForm } from '@/components/Forms';
import { Tr } from '@/components/i18n';
import { submitAssignmentAction } from '@/app/actions/student';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

export default async function Page({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const u = await requireUser();
  if (u.role !== 'student') redirect(u.role === 'teacher' ? '/professor' : '/admin');
  const sp = await searchParams;
  const enrols = await q<any>('SELECT e.*, c.slug, c.title, c.level FROM enrolments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=$1 ORDER BY e.created_at', [u.id]);
  const last = await q1<any>(
    `SELECT lp.lesson_id, l.title, a.slug, a.title AS act_title, lp.updated_at, lp.completed_at FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id
       LEFT JOIN activities a ON a.id=lp.last_activity_id WHERE lp.user_id=$1 ORDER BY lp.updated_at DESC LIMIT 1`, [u.id]);
  const live = await q<any>(
    `SELECT s.*, k.name AS class_name FROM live_sessions s JOIN classes k ON k.id=s.class_id JOIN class_members m ON m.class_id=k.id
      WHERE m.user_id=$1 AND s.ends_at > now() ORDER BY s.starts_at LIMIT 5`, [u.id]);
  const tasks = await q<any>(
    `SELECT a.*, s.status AS sub_status, s.grade, s.comment FROM assignments a JOIN class_members m ON m.class_id=a.class_id AND m.user_id=$1
       LEFT JOIN submissions s ON s.assignment_id=a.id AND s.user_id=$1 ORDER BY a.due_at`, [u.id]);
  const outlines = await Promise.all(enrols.filter((e) => ['active', 'completed'].includes(e.status)).map((e) => courseOutline(u, e.slug)));
  const fmt = (d: string, o: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }) => new Date(d).toLocaleString('en-GB', { timeZone: u.timezone, ...o });
  return (
    <div className="stack">
      {sp.senha && <div className="alert ok"><Tr en="Password changed. Sessions on other devices have been signed out." block /></div>}
      <h1>Hello, {u.name.split(' ')[0]}!</h1>
      {last && !last.completed_at && (
        <div className="card spread" style={{ borderLeft: '6px solid var(--orange)' }}>
          <div><span className="small muted"><Tr en="Continue where you left off" /></span><br /><b lang="en-GB">{last.title}</b>{last.act_title && <> · {last.act_title}</>}<br />
            <span className="small muted">{fmt(last.updated_at)}</span></div>
          <Link className="btn orange" href={`/aula/${last.lesson_id}${last.slug ? `?a=${last.slug}` : ''}`}>Continue →</Link>
        </div>
      )}
      {!enrols.length && <div className="card"><p><Tr en="You are not enrolled in a course yet." block /></p><Link className="btn" href="/cursos">Choose a course</Link></div>}
      {enrols.filter((e) => !['active', 'completed'].includes(e.status)).map((e) => (
        <div className="alert warn" key={e.id}>{e.title} {e.level}: <Tr en={e.status === 'pending_payment' ? 'proof of payment not sent yet.' : 'proof of payment being checked.'} /> <Link href={`/inscricao/${e.slug}`}>View enrolment</Link></div>
      ))}
      {outlines.map((o) => o && (
        <section className="card" key={o.course.id}>
          <h2>{o.course.title} · {o.course.level} — Unit 1</h2>
          <div className="grid three">
            {o.lessons.map((l: any) => {
              const pct = Math.round((l.required_done / Math.max(1, l.required_total)) * 100);
              const done = !!l.completed_at || (l.required_total > 0 && l.required_done >= l.required_total);
              return (
                <div className={`item lesson-card ${done ? 'done' : ''}`} key={l.id}>
                  <div className="row">
                    <span className="tag">{l.kind === 'social_club' ? 'Social Club' : 'Lesson'}</span>
                    {done ? <span className="tag ok">✓ <Tr en="Completed" /></span> : l.status === 'review' && <span className="tag warn"><Tr en="Test version" /></span>}
                  </div>
                  <h3 style={{ marginTop: 8 }} lang="en-GB">{l.title}</h3>
                  {l.summary_en && <p className="small muted"><Tr en={l.summary_en} pt={l.summary_pt} block /></p>}
                  <div className="progress" aria-label={`${pct}% complete`}><span style={{ width: `${pct}%` }} /></div>
                  <p className="small muted">{l.required_done} / {l.required_total}{l.score != null && <> · <b className={l.score >= 80 ? 'ok-text' : ''}>{l.score}%</b></>}</p>
                  <div className="row">
                    <Link className={`btn small ${done ? 'ghost' : ''}`} href={`/aula/${l.id}`}>{done ? 'Review' : l.required_done ? 'Continue' : 'Start'}</Link>
                    {l.required_done > 0 && <a className="linkbtn small" href={`/api/aula/${l.id}/relatorio`} download>📄 PDF</a>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <div className="grid two">
        <section className="card">
          <h2>Live classes</h2>
          {live.length ? live.map((s) => (
            <div className="item" key={s.id}><b>{s.title}</b><br /><span className="small muted">{s.class_name} · {fmt(s.starts_at)}</span><br />
              {s.meeting_url && <a className="btn small" href={s.meeting_url} target="_blank" rel="noopener noreferrer">Join ({s.provider === 'zoom' ? 'Zoom' : 'Google Meet'})</a>}</div>
          )) : <p className="muted"><Tr en="No live classes scheduled." /></p>}
        </section>
        <section className="card">
          <h2>Assignments</h2>
          {tasks.length ? tasks.map((t) => (
            <div className="item" key={t.id}>
              <b>{t.title}</b> {t.sub_status && <span className={`tag ${t.sub_status === 'graded' ? 'ok' : 'warn'}`}>{t.sub_status === 'graded' ? `Marked: ${t.grade}` : 'Submitted'}</span>}
              <p className="small">{t.instructions}</p>
              {t.comment && <p className="small"><b>Teacher’s comment:</b> {t.comment}</p>}
              <details><summary className="small">Submit / update</summary>
                <ActionForm action={submitAssignmentAction} submit="Submit">
                  <input type="hidden" name="assignment" value={t.id} />
                  <div className="field"><label htmlFor={`tx-${t.id}`}>Answer</label><textarea id={`tx-${t.id}`} name="text" lang="en-GB" /></div>
                  <div className="field"><label htmlFor={`f-${t.id}`}>File (optional)</label><input id={`f-${t.id}`} name="file" type="file" accept="application/pdf,image/*" /></div>
                </ActionForm>
              </details>
            </div>
          )) : <p className="muted"><Tr en="No assignments." /></p>}
        </section>
      </div>
    </div>
  );
}
