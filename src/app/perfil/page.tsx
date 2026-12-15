import { requireUser } from '@/lib/authz';
import { ActionForm } from '@/components/Forms';
import { Tr } from '@/components/i18n';
import { SUPPORT_LANGS } from '@/lib/i18n';
import { updateProfileAction } from '@/app/actions/student';
import { logoutAllAction } from '@/app/actions/auth';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Profile' };
const ROLE: Record<string, string> = { student: 'student', teacher: 'teacher', coordinator: 'coordinator', admin: 'admin', finance: 'finance' };
export default async function Page() {
  const u = await requireUser();
  return (
    <div className="stack narrow" style={{ maxWidth: 620 }}>
      <h1>Profile</h1>
      <div className="card">
        <p className="small muted">{u.email} · role: {ROLE[u.role]}</p>
        <ActionForm action={updateProfileAction} submit="Save">
          <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" type="text" defaultValue={u.name} required /></div>
          <div className="field"><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="text" defaultValue={u.phone ?? ''} /></div>
          <div className="field"><label htmlFor="country">Country</label><input id="country" name="country" type="text" defaultValue={u.country ?? ''} /></div>
          <div className="field"><label htmlFor="support_lang">Support language</label>
            <select id="support_lang" name="support_lang" defaultValue={u.prefs?.support_lang ?? 'pt'}>
              {SUPPORT_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              <option value="none">English only (no translation)</option>
            </select>
            <div className="hint"><Tr en="Use the translation button at the top of the page to show or hide translations." /></div></div>
          <div className="field"><label htmlFor="timezone">Time zone</label>
            <select id="timezone" name="timezone" defaultValue={u.timezone}>{['Africa/Luanda', 'Europe/Lisbon', 'Africa/Maputo', 'Atlantic/Cape_Verde', 'America/Sao_Paulo', 'Europe/London'].map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label className="check"><input type="checkbox" name="lowData" defaultChecked={!!u.prefs?.lowData} /> <span>Save data: 360p video, lighter audio and images</span></label></div>
          <div className="field"><label className="check"><input type="checkbox" name="captions" defaultChecked={u.prefs?.captions !== false} /> <span>Show captions when available</span></label></div>
        </ActionForm>
      </div>
      <div className="card"><h2>Security</h2><form action={logoutAllAction}><button className="btn ghost">Sign out on all devices</button></form></div>
    </div>
  );
}
