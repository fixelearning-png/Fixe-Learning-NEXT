import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser, canManageClass } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { createAssignmentAction, createLiveSessionAction, gradeSubmissionAction, saveAttendanceAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Turma' };
const AT: Record<string, string> = { present: 'Presente', late: 'Atraso', absent: 'Falta', excused: 'Falta justificada' };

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
                                                  'score', (SELECT round(100.0*sum(p.score)/nullif(sum(p.max_score),0)) FROM activity_progress p JOIN activities a ON a.id=p.activity_id WHERE a.lesson_id=l.id AND a.scored AND p.user_id=u.id)))
         FROM lessons l JOIN units un ON un.id=l.unit_id WHERE un.course_id=$2) prog
    FROM class_members m JOIN users u ON u.id=m.user_id WHERE m.class_id=$1 ORDER BY u.name`, [id, k.course_id]);
  const sessions = await q<any>('SELECT * FROM live_sessions WHERE class_id=$1 ORDER BY starts_at', [id]);
  const att = await q<any>('SELECT a.* FROM attendance a JOIN live_sessions s ON s.id=a.live_session_id WHERE s.class_id=$1', [id]);
  const tasks = await q<any>('SELECT * FROM assignments WHERE class_id=$1 ORDER BY created_at DESC', [id]);
  const subs = await q<any>('SELECT s.*, u.name FROM submissions s JOIN assignments a ON a.id=s.assignment_id JOIN users u ON u.id=s.user_id WHERE a.class_id=$1 ORDER BY s.created_at DESC', [id]);
  return (
    <div className="stack">
      <p><Link href="/professor">← Turmas</Link></p>
      <h1>{k.name}</h1>
      <p className="muted">{k.course} {k.level} · {k.schedule} · {students.length}/{k.capacity} estudantes</p>

      <section className="card"><h2>Progresso dos estudantes</h2>
        <div className="tablewrap"><table className="data"><thead><tr><th>Estudante</th>{lessons.map((l) => <th key={l.id}>{l.code}</th>)}<th>Última actividade</th></tr></thead><tbody>
          {students.map((s) => {
            const late = !s.last_seen || Date.now() - new Date(s.last_seen).getTime() > 7 * 864e5;
            return (
              <tr key={s.id}><td><b>{s.name}</b><br /><span className="small muted">{s.email}</span></td>
                {lessons.map((l) => { const p = s.prog?.[l.id]; return <td key={l.id}>{p ? `${p.done}/${p.total}` : '—'}{p?.score != null && <><br /><span className="small muted">{p.score}% ex.</span></>}</td>; })}
                <td>{s.last_seen ? new Date(s.last_seen).toLocaleString('pt-PT', { timeZone: u.timezone }) : '—'} {late && <span className="tag bad">em risco</span>}</td></tr>
            );
          })}
        </tbody></table></div>
        {!students.length && <p className="muted">Sem estudantes.</p>}
      </section>

      <section className="card"><h2>Aulas ao vivo e assiduidade</h2>
        {sessions.map((s) => (
          <details key={s.id} className="item"><summary><b>{s.title}</b> · {new Date(s.starts_at).toLocaleString('pt-PT', { timeZone: u.timezone, dateStyle: 'medium', timeStyle: 'short' })} {s.meeting_url && <a href={s.meeting_url} target="_blank" rel="noopener noreferrer">(ligação)</a>}</summary>
            <ActionForm action={saveAttendanceAction} submit="Guardar presenças"><input type="hidden" name="session" value={s.id} />
              <table className="data"><tbody>{students.map((st) => {
                const a = att.find((x) => x.live_session_id === s.id && x.user_id === st.id);
                return <tr key={st.id}><td>{st.name}</td><td><select name={`st-${st.id}`} defaultValue={a?.status ?? ''} aria-label={`Presença de ${st.name}`}><option value="">—</option>{Object.entries(AT).map(([k2, v]) => <option key={k2} value={k2}>{v}</option>)}</select></td>
                  <td><input name={`nt-${st.id}`} type="text" placeholder="Justificação / nota" defaultValue={a?.note ?? ''} aria-label={`Nota de ${st.name}`} /></td></tr>;
              })}</tbody></table>
            </ActionForm>
          </details>
        ))}
        <details><summary className="small">+ Agendar aula ao vivo</summary>
          <ActionForm action={createLiveSessionAction} submit="Agendar e notificar" resetOnOk><input type="hidden" name="class" value={id} />
            <div className="grid two">
              <div className="field"><label htmlFor="lt">Título</label><input id="lt" name="title" type="text" defaultValue="Aula ao vivo" /></div>
              <div className="field"><label htmlFor="ls">Início</label><input id="ls" name="starts_at" type="datetime-local" /></div>
              <div className="field"><label htmlFor="lm">Duração (min)</label><input id="lm" name="minutes" type="number" defaultValue={90} /></div>
              <div className="field"><label htmlFor="lu">Ligação (Google Meet / Zoom / Teams)</label><input id="lu" name="meeting_url" type="url" placeholder="https://meet.google.com/…" /></div>
            </div>
          </ActionForm></details>
      </section>

      <section className="card"><h2>Tarefas</h2>
        {tasks.map((t) => (
          <div key={t.id} className="item"><b>{t.title}</b> <span className="small muted">prazo {t.due_at ? new Date(t.due_at).toLocaleDateString('pt-PT') : '—'}</span><p className="small">{t.instructions}</p>
            {subs.filter((s) => s.assignment_id === t.id).map((s) => (
              <details key={s.id} className="item"><summary>{s.name} — {s.status === 'graded' ? `corrigida (${s.grade}/20)` : 'por corrigir'}</summary>
                {s.text_answer && <blockquote lang="en-GB" style={{ whiteSpace: 'pre-wrap' }}>{s.text_answer}</blockquote>}
                {s.file_path && <p><a href={`/api/files/submissions/${s.id}`} target="_blank" rel="noopener">Abrir ficheiro</a></p>}
                <ActionForm action={gradeSubmissionAction} submit="Guardar correcção"><input type="hidden" name="submission" value={s.id} />
                  <div className="row"><div className="field" style={{ maxWidth: 120 }}><label htmlFor={`g-${s.id}`}>Nota (0–20)</label><input id={`g-${s.id}`} name="grade" type="number" min={0} max={20} step="0.5" defaultValue={s.grade ?? ''} /></div>
                    <div className="field" style={{ flex: 1 }}><label htmlFor={`c-${s.id}`}>Comentário</label><input id={`c-${s.id}`} name="comment" type="text" defaultValue={s.comment ?? ''} /></div></div>
                </ActionForm></details>
            ))}
          </div>
        ))}
        <details><summary className="small">+ Nova tarefa</summary>
          <ActionForm action={createAssignmentAction} submit="Criar tarefa" resetOnOk><input type="hidden" name="class" value={id} />
            <div className="field"><label htmlFor="tt">Título</label><input id="tt" name="title" type="text" /></div>
            <div className="field"><label htmlFor="ti">Instruções</label><textarea id="ti" name="instructions" /></div>
            <div className="field" style={{ maxWidth: 300 }}><label htmlFor="td">Prazo</label><input id="td" name="due_at" type="datetime-local" /></div>
          </ActionForm></details>
      </section>
      <p className="small muted">O formato em pares das actividades (cartões A/B, C/D, E/F e cartões privados) continua disponível nas notas do professor e nos diapositivos aprovados.</p>
    </div>
  );
}
