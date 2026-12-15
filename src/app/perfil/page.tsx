import { requireUser } from '@/lib/authz';
import { ActionForm } from '@/components/Forms';
import { updateProfileAction } from '@/app/actions/student';
import { logoutAllAction } from '@/app/actions/auth';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Perfil' };
export default async function Page() {
  const u = await requireUser();
  return (
    <div className="stack narrow" style={{ maxWidth: 620 }}>
      <h1>Perfil</h1>
      <div className="card">
        <p className="small muted">{u.email} · papel: {u.role}</p>
        <ActionForm action={updateProfileAction} submit="Guardar">
          <div className="field"><label htmlFor="name">Nome</label><input id="name" name="name" type="text" defaultValue={u.name} required /></div>
          <div className="field"><label htmlFor="phone">Telefone</label><input id="phone" name="phone" type="text" defaultValue={u.phone ?? ''} /></div>
          <div className="field"><label htmlFor="country">País</label><input id="country" name="country" type="text" defaultValue={u.country ?? ''} /></div>
          <div className="field"><label htmlFor="timezone">Fuso horário</label>
            <select id="timezone" name="timezone" defaultValue={u.timezone}>{['Africa/Luanda', 'Europe/Lisbon', 'Africa/Maputo', 'Atlantic/Cape_Verde', 'America/Sao_Paulo', 'Europe/London'].map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label className="check"><input type="checkbox" name="lowData" defaultChecked={!!u.prefs?.lowData} /> <span>Poupar dados: vídeo 360p, áudio e imagens mais leves</span></label></div>
          <div className="field"><label className="check"><input type="checkbox" name="captions" defaultChecked={u.prefs?.captions !== false} /> <span>Mostrar legendas quando existirem</span></label></div>
        </ActionForm>
      </div>
      <div className="card"><h2>Segurança</h2><form action={logoutAllAction}><button className="btn ghost">Terminar sessão em todos os dispositivos</button></form></div>
    </div>
  );
}
