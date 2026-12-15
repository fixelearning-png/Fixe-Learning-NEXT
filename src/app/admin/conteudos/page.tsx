import Link from 'next/link';
import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { createCourseAction, createLessonAction, createUnitAction, moveLesson, setCourseStatus, setLessonStatus } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Conteúdos' };
const ST: Record<string, string> = { draft: 'Rascunho', review: 'Revisão pedagógica', published: 'Publicado', archived: 'Arquivado' };
const cls = (s: string) => (s === 'published' ? 'ok' : s === 'review' ? 'warn' : s === 'archived' ? 'bad' : '');

export default async function Page() {
  await requireUser(['admin', 'coordinator']);
  const courses = await q<any>('SELECT c.*, p.title_pt programme FROM courses c JOIN programmes p ON p.id=c.programme_id ORDER BY p.position, c.position, c.title');
  const units = await q<any>('SELECT * FROM units ORDER BY position');
  const lessons = await q<any>(`SELECT l.*, (SELECT count(*) FROM activities a WHERE a.lesson_id=l.id)::int acts FROM lessons l ORDER BY position`);
  return (
    <div className="stack">
      <h1>Conteúdos</h1>
      <p className="muted small">Fluxo: Rascunho → Revisão pedagógica → Publicado → (nova versão) → Arquivado. Arquivar não apaga resultados.</p>
      {courses.map((c) => (
        <section className="card" key={c.id}>
          <div className="spread">
            <div><span className="tag orange">{c.programme}</span> <b style={{ fontSize: '1.2rem' }}>{c.title} · {c.level}</b> <span className={`tag ${cls(c.status)}`}>{ST[c.status]}</span></div>
            <form action={setCourseStatus} className="row"><input type="hidden" name="id" value={c.id} />
              <select name="status" defaultValue={c.status} aria-label="Estado do curso" style={{ width: 'auto' }}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn small">Aplicar</button></form>
          </div>
          {units.filter((u) => u.course_id === c.id).map((un) => (
            <div key={un.id} style={{ marginTop: 12 }}>
              <h3>{un.title}</h3>
              <div className="tablewrap"><table className="data"><thead><tr><th>Ordem</th><th>Sessão</th><th>Estado</th><th>Actividades</th><th>Acções</th></tr></thead><tbody>
                {lessons.filter((l) => l.unit_id === un.id).map((l) => (
                  <tr key={l.id}>
                    <td><form action={moveLesson} className="row"><input type="hidden" name="id" value={l.id} />
                      <button className="btn small ghost" name="dir" value="-1" aria-label={`Subir ${l.title}`}>↑</button><button className="btn small ghost" name="dir" value="1" aria-label={`Descer ${l.title}`}>↓</button></form></td>
                    <td><b>{l.code}</b> · {l.title}<br /><span className="small muted">{l.source_ref}</span>{l.review_note && <><br /><span className="small" style={{ color: 'var(--warn)' }}>{l.review_note}</span></>}</td>
                    <td><span className={`tag ${cls(l.status)}`}>{ST[l.status]}</span> <span className="small muted">v{l.version}</span></td>
                    <td>{l.acts}</td>
                    <td>
                      <form action={setLessonStatus} className="row"><input type="hidden" name="id" value={l.id} />
                        <select name="status" defaultValue={l.status} aria-label={`Estado de ${l.title}`} style={{ width: 'auto' }}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                        <button className="btn small">Aplicar</button></form>
                      <div className="row" style={{ marginTop: 6 }}><Link href={`/admin/conteudos/aula/${l.id}`}>Editar</Link> · <Link href={`/aula/${l.id}`}>Pré-visualizar</Link></div>
                    </td>
                  </tr>
                ))}
              </tbody></table></div>
              <details><summary className="small">+ Nova aula nesta unidade</summary>
                <ActionForm action={createLessonAction} submit="Criar aula (rascunho)">
                  <input type="hidden" name="unit" value={un.id} />
                  <div className="grid two"><div className="field"><label htmlFor={`t-${un.id}`}>Título</label><input id={`t-${un.id}`} name="title" type="text" /></div>
                    <div className="field"><label htmlFor={`c-${un.id}`}>Código</label><input id={`c-${un.id}`} name="code" type="text" placeholder="L03" /></div></div>
                  <div className="field"><label htmlFor={`k-${un.id}`}>Tipo</label><select id={`k-${un.id}`} name="kind"><option value="lesson">Aula</option><option value="social_club">Social Club</option></select></div>
                  <div className="field"><label htmlFor={`s-${un.id}`}>Resumo (PT)</label><input id={`s-${un.id}`} name="summary" type="text" /></div>
                </ActionForm></details>
            </div>
          ))}
          <details style={{ marginTop: 12 }}><summary className="small">+ Nova unidade / módulo</summary>
            <ActionForm action={createUnitAction} submit="Criar unidade" resetOnOk><input type="hidden" name="course" value={c.id} />
              <div className="field"><label htmlFor={`u-${c.id}`}>Título</label><input id={`u-${c.id}`} name="title" type="text" placeholder="Unit 2 · …" /></div></ActionForm></details>
        </section>
      ))}
      <details className="card"><summary><b>+ Novo curso</b></summary>
        <ActionForm action={createCourseAction} submit="Criar curso (rascunho)" resetOnOk>
          <div className="grid two">
            <div className="field"><label htmlFor="ct">Título</label><input id="ct" name="title" type="text" placeholder="Elementary" /></div>
            <div className="field"><label htmlFor="cl">Nível</label><input id="cl" name="level" type="text" placeholder="A2" /></div>
            <div className="field"><label htmlFor="cp">Preço (Kz)</label><input id="cp" name="price" type="number" min="0" /></div>
            <div className="field"><label htmlFor="cd">Duração</label><input id="cd" name="duration" type="text" /></div>
          </div>
          <div className="field"><label htmlFor="cm">Modalidade</label><input id="cm" name="modality" type="text" defaultValue="Híbrido" /></div>
          <div className="field"><label htmlFor="cx">Descrição</label><textarea id="cx" name="description" /></div>
        </ActionForm>
      </details>
    </div>
  );
}
