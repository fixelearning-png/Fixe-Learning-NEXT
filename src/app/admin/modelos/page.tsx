import { requireUser } from '@/lib/authz';
import { q } from '@/lib/db';
import { ActionForm } from '@/components/Forms';
import { saveSettingAction, saveTemplateAction, testEmailAction } from '@/app/actions/admin';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Templates & brand' };
export default async function Page() {
  await requireUser(['admin']);
  const tpls = await q<any>('SELECT * FROM email_templates ORDER BY key');
  const settings = await q<any>('SELECT * FROM settings ORDER BY key');
  const outbox = await q<any>('SELECT to_email, subject, status, provider, created_at FROM email_outbox ORDER BY created_at DESC LIMIT 15');
  return (
    <div className="stack">
      <h1>Message templates and settings</h1>
      <p className="small muted">Changes take effect immediately, with no new deployment. Variables: {'{{name}} {{link}} {{course}} {{amount}} {{note}} {{lesson}} {{title}} {{when}}'}.</p>
      <div className="grid two">
        {tpls.map((t) => (
          <div className="card" key={t.key}><h3>{t.key}</h3>
            <ActionForm action={saveTemplateAction} submit="Save"><input type="hidden" name="key" value={t.key} />
              <div className="field"><label htmlFor={`s-${t.key}`}>Subject</label><input id={`s-${t.key}`} name="subject" type="text" defaultValue={t.subject} /></div>
              <div className="field"><label htmlFor={`b-${t.key}`}>Message</label><textarea id={`b-${t.key}`} name="body" defaultValue={t.body} style={{ minHeight: 130 }} /></div>
            </ActionForm>
            <form action={testEmailAction}><input type="hidden" name="key" value={t.key} /><button className="linkbtn small">Send me a test</button></form>
          </div>
        ))}
      </div>
      <h2>Settings (brand, contacts, terms, payments, coupons)</h2>
      <div className="grid two">
        {settings.map((s) => (
          <div className="card" key={s.key}><h3>{s.key}</h3>
            <ActionForm action={saveSettingAction} submit="Save"><input type="hidden" name="key" value={s.key} />
              <textarea name="value" aria-label={s.key} defaultValue={JSON.stringify(s.value, null, 2)} style={{ minHeight: 140, fontFamily: 'monospace', fontSize: 14 }} /></ActionForm></div>
        ))}
      </div>
      <div className="card"><h2>Sent messages</h2><div className="tablewrap"><table className="data"><thead><tr><th>To</th><th>Subject</th><th>Status</th><th>Provider</th><th>Date</th></tr></thead><tbody>
        {outbox.map((o, i) => <tr key={i}><td>{o.to_email}</td><td>{o.subject}</td><td>{o.status}</td><td>{o.provider}</td><td>{new Date(o.created_at).toLocaleString('en-GB')}</td></tr>)}</tbody></table></div></div>
    </div>
  );
}
