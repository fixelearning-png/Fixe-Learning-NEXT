import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser, canManageClass } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { createAssignmentAction, createLiveSessionAction, gradeSubmissionAction, saveAttendanceAction, saveOralNoteAction, unlockLessonAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Class' };
const AT: Record<string, string> = { present: 'Present', late: 'Late', absent: 'Absent', excused: 'Excused absence' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(['teacher', 'admin', 'coordinator']);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !(await canManageClass(u, id))) notFound(); // professor de outra turma: 404
  const k = await q1<any>('SELECT k.*, c.title course, c.level FROM classes k JOIN courses c ON c.id=k.course_id WHERE k.id=$1', [id]);
  const lessons = await q<any>(`SELECT l.id, l.code, l.title FROM lessons l JOIN units un ON un.id=l.unit_id WHERE un.course_id=$1 AND l.status IN ('published','review') ORDER BY un.position, l.position`, [k.course_id]);
  const students = await q<any>(`SELECT u.id, u.name, u.email,
      (SELECT max(at) FROM learning_events e WHERE e.user_id=u.id) last_seen,
      (SELECT json_object_agg(l.id, json_build_object('done', (SELECT count(*) FROM activity_progress p JOIN activities a ON a.id=p.activity_id WHERE a.lesson_id=l.id AND a.required AND p.user_id=u.id AND p.status='completed'),
                                                  'total', (SELECT count(*) FROM activities a WHERE a.lesson_id=l.id AND a.required AND a.status='published'),
                                                  'score', (SELECT round(100.0 * count(*) FILTER (WHERE r.value->>'c'='true' OR p2.state->'retry'->r.key->>'c'='true') / nullif(count(*) FILTER (WHERE r.value->>'c' IN ('true','false')),0))               FROM activity_progress p2 JOIN activities a2 ON a2.id=p2.activity_id AND a2.required, jsonb_each(coalesce(p2.state->'results','{}'::jsonb)) r WHERE a2.lesson_id=l.id AND p2.user_id=u.id),
                                                  'unlocked', EXISTS (SELECT 1 FROM lesson_unlocks x WHERE x.lesson_id=l.id AND x.user_id=u.id),
                                                  'spoken', (SELECT count(*) FROM activity_progress p JOIN activities a ON a.id=p.activity_id, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r
                                                              WHERE a.lesson_id=l.id AND a.required AND p.user_id=u.id AND r.value->>'o' IN ('true','rec')),
                                                  'oral', (SELECT count(*) FROM activity_progress p JOIN activities a ON a.id=p.activity_id, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r
                                                              WHERE a.lesson_id=l.id AND a.required AND p.user_id=u.id AND r.value ? 'o')))
         FROM lessons l JOIN units un ON un.id=l.unit_id WHERE un.course_id=$2) prog
    FROM class_members m JOIN users u ON u.id=m.user_id WHERE m.class_id=$1 ORDER BY u.name`, [id, k.course_id]);
  const sessions = await q<any>('SELECT * FROM live_sessions WHERE class_id=$1 ORDER BY starts_at', [id]);
  const att = await q<any>('SELECT a.* FROM attendance a JOIN live_sessions s ON s.id=a.live_session_id WHERE s.class_id=$1', [id]);
  const tasks = await q<any>('SELECT * FROM assignments WHERE class_id=$1 ORDER BY created_at DESC', [id]);
  const orals = await q<any>(`SELECT r.id, r.seconds, r.transcript, r.teacher_note, r.created_at, u.name, l.code FROM oral_recordings r
      JOIN users u ON u.id=r.user_id JOIN lessons l ON l.id=r.lesson_id JOIN class_members m ON m.user_id=r.user_id AND m.class_id=$1
     ORDER BY r.created_at DESC LIMIT 60`, [id]);
  const subs = await q<any>('SELECT s.*, u.name FROM submissions s JOIN assignments a ON a.id=s.assignment_id JOIN users u ON u.id=s.user_id WHERE a.class_id=$1 ORDER BY s.created_at DESC', [id]);
  return (
    <div className="stack">
      <p><Link href="/professor">← Classes</Link></p>
      <h1>{k.name}</h1>
      <p className="muted">{k.course} {k.level} · {k.schedule} · {students.length}/{k.capacity} students</p>

      <section className="card"><h2>Student progress</h2>
        <div className="tablewrap"><table className="data"><thead><tr><th>Student</th>{lessons.map((l) => <th key={l.id}>{l.code}</th>)}<th>Last activity</th></tr></thead><tbody>
          {students.map((s) => {
            const late = !s.last_seen || Date.now() - new Date(s.last_seen).getTime() > 7 * 864e5;
            return (
              <tr key={s.id}><td><b>{s.name}</b><br /><span className="small muted">{s.email}</span></td>
                {lessons.map((l, i) => { const p = s.prog?.[l.id]; return <td key={l.id}>{p ? `${p.done}/${p.total}` : '—'}{p?.score != null && <><br /><span className="small muted">{p.score}% ex.</span></>}
                  {p?.oral > 0 && <><br /><span className="small muted" title="Sentences said aloud">🎤 {p.spoken}/{p.oral}</span></>}
                  {p?.done > 0 && <><br /><a className="small" href={`/api/aula/${l.id}/relatorio?student=${s.id}`} download>PDF report</a></>}
                  {i > 0 && (p?.unlocked ? <><br /><span className="tag ok small">Unlocked</span></> : <form action={unlockLessonAction}><input type="hidden" name="student" value={s.id} /><input type="hidden" name="lesson" value={l.id} /><input type="hidden" name="back" value={`/professor/turma/${id}`} /><button className="linkbtn small">Unlock</button></form>)}
                </td>; })}
                <td>{s.last_seen ? new Date(s.last_seen).toLocaleString('en-GB', { timeZone: u.timezone }) : '—'} {late && <span className="tag bad">at risk</span>}</td></tr>
            );
          })}
        </tbody></table></div>
        {!students.length && <p className="muted">No students.</p>}
      </section>

      <section className="card"><h2>Speaking tasks</h2>
        <p className="small muted">Final speaking task of each lesson, recorded by the students. Listen and leave a short comment.</p>
        {orals.map((o) => (
          <div key={o.id} className="item">
            <b>{o.name}</b> · {o.code} · <span className="small muted">{new Date(o.created_at).toLocaleString('en-GB', { timeZone: u.timezone, dateStyle: 'medium', timeStyle: 'short' })}{o.seconds ? ` · ${o.seconds} s` : ''}</span>
            <audio controls preload="none" src={`/api/files/oral/${o.id}`} style={{ display: 'block', width: '100%', marginTop: 6 }} />
            {o.transcript && <p className="small muted" lang="en-GB">Heard: “{o.transcript}”</p>}
            <form action={saveOralNoteAction} className="row"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={`/professor/turma/${id}`} />
              <input name="note" type="text" defaultValue={o.teacher_note ?? ''} placeholder="Comment for the student (e.g. Very good! Say “I’m” clearly.)" aria-label={`Comment: ${o.name}`} style={{ flex: 1 }} />
              <button className="btn small">{o.teacher_note ? 'Update' : 'Send'}</button></form>
          </div>))}
        {!orals.length && <p className="muted">No recordings yet.</p>}
      </section>

      <section className="card"><h2>Live classes and attendance</h2>
        {sessions.map((s) => (
          <details key={s.id} className="item"><summary><b>{s.title}</b> · {new Date(s.starts_at).toLocaleString('en-GB', { timeZone: u.timezone, dateStyle: 'medium', timeStyle: 'short' })} {s.meeting_url && <a href={s.meeting_url} target="_blank" rel="noopener noreferrer">(link)</a>}</summary>
            <ActionForm action={saveAttendanceAction} submit="Save attendance"><input type="hidden" name="session" value={s.id} />
              <table className="data"><tbody>{students.map((st) => {
                const a = att.find((x) => x.live_session_id === s.id && x.user_id === st.id);
                return <tr key={st.id}><td>{st.name}</td><td><select name={`st-${st.id}`} defaultValue={a?.status ?? ''} aria-label={`Attendance: ${st.name}`}><option value="">—</option>{Object.entries(AT).map(([k2, v]) => <option key={k2} value={k2}>{v}</option>)}</select></td>
                  <td><input name={`nt-${st.id}`} type="text" placeholder="Reason / note" defaultValue={a?.note ?? ''} aria-label={`Note: ${st.name}`} /></td></tr>;
              })}</tbody></table>
            </ActionForm>
          </details>
        ))}
        <details><summary className="small">+ Schedule a live class</summary>
          <ActionForm action={createLiveSessionAction} submit="Schedule and notify" resetOnOk><input type="hidden" name="class" value={id} />
            <div className="grid two">
              <div className="field"><label htmlFor="lt">Title</label><input id="lt" name="title" type="text" defaultValue="Live class" /></div>
              <div className="field"><label htmlFor="ls">Start</label><input id="ls" name="starts_at" type="datetime-local" /></div>
              <div className="field"><label htmlFor="lm">Duration (min)</label><input id="lm" name="minutes" type="number" defaultValue={90} /></div>
              <div className="field"><label htmlFor="lu">Link (Google Meet / Zoom / Teams)</label><input id="lu" name="meeting_url" type="url" placeholder="https://meet.google.com/…" /></div>
            </div>
          </ActionForm></details>
      </section>

      <section className="card"><h2>Assignments</h2>
        {tasks.map((t) => (
          <div key={t.id} className="item"><b>{t.title}</b> <span className="small muted">due {t.due_at ? new Date(t.due_at).toLocaleDateString('en-GB') : '—'}</span><p className="small">{t.instructions}</p>
            {subs.filter((s) => s.assignment_id === t.id).map((s) => (
              <details key={s.id} className="item"><summary>{s.name} — {s.status === 'graded' ? `marked (${s.grade}/20)` : 'to mark'}</summary>
                {s.text_answer && <blockquote lang="en-GB" style={{ whiteSpace: 'pre-wrap' }}>{s.text_answer}</blockquote>}
                {s.file_path && <p><a href={`/api/files/submissions/${s.id}`} target="_blank" rel="noopener">Open file</a></p>}
                <ActionForm action={gradeSubmissionAction} submit="Save feedback"><input type="hidden" name="submission" value={s.id} />
                  <div className="row"><div className="field" style={{ maxWidth: 120 }}><label htmlFor={`g-${s.id}`}>Grade (0–20)</label><input id={`g-${s.id}`} name="grade" type="number" min={0} max={20} step="0.5" defaultValue={s.grade ?? ''} /></div>
                    <div className="field" style={{ flex: 1 }}><label htmlFor={`c-${s.id}`}>Comment</label><input id={`c-${s.id}`} name="comment" type="text" defaultValue={s.comment ?? ''} /></div></div>
                </ActionForm></details>
            ))}
          </div>
        ))}
        <details><summary className="small">+ New assignment</summary>
          <ActionForm action={createAssignmentAction} submit="Create assignment" resetOnOk><input type="hidden" name="class" value={id} />
            <div className="field"><label htmlFor="tt">Title</label><input id="tt" name="title" type="text" /></div>
            <div className="field"><label htmlFor="ti">Instructions</label><textarea id="ti" name="instructions" /></div>
            <div className="field" style={{ maxWidth: 300 }}><label htmlFor="td">Due date</label><input id="td" name="due_at" type="datetime-local" /></div>
          </ActionForm></details>
      </section>
      <p className="small muted">The pair-work format (cards A/B, C/D, E/F and private cards) is still available in the teacher’s notes and the approved slides.</p>
    </div>
  );
}
