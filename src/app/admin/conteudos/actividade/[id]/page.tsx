import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { saveActivityAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
const TEMPLATES: Record<string, object> = {
  choice: { type: 'choice', items: [{ id: '1', prompt: 'Question?', options: ['A', 'B'], answer: 'A' }] },
  gapfill: { type: 'gapfill', items: [{ id: '1', before: 'I', after: 'from Angola.', answer: ['’m'] }] },
  typed: { type: 'typed', items: [{ id: '1', prompt: 'What’s his surname?', answer: ['Lima'] }] },
  dialogue: { type: 'dialogue', roleplay: true, roles: ['A', 'B'], lines: [{ s: 'A', t: 'Hi!' }, { s: 'B', t: 'Hello!' }] },
  checklist: { type: 'checklist', items: ['I can …'] },
};
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aula?: string; tipo?: string }> }) {
  await requireUser(['admin', 'coordinator']);
  const { id } = await params; const sp = await searchParams;
  const isNew = id === 'nova';
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const a = isNew ? null : await q1<any>('SELECT * FROM activities WHERE id=$1', [id]);
  if (!isNew && !a) notFound();
  const lessonId = a?.lesson_id ?? sp.aula;
  const versions = a ? await q<any>('SELECT version, changed_at, u.name FROM activity_versions v LEFT JOIN users u ON u.id=v.changed_by WHERE activity_id=$1 ORDER BY version DESC LIMIT 10', [id]) : [];
  const content = a?.content ?? TEMPLATES[sp.tipo ?? 'choice'] ?? TEMPLATES.choice;
  return (
    <div className="stack">
      <p><Link href={`/admin/conteudos/aula/${lessonId}`}>← Lesson</Link></p>
      <h1>{isNew ? 'New activity' : a.title}</h1>
      {isNew && <p className="small">Templates: {Object.keys(TEMPLATES).map((t) => <Link key={t} href={`?aula=${lessonId}&tipo=${t}`} style={{ marginRight: 8 }}>{t}</Link>)}</p>}
      <div className="card">
        <ActionForm action={saveActivityAction} submit={isNew ? 'Create (draft)' : 'Save new version'}>
          <input type="hidden" name="id" value={a?.id ?? ''} /><input type="hidden" name="lesson" value={lessonId} />
          <div className="grid two">
            <div className="field"><label htmlFor="t">Title</label><input id="t" name="title" type="text" defaultValue={a?.title ?? ''} /></div>
            <div className="field"><label htmlFor="s">Stage</label><select id="s" name="stage" defaultValue={a?.stage ?? 'practice'}>
              {['objectives', 'context', 'comprehension', 'model', 'practice', 'review', 'extension'].map((x) => <option key={x}>{x}</option>)}</select></div>
          </div>
          <div className="field"><label htmlFor="ie">Student instructions (English, one short sentence)</label><textarea id="ie" name="instructions_en" defaultValue={a?.instructions_en ?? ''} /></div>
          <div className="field"><label htmlFor="i">Instructions — Portuguese translation</label><textarea id="i" name="instructions_pt" defaultValue={a?.instructions_pt ?? ''} /></div>
          <div className="field"><label className="check"><input type="checkbox" name="required" defaultChecked={a ? a.required : true} /> <span>Required for completion</span></label></div>
          <div className="field"><label htmlFor="c">Content (JSON)</label><textarea id="c" name="content" style={{ minHeight: 360, fontFamily: 'monospace', fontSize: 14 }} defaultValue={JSON.stringify(content, null, 2)} />
            <div className="hint">Media references: image “L01/alex”, audio “L01_Dialogue_B”, video “L01_Video_Silent”. Text fields can have a translation with the suffix _pt (e.g. text_en / text_pt). Each save creates a new version; previous results are kept.</div></div>
        </ActionForm>
      </div>
      {versions.length > 0 && <div className="card"><h2>Versions</h2><ul>{versions.map((v) => <li key={v.version}>v{v.version} · {new Date(v.changed_at).toLocaleString('en-GB')} · {v.name ?? 'seed'}</li>)}</ul></div>}
    </div>
  );
}
