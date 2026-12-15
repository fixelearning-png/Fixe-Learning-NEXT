import { q1 } from '@/lib/db';
export const metadata = { title: 'Termos' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const t = (await q1<any>("SELECT value FROM settings WHERE key='terms'"))?.value;
  return (<div className="narrow card"><h1>Termos de utilização</h1><p className="small muted">Versão {t?.version}</p><p>{t?.text}</p></div>);
}
