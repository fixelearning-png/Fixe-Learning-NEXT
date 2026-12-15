import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { updateMediaAltAction, uploadCaptionsAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Media' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  await requireUser(['admin', 'coordinator']);
  const tipo = (await searchParams).tipo ?? 'video';
  const rows = await q<any>(`SELECT m.*, l.code FROM media m LEFT JOIN lessons l ON l.id=m.lesson_id WHERE m.kind=$1 ORDER BY m.key`, [tipo]);
  return (
    <div className="stack">
      <h1>Media library</h1>
      <p className="small muted">All files are in private storage and are only served to users with access to the lesson. Each item can be used in several activities.</p>
      <div className="row">{['video', 'audio', 'image', 'card'].map((t) => <a key={t} className={`btn small ${t === tipo ? '' : 'ghost'}`} href={`?tipo=${t}`}>{t}</a>)}</div>
      <div className="card tablewrap"><table className="data"><thead><tr><th>Item</th><th>Lesson</th><th>Duration / size</th><th>Captions / alt</th><th>Source</th></tr></thead><tbody>
        {rows.map((m) => (
          <tr key={m.id}>
            <td><b>{m.key}</b>{m.kind === 'image' || m.kind === 'card' ? <img src={`/api/media/${m.id}?v=low`} alt="" style={{ width: 90, marginTop: 4 }} loading="lazy" /> : null}</td>
            <td>{m.code}</td>
            <td className="small">{m.duration_s ? `${Number(m.duration_s).toFixed(1)} s · ` : ''}{Math.round(Number(m.bytes) / 1024)} KB</td>
            <td className="small">
              {(m.kind === 'video' || m.kind === 'audio') && <>{m.captions_path ? <span className="tag ok">captions</span> : <span className="tag bad">no captions</span>}
                <details><summary>Upload .vtt</summary><ActionForm action={uploadCaptionsAction} submit="Upload"><input type="hidden" name="media" value={m.id} /><input name="vtt" type="file" accept=".vtt,text/vtt" aria-label="VTT file" /></ActionForm></details></>}
              {(m.kind === 'image' || m.kind === 'card') && <details><summary>{m.alt_text ?? 'alt text'}</summary><ActionForm action={updateMediaAltAction} submit="Save"><input type="hidden" name="media" value={m.id} /><input name="alt" type="text" defaultValue={m.alt_text ?? ''} aria-label="Alt text" /></ActionForm></details>}
            </td>
            <td className="small muted">{m.source_ref}</td>
          </tr>
        ))}
      </tbody></table></div>
    </div>
  );
}
