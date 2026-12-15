import { notFound } from 'next/navigation';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Test mailbox' };
// Só em desenvolvimento/teste com EMAIL_DRIVER=outbox: mostra os e-mails "enviados" para seguir as ligações de verificação.
export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  if (process.env.EMAIL_DRIVER !== 'outbox' || process.env.ALLOW_DEV_MAILBOX !== '1') notFound();
  const { to } = await searchParams;
  const rows = await q('SELECT to_email, subject, body, created_at FROM email_outbox WHERE ($1::text IS NULL OR to_email=$1) ORDER BY created_at DESC LIMIT 30', [to ?? null]);
  return (
    <div className="stack">
      <h1>Test mailbox</h1>
      <div className="alert warn">Test environment: replaces real email sending. Disabled in production.</div>
      {rows.map((r: any, i: number) => (
        <article className="card" key={i}>
          <div className="spread"><b>{r.subject}</b><span className="small muted">{r.to_email} · {new Date(r.created_at).toLocaleString('en-GB')}</span></div>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{r.body.split(/(https?:\/\/\S+)/).map((p: string, j: number) => p.startsWith('http') ? <a key={j} href={p}>{p}</a> : p)}</pre>
        </article>
      ))}
      {!rows.length && <p>No messages.</p>}
    </div>
  );
}
