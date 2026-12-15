import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { createCourseAction, createLessonAction, createUnitAction, moveLesson, setCourseStatus, setLessonStatus } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Content' };
const ST: Record<string, string> = { draft: 'Draft', review: 'Teaching review', published: 'Published', archived: 'Archived' };
const cls = (s: string) => (s === 'published' ? 'ok' : s === 'review' ? 'warn' : s === 'archived' ? 'bad' : '');

export default async function Page() {
  await requireUser(['admin', 'coordinator']);
  const courses = await q<any>('SELECT c.*, p.title_en programme FROM courses c JOIN programmes p ON p.id=c.programme_id ORDER BY p.position, c.position, c.title');
  const units = await q<any>('SELECT * FROM units ORDER BY position');
  const lessons = await q<any>(`SELECT l.*, (SELECT count(*) FROM activities a WHERE a.lesson_id=l.id)::int acts FROM lessons l ORDER BY position`);
  return (
    <div className="stack">
      <h1>Content</h1>
      <p className="muted small">Workflow: Draft → Teaching review → Published → (new version) → Archived. Archiving does not delete results.</p>
      {courses.map((c) => (
        <section className="card" key={c.id}>
          <div className="spread">
            <div><span className="tag orange">{c.programme}</span> <b style={{ fontSize: '1.2rem' }}>{c.title} · {c.level}</b> <span className={`tag ${cls(c.status)}`}>{ST[c.status]}</span></div>
            <form action={setCourseStatus} className="row"><input type="hidden" name="id" value={c.id} />
              <select name="status" defaultValue={c.status} aria-label="Course status" style={{ width: 'auto' }}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn small">Apply</button></form>
          </div>
          {units.filter((u) => u.course_id === c.id).map((un) => (
            <div key={un.id} style={{ marginTop: 12 }}>
              <h3>{un.title}</h3>
              <div className="tablewrap"><table className="data"><thead><tr><th>Order</th><th>Session</th><th>Status</th><th>Activities</th><th>Actions</th></tr></thead><tbody>
                {lessons.filter((l) => l.unit_id === un.id).map((l) => (
                  <tr key={l.id}>
                    <td><form action={moveLesson} className="row"><input type="hidden" name="id" value={l.id} />
                      <button className="btn small ghost" name="dir" value="-1" aria-label={`Move up: ${l.title}`}>↑</button><button className="btn small ghost" name="dir" value="1" aria-label={`Move down: ${l.title}`}>↓</button></form></td>
                    <td><b>{l.code}</b> · {l.title}<br /><span className="small muted">{l.source_ref}</span>{l.review_note && <><br /><span className="small" style={{ color: 'var(--warn)' }}>{l.review_note}</span></>}</td>
                    <td><span className={`tag ${cls(l.status)}`}>{ST[l.status]}</span> <span className="small muted">v{l.version}</span></td>
                    <td>{l.acts}</td>
                    <td>
                      <form action={setLessonStatus} className="row"><input type="hidden" name="id" value={l.id} />
                        <select name="status" defaultValue={l.status} aria-label={`Status: ${l.title}`} style={{ width: 'auto' }}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                        <button className="btn small">Apply</button></form>
                      <div className="row" style={{ marginTop: 6 }}><Link href={`/admin/conteudos/aula/${l.id}`}>Edit</Link> · <Link href={`/aula/${l.id}`}>Preview</Link></div>
                    </td>
                  </tr>
                ))}
              </tbody></table></div>
              <details><summary className="small">+ New lesson in this unit</summary>
                <ActionForm action={createLessonAction} submit="Create lesson (draft)">
                  <input type="hidden" name="unit" value={un.id} />
                  <div className="grid two"><div className="field"><label htmlFor={`t-${un.id}`}>Title</label><input id={`t-${un.id}`} name="title" type="text" /></div>
                    <div className="field"><label htmlFor={`c-${un.id}`}>Code</label><input id={`c-${un.id}`} name="code" type="text" placeholder="L03" /></div></div>
                  <div className="field"><label htmlFor={`k-${un.id}`}>Type</label><select id={`k-${un.id}`} name="kind"><option value="lesson">Lesson</option><option value="social_club">Social Club</option></select></div>
                  <div className="field"><label htmlFor={`s-${un.id}`}>Summary</label><input id={`s-${un.id}`} name="summary" type="text" /></div>
                </ActionForm></details>
            </div>
          ))}
          <details style={{ marginTop: 12 }}><summary className="small">+ New unit / module</summary>
            <ActionForm action={createUnitAction} submit="Create unit" resetOnOk><input type="hidden" name="course" value={c.id} />
              <div className="field"><label htmlFor={`u-${c.id}`}>Title</label><input id={`u-${c.id}`} name="title" type="text" placeholder="Unit 2 · …" /></div></ActionForm></details>
        </section>
      ))}
      <details className="card"><summary><b>+ New course</b></summary>
        <ActionForm action={createCourseAction} submit="Create course (draft)" resetOnOk>
          <div className="grid two">
            <div className="field"><label htmlFor="ct">Title</label><input id="ct" name="title" type="text" placeholder="Elementary" /></div>
            <div className="field"><label htmlFor="cl">Level</label><input id="cl" name="level" type="text" placeholder="A2" /></div>
            <div className="field"><label htmlFor="cp">Price (Kz)</label><input id="cp" name="price" type="number" min="0" /></div>
            <div className="field"><label htmlFor="cd">Duration</label><input id="cd" name="duration" type="text" /></div>
          </div>
          <div className="field"><label htmlFor="cm">Format</label><input id="cm" name="modality" type="text" defaultValue="Blended" /></div>
          <div className="field"><label htmlFor="cx">Description</label><textarea id="cx" name="description" /></div>
        </ActionForm>
      </details>
    </div>
  );
}
