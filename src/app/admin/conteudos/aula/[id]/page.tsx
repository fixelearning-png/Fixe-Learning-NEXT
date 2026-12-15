import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { moveActivity, setActivityStatus, updateLessonAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(['admin', 'coordinator']);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const l = await q1<any>('SELECT * FROM lessons WHERE id=$1', [id]);
  if (!l) notFound();
  const acts = await q<any>('SELECT id, slug, position, type, title, stage, required, scored, status, version, source_slides FROM activities WHERE lesson_id=$1 ORDER BY position', [id]);
  return (
    <div className="stack">
      <p><Link href="/admin/conteudos">← Conteúdos</Link></p>
      <h1>{l.code} · {l.title}</h1>
      <div className="card">
        <ActionForm action={updateLessonAction} submit="Guardar aula">
          <input type="hidden" name="id" value={l.id} />
          <div className="field"><label htmlFor="t">Título</label><input id="t" name="title" type="text" defaultValue={l.title} /></div>
          <div className="field"><label htmlFor="s">Resumo (PT)</label><input id="s" name="summary_pt" type="text" defaultValue={l.summary_pt ?? ''} /></div>
          <div className="field"><label htmlFor="r">Nota de revisão / lacunas</label><textarea id="r" name="review_note" defaultValue={l.review_note ?? ''} /></div>
          <div className="field" style={{ maxWidth: 320 }}><label htmlFor="a">Disponível a partir de (opcional)</label><input id="a" name="available_from" type="datetime-local" defaultValue={l.available_from ? new Date(l.available_from).toISOString().slice(0, 16) : ''} /></div>
        </ActionForm>
      </div>
      <div className="card">
        <div className="spread"><h2>Actividades</h2><Link className="btn small" href={`/admin/conteudos/actividade/nova?aula=${l.id}`}>+ Nova actividade</Link></div>
        <div className="tablewrap"><table className="data"><thead><tr><th>#</th><th>Actividade</th><th>Tipo</th><th>Diapositivos</th><th>Estado</th><th></th></tr></thead><tbody>
          {acts.map((a) => (
            <tr key={a.id}>
              <td><form action={moveActivity} className="row"><input type="hidden" name="id" value={a.id} /><button className="btn small ghost" name="dir" value="-1" aria-label="Subir">↑</button><button className="btn small ghost" name="dir" value="1" aria-label="Descer">↓</button></form></td>
              <td><b>{a.title}</b><br /><span className="small muted">{a.stage}{a.required ? '' : ' · opcional'}{a.scored ? ' · pontuada' : ''} · v{a.version}</span></td>
              <td>{a.type}</td><td className="small">{a.source_slides}</td>
              <td><form action={setActivityStatus} className="row"><input type="hidden" name="id" value={a.id} />
                <select name="status" defaultValue={a.status} aria-label="Estado" style={{ width: 'auto' }}><option value="draft">Rascunho</option><option value="published">Publicada</option><option value="archived">Arquivada</option></select><button className="btn small">OK</button></form></td>
              <td><Link href={`/admin/conteudos/actividade/${a.id}`}>Editar</Link></td>
            </tr>
          ))}
        </tbody></table></div>
      </div>
    </div>
  );
}
