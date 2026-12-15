import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { courseOutline, resolveMedia, PASS_MARK } from '@/lib/content';
import Sticker from '@/components/Sticker';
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
  const covers = await resolveMedia(outlines.flatMap((o) => (o ? o.lessons.map((l: any) => `img:${l.code}/cover`) : [])), u.id, !!u.prefs?.lowData);
  const fmt = (d: string, o: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }) => new Date(d).toLocaleString('en-GB', { timeZone: u.timezone, ...o });
  return (
    <div className="stack">
      {sp.senha && <div className="alert ok"><Tr en="Password changed. Sessions on other devices have been signed out." block /></div>}
      <h1 className="hello">Hello, {u.name.split(' ')[0]}!</h1>
      {!enrols.length && <div className="card"><p><Tr en="You are not enrolled in a course yet." block /></p><Link className="btn" href="/cursos">Choose a course</Link></div>}
      {enrols.filter((e) => !['active', 'completed'].includes(e.status)).map((e) => (
        <div className="alert warn" key={e.id}>{e.title} {e.level}: <Tr en={e.status === 'pending_payment' ? 'proof of payment not sent yet.' : 'proof of payment being checked.'} /> <Link href={`/inscricao/${e.slug}`}>View enrolment</Link></div>
      ))}
      {outlines.map((o) => {
        if (!o) return null;
        const cur = o.lessons.find((l: any) => !l.locked && !l.passed) ?? null;
        const pct = (l: any) => Math.round((l.required_done / Math.max(1, l.required_total)) * 100);
        const cover = (l: any) => covers[`img:${l.code}/cover`]?.url;
        return (
          <section key={o.course.id} className="stack">
            {cur && (
              <Link className="hero-next" href={`/aula/${cur.id}${last?.lesson_id === cur.id && last.slug ? `?a=${last.slug}` : ''}`}>
                {cover(cur) && <img src={cover(cur)} alt="" />}
                <div className="hero-next-body">
                  <span className="kicker">{cur.required_done ? 'Continue' : cur.kind === 'social_club' ? 'Next · Social Club' : 'Next lesson'}</span>
                  <b lang="en-GB">{cur.title}</b>
                  <div className="thinbar" aria-label={`${pct(cur)}% complete`}><span style={{ width: `${pct(cur)}%` }} /></div>
                  <span className="btn orange big">{cur.required_done ? 'Continue' : 'Start'} <Sticker name="next" size={28} tone="orange" /></span>
                </div>
              </Link>
            )}
            <h2 className="pathtitle">{o.course.title} · {o.course.level} <span className="muted">· Unit 1</span></h2>
            <ol className="path">
              {o.lessons.map((l: any, i: number) => {
                const state = l.passed ? 'done' : l.locked ? 'locked' : l.complete ? 'retry' : l.required_done ? 'going' : 'open';
                const body = (
                  <>
                    <span className="pathnum" aria-hidden>{state === 'done' ? <Sticker name="tick" size={30} tone="ok" /> : state === 'locked' ? <Sticker name="lock" size={30} tone="line" /> : i + 1}</span>
                    <span className="pathimg">{cover(l) && <img src={cover(l)} alt="" />}</span>
                    <span className="pathtext">
                      <span className="small muted">{l.kind === 'social_club' ? 'Social Club' : 'Lesson'}</span>
                      <b lang="en-GB">{l.title}</b>
                      {state === 'done' && <span className="chip ok">{l.unlock_score ?? 100}%</span>}
                      {state === 'retry' && <span className="chip warn">{l.unlock_score}% · <Tr en={`${PASS_MARK}% needed`} pt={`precisa de ${PASS_MARK}%`} /></span>}
                      {state === 'going' && <span className="thinbar"><span style={{ width: `${pct(l)}%` }} /></span>}
                      {state === 'locked' && <span className="small muted"><Tr en="Locked" pt="Bloqueada" /></span>}
                    </span>
                  </>
                );
                return <li key={l.id} className={`pathitem ${state}`}>{state === 'locked' ? <div className="pathcard" aria-disabled>{body}</div> : <Link className="pathcard" href={state === 'retry' ? `/aula/${l.id}?a=__fim` : `/aula/${l.id}`}>{body}</Link>}</li>;
              })}
            </ol>
          </section>
        );
      })}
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
