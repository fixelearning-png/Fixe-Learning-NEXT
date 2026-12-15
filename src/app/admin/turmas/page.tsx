import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { addMemberAction, createClassAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Classes' };
export default async function Page() {
  await requireUser(['admin', 'coordinator']);
  const classes = await q<any>(`SELECT k.*, c.title course, u.name teacher, (SELECT count(*) FROM class_members m WHERE m.class_id=k.id)::int n FROM classes k JOIN courses c ON c.id=k.course_id LEFT JOIN users u ON u.id=k.teacher_id ORDER BY k.name`);
  const teachers = await q<any>("SELECT id, name FROM users WHERE role='teacher' AND status='active' ORDER BY name");
  const courses = await q<any>("SELECT id, title, level FROM courses ORDER BY title");
  return (
    <div className="stack">
      <h1>Classes</h1>
      {classes.map((k) => (
        <div className="card" key={k.id}>
          <div className="spread"><div><b>{k.name}</b><br /><span className="small muted">{k.course} · Teacher: {k.teacher ?? '—'} · {k.schedule} · {k.n}/{k.capacity} places</span></div><Link className="btn small ghost" href={`/professor/turma/${k.id}`}>Open class</Link></div>
          <details><summary className="small">Add a student</summary>
            <ActionForm action={addMemberAction} submit="Add" resetOnOk><input type="hidden" name="class" value={k.id} />
              <div className="field"><label htmlFor={`e-${k.id}`}>Student email</label><input id={`e-${k.id}`} name="email" type="email" /></div></ActionForm></details>
        </div>
      ))}
      <details className="card"><summary><b>+ New class</b></summary>
        <ActionForm action={createClassAction} submit="Create class" resetOnOk>
          <div className="grid two">
            <div className="field"><label htmlFor="n">Name</label><input id="n" name="name" type="text" /></div>
            <div className="field"><label htmlFor="c">Course</label><select id="c" name="course">{courses.map((c) => <option key={c.id} value={c.id}>{c.title} {c.level}</option>)}</select></div>
            <div className="field"><label htmlFor="t">Teacher</label><select id="t" name="teacher"><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            <div className="field"><label htmlFor="cap">Places</label><input id="cap" name="capacity" type="number" defaultValue={12} min={1} /></div>
            <div className="field"><label htmlFor="s">Start</label><input id="s" name="starts_on" type="date" /></div>
            <div className="field"><label htmlFor="e">End</label><input id="e" name="ends_on" type="date" /></div>
          </div>
          <div className="field"><label htmlFor="h">Schedule</label><input id="h" name="schedule" type="text" placeholder="Mon, Wed, Fri · 18:30–20:00" /></div>
        </ActionForm></details>
    </div>
  );
}
