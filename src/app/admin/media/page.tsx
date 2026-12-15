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
      <h1>Biblioteca de media</h1>
      <p className="small muted">Todos os ficheiros estão em armazenamento privado e só são servidos a utilizadores com acesso à aula. Cada recurso pode ser usado em várias actividades.</p>
      <div className="row">{['video', 'audio', 'image', 'card'].map((t) => <a key={t} className={`btn small ${t === tipo ? '' : 'ghost'}`} href={`?tipo=${t}`}>{t}</a>)}</div>
      <div className="card tablewrap"><table className="data"><thead><tr><th>Recurso</th><th>Aula</th><th>Duração / tamanho</th><th>Legendas / alt</th><th>Origem</th></tr></thead><tbody>
        {rows.map((m) => (
          <tr key={m.id}>
            <td><b>{m.key}</b>{m.kind === 'image' || m.kind === 'card' ? <img src={`/api/media/${m.id}?v=low`} alt="" style={{ width: 90, marginTop: 4 }} loading="lazy" /> : null}</td>
            <td>{m.code}</td>
            <td className="small">{m.duration_s ? `${Number(m.duration_s).toFixed(1)} s · ` : ''}{Math.round(Number(m.bytes) / 1024)} KB</td>
            <td className="small">
              {(m.kind === 'video' || m.kind === 'audio') && <>{m.captions_path ? <span className="tag ok">legendas</span> : <span className="tag bad">sem legendas</span>}
                <details><summary>Carregar .vtt</summary><ActionForm action={uploadCaptionsAction} submit="Carregar"><input type="hidden" name="media" value={m.id} /><input name="vtt" type="file" accept=".vtt,text/vtt" aria-label="Ficheiro VTT" /></ActionForm></details></>}
              {(m.kind === 'image' || m.kind === 'card') && <details><summary>{m.alt_text ?? 'texto alternativo'}</summary><ActionForm action={updateMediaAltAction} submit="Guardar"><input type="hidden" name="media" value={m.id} /><input name="alt" type="text" defaultValue={m.alt_text ?? ''} aria-label="Texto alternativo" /></ActionForm></details>}
            </td>
            <td className="small muted">{m.source_ref}</td>
          </tr>
        ))}
      </tbody></table></div>
    </div>
  );
}
