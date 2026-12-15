'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { q, q1 } from '@/lib/db';
import { consumeToken, createSession, getCurrentUser, hashPassword, issueToken, passwordProblems, signIn, signOut, TERMS_VERSION } from '@/lib/auth';
import { sendTemplate } from '@/lib/email';
import { audit, securityEvent } from '@/lib/audit';
import { SUPPORT_LANGS } from '@/lib/i18n';

export type FormState = { error?: string; ok?: string; fields?: Record<string, string>; fieldErrors?: Record<string, string> };
const APP = () => process.env.APP_URL ?? 'http://localhost:3000';

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '');
  const password = String(fd.get('password') ?? '');
  const next = String(fd.get('next') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.', fields: { email } };
  const r = await signIn(email, password);
  if (!r.ok) return { error: r.error, fields: { email } };
  const home = r.user.role === 'student' ? '/painel' : r.user.role === 'teacher' ? '/professor' : '/admin';
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : home);
}

export async function logoutAction() {
  await signOut(false);
  redirect('/entrar');
}
export async function logoutAllAction() {
  const u = await getCurrentUser();
  await signOut(true);
  if (u) await securityEvent(u.id, u.email, 'logout_all_devices', null);
  redirect('/entrar?saida=todos');
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.string().trim().toLowerCase().email('Invalid email.'),
  country: z.string().trim().max(60).optional(),
  password: z.string(),
  terms: z.literal('on', { errorMap: () => ({ message: 'You need to accept the terms.' }) }),
});

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(fd.entries()) as Record<string, string>;
  const fields = { name: raw.name ?? '', email: raw.email ?? '', country: raw.country ?? '', support_lang: raw.support_lang ?? 'pt' };
  const supportLang = SUPPORT_LANGS.some((l) => l.code === raw.support_lang) ? raw.support_lang : raw.support_lang === 'none' ? 'none' : 'pt';
  const parsed = registerSchema.safeParse(raw);
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
  const pwErr = passwordProblems(raw.password ?? '');
  if (pwErr) fieldErrors.password = pwErr;
  if (raw.password !== raw.password2) fieldErrors.password2 = 'The passwords don’t match.';
  if (Object.keys(fieldErrors).length || !parsed.success) return { fieldErrors, fields, error: 'Please correct the highlighted fields.' };
  const d = parsed.data;
  const exists = await q1('SELECT 1 FROM users WHERE email=$1', [d.email]);
  // Mensagem idêntica nos dois casos para não revelar se o e-mail já existe.
  const okMsg = 'Account created. We’ve sent a confirmation link to your email.';
  if (exists) {
    await securityEvent(null, d.email, 'register_existing_email', null);
    return { ok: okMsg };
  }
  const user = await q1<{ id: string }>(
    "INSERT INTO users(email, password_hash, name, role, status, country, prefs) VALUES ($1,$2,$3,'student','pending',$4,$5) RETURNING id",
    [d.email, await hashPassword(raw.password), d.name, d.country || null, JSON.stringify({ support_lang: supportLang })]);
  await q('INSERT INTO consents(user_id, terms_version) VALUES ($1,$2)', [user!.id, TERMS_VERSION]);
  const token = await issueToken(user!.id, 'verify_email', 24 * 60);
  await sendTemplate({ to: d.email, template: 'verify_email', vars: { name: d.name, link: `${APP()}/verificar/${token}` } });
  await audit(user!.id, 'user.register', 'user', user!.id, { terms: TERMS_VERSION });
  return { ok: okMsg };
}

export async function verifyEmail(token: string) {
  const userId = await consumeToken(token, 'verify_email');
  if (!userId) return false;
  await q("UPDATE users SET email_verified_at=now(), status=CASE WHEN status='pending' THEN 'active' ELSE status END WHERE id=$1", [userId]);
  await audit(userId, 'user.verify_email', 'user', userId);
  return true;
}

export async function forgotAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const u = await q1<{ id: string; name: string }>("SELECT id, name FROM users WHERE email=$1 AND status IN ('active','pending')", [email]);
  if (u) {
    const token = await issueToken(u.id, 'reset_password', 30);
    await sendTemplate({ to: email, template: 'reset_password', vars: { name: u.name, link: `${APP()}/redefinir/${token}` } });
    await securityEvent(u.id, email, 'password_reset_requested', null);
  }
  return { ok: 'If this email is registered, you’ll receive a link to set a new password (valid for 30 minutes).' };
}

export async function resetAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get('token') ?? '');
  const pw = String(fd.get('password') ?? '');
  const err = passwordProblems(pw);
  if (err) return { fieldErrors: { password: err } };
  if (pw !== fd.get('password2')) return { fieldErrors: { password2: 'The passwords don’t match.' } };
  const userId = await consumeToken(token, 'reset_password');
  if (!userId) return { error: 'This link has expired or has already been used. Request a new one.' };
  await q("UPDATE users SET password_hash=$2, failed_logins=0, locked_until=NULL, email_verified_at=coalesce(email_verified_at, now()), status=CASE WHEN status='pending' THEN 'active' ELSE status END WHERE id=$1", [userId, await hashPassword(pw)]);
  await q('DELETE FROM sessions WHERE user_id=$1', [userId]); // termina sessões noutros dispositivos
  await securityEvent(userId, null, 'password_reset_done', null);
  await createSession(userId);
  redirect('/painel?senha=alterada');
}
