import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { addMemberAction, createClassAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Turmas' };
export default async function Page() {
  await requireUser(['admin', 'coordinator']);
  const classes = await q<any>(`SELECT k.*, c.title course, u.name teacher, (SELECT count(*) FROM class_members m WHERE m.class_id=k.id)::int n FROM classes k JOIN courses c ON c.id=k.course_id LEFT JOIN users u ON u.id=k.teacher_id ORDER BY k.name`);
  const teachers = await q<any>("SELECT id, name FROM users WHERE role='teacher' AND status='active' ORDER BY name");
  const courses = await q<any>("SELECT id, title, level FROM courses ORDER BY title");
  return (
    <div className="stack">
      <h1>Turmas</h1>
      {classes.map((k) => (
        <div className="card" key={k.id}>
          <div className="spread"><div><b>{k.name}</b><br /><span className="small muted">{k.course} · Professor: {k.teacher ?? '—'} · {k.schedule} · {k.n}/{k.capacity} vagas</span></div><Link className="btn small ghost" href={`/professor/turma/${k.id}`}>Abrir turma</Link></div>
          <details><summary className="small">Matricular estudante</summary>
            <ActionForm action={addMemberAction} submit="Adicionar" resetOnOk><input type="hidden" name="class" value={k.id} />
              <div className="field"><label htmlFor={`e-${k.id}`}>E-mail do estudante</label><input id={`e-${k.id}`} name="email" type="email" /></div></ActionForm></details>
        </div>
      ))}
      <details className="card"><summary><b>+ Nova turma</b></summary>
        <ActionForm action={createClassAction} submit="Criar turma" resetOnOk>
          <div className="grid two">
            <div className="field"><label htmlFor="n">Nome</label><input id="n" name="name" type="text" /></div>
            <div className="field"><label htmlFor="c">Curso</label><select id="c" name="course">{courses.map((c) => <option key={c.id} value={c.id}>{c.title} {c.level}</option>)}</select></div>
            <div className="field"><label htmlFor="t">Professor</label><select id="t" name="teacher"><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            <div className="field"><label htmlFor="cap">Vagas</label><input id="cap" name="capacity" type="number" defaultValue={12} min={1} /></div>
            <div className="field"><label htmlFor="s">Início</label><input id="s" name="starts_on" type="date" /></div>
            <div className="field"><label htmlFor="e">Fim</label><input id="e" name="ends_on" type="date" /></div>
          </div>
          <div className="field"><label htmlFor="h">Horário</label><input id="h" name="schedule" type="text" placeholder="2.ª, 4.ª e 6.ª · 18:30–20:00" /></div>
        </ActionForm></details>
    </div>
  );
}
