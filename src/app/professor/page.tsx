import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Classes' };
export default async function Page() {
  const u = await requireUser(['teacher', 'admin', 'coordinator']);
  // Professor: só as turmas atribuídas (filtrado na consulta, no servidor).
  const rows = await q<any>(`SELECT k.*, c.title course, c.level, (SELECT count(*) FROM class_members m WHERE m.class_id=k.id)::int n,
      (SELECT count(*) FROM submissions s JOIN assignments a ON a.id=s.assignment_id WHERE a.class_id=k.id AND s.status='submitted')::int to_grade,
      (SELECT min(starts_at) FROM live_sessions s WHERE s.class_id=k.id AND s.ends_at > now()) next_live
    FROM classes k JOIN courses c ON c.id=k.course_id WHERE ($1 <> 'teacher' OR k.teacher_id=$2) ORDER BY k.name`, [u.role, u.id]);
  return (
    <div className="stack">
      <h1>{u.role === 'teacher' ? 'My classes' : 'Classes'}</h1>
      {!rows.length && <p className="muted">No classes assigned.</p>}
      <div className="grid two">
        {rows.map((k) => (
          <div className="card" key={k.id}>
            <h2>{k.name}</h2>
            <p className="small muted">{k.course} {k.level} · {k.schedule} · {k.n} students</p>
            <p className="small">Next live class: {k.next_live ? new Date(k.next_live).toLocaleString('en-GB', { timeZone: u.timezone, dateStyle: 'medium', timeStyle: 'short' }) : '—'}<br />Assignments to mark: <b>{k.to_grade}</b></p>
            <Link className="btn" href={`/professor/turma/${k.id}`}>Open class</Link>
          </div>
        ))}
      </div>
    </div>
  );
}
