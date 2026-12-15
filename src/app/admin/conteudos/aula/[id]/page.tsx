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
      <p><Link href="/admin/conteudos">← Content</Link></p>
      <h1>{l.code} · {l.title}</h1>
      <div className="card">
        <ActionForm action={updateLessonAction} submit="Save lesson">
          <input type="hidden" name="id" value={l.id} />
          <div className="field"><label htmlFor="t">Title</label><input id="t" name="title" type="text" defaultValue={l.title} /></div>
          <div className="field"><label htmlFor="se">Summary (English)</label><input id="se" name="summary_en" type="text" defaultValue={l.summary_en ?? ''} /></div>
          <div className="field"><label htmlFor="s">Summary — Portuguese translation</label><input id="s" name="summary_pt" type="text" defaultValue={l.summary_pt ?? ''} /></div>
          <div className="field"><label htmlFor="r">Review note / gaps</label><textarea id="r" name="review_note" defaultValue={l.review_note ?? ''} /></div>
          <div className="field" style={{ maxWidth: 320 }}><label htmlFor="a">Available from (optional)</label><input id="a" name="available_from" type="datetime-local" defaultValue={l.available_from ? new Date(l.available_from).toISOString().slice(0, 16) : ''} /></div>
        </ActionForm>
      </div>
      <div className="card">
        <div className="spread"><h2>Activities</h2><Link className="btn small" href={`/admin/conteudos/actividade/nova?aula=${l.id}`}>+ New activity</Link></div>
        <div className="tablewrap"><table className="data"><thead><tr><th>#</th><th>Activity</th><th>Type</th><th>Slides</th><th>Status</th><th></th></tr></thead><tbody>
          {acts.map((a) => (
            <tr key={a.id}>
              <td><form action={moveActivity} className="row"><input type="hidden" name="id" value={a.id} /><button className="btn small ghost" name="dir" value="-1" aria-label="Move up">↑</button><button className="btn small ghost" name="dir" value="1" aria-label="Move down">↓</button></form></td>
              <td><b>{a.title}</b><br /><span className="small muted">{a.stage}{a.required ? '' : ' · optional'}{a.scored ? ' · scored' : ''} · v{a.version}</span></td>
              <td>{a.type}</td><td className="small">{a.source_slides}</td>
              <td><form action={setActivityStatus} className="row"><input type="hidden" name="id" value={a.id} />
                <select name="status" defaultValue={a.status} aria-label="Status" style={{ width: 'auto' }}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select><button className="btn small">OK</button></form></td>
              <td><Link href={`/admin/conteudos/actividade/${a.id}`}>Edit</Link></td>
            </tr>
          ))}
        </tbody></table></div>
      </div>
    </div>
  );
}
