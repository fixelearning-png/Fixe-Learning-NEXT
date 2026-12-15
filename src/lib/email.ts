// Camada de e-mail com fornecedor substituível. Driver "outbox": grava na base de dados (desenvolvimento/teste).
import { q, q1 } from './db';

export type Mail = { to: string; template: string; vars: Record<string, string> };

function render(s: string, vars: Record<string, string>) {
  return s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
}

export async function sendTemplate({ to, template, vars }: Mail) {
  const t = await q1<{ subject: string; body: string }>('SELECT subject, body FROM email_templates WHERE key=$1', [template]);
  const subject = render(t?.subject ?? template, vars);
  const body = render(t?.body ?? JSON.stringify(vars), vars);
  const driver = process.env.EMAIL_DRIVER ?? 'outbox';
  if (driver === 'outbox') {
    await q("INSERT INTO email_outbox(to_email, template, subject, body, status, provider, sent_at) VALUES ($1,$2,$3,$4,'sent','outbox',now())", [to, template, subject, body]);
    return;
  }
  // Ponto de extensão: SMTP / SES / SendGrid. Até estar configurado, fica em fila para reenvio.
  await q("INSERT INTO email_outbox(to_email, template, subject, body, status, provider) VALUES ($1,$2,$3,$4,'queued',$5)", [to, template, subject, body, driver]);
}
