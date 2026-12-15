import { notFound } from 'next/navigation';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Caixa de correio de teste' };
// Só em desenvolvimento/teste com EMAIL_DRIVER=outbox: mostra os e-mails "enviados" para seguir as ligações de verificação.
export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  if (process.env.EMAIL_DRIVER !== 'outbox' || process.env.ALLOW_DEV_MAILBOX !== '1') notFound();
  const { to } = await searchParams;
  const rows = await q('SELECT to_email, subject, body, created_at FROM email_outbox WHERE ($1::text IS NULL OR to_email=$1) ORDER BY created_at DESC LIMIT 30', [to ?? null]);
  return (
    <div className="stack">
      <h1>Caixa de correio de teste</h1>
      <div className="alert warn">Ambiente de teste: substitui o envio real de e-mails. Desactivado em produção.</div>
      {rows.map((r: any, i: number) => (
        <article className="card" key={i}>
          <div className="spread"><b>{r.subject}</b><span className="small muted">{r.to_email} · {new Date(r.created_at).toLocaleString('pt-PT')}</span></div>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{r.body.split(/(https?:\/\/\S+)/).map((p: string, j: number) => p.startsWith('http') ? <a key={j} href={p}>{p}</a> : p)}</pre>
        </article>
      ))}
      {!rows.length && <p>Sem mensagens.</p>}
    </div>
  );
}
