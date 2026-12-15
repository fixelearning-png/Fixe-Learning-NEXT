import { q } from './db';
import { sendTemplate } from './email';

export async function notify(userId: string, title: string, body: string, link?: string) {
  await q('INSERT INTO notifications(user_id, title, body, link) VALUES ($1,$2,$3,$4)', [userId, title, body, link ?? null]);
}
export async function notifyAndEmail(user: { id: string; email: string; name: string }, title: string, body: string, template: string, vars: Record<string, string>, link?: string) {
  await notify(user.id, title, body, link);
  await sendTemplate({ to: user.email, template, vars: { name: user.name, ...vars } });
}
