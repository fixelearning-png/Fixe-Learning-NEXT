// Autenticação local segura (implementação de referência atrás de uma interface simples).
// Pode ser substituída por um serviço gerido (ex.: Auth.js, Supabase Auth, Cognito) sem alterar as páginas:
// basta manter getCurrentUser(), signIn(), signOut() e os fluxos de tokens.
import 'server-only';
import { cookies, headers } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { q, q1 } from './db';
import { securityEvent } from './audit';

export type Role = 'student' | 'teacher' | 'coordinator' | 'admin' | 'finance';
export type User = {
  id: string; email: string; name: string; role: Role; status: string;
  email_verified_at: string | null; country: string | null; timezone: string; phone: string | null; prefs: Record<string, any>;
};

export const COOKIE = 'fl_session';
export const TERMS_VERSION = '2026-12-v1';
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

let dummyHash: string | undefined;
export const sha256 =(s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');

export async function hashPassword(pw: string) { return bcrypt.hash(pw, 12); }

export function passwordProblems(pw: string): string | null {
  if (pw.length < 10) return 'A palavra-passe deve ter pelo menos 10 caracteres.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Use letras e números na palavra-passe.';
  return null;
}

async function clientIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? 'local';
}

export async function createSession(userId: string) {
  const token = newToken();
  const ttl = Number(process.env.SESSION_TTL_HOURS ?? 72);
  const h = await headers();
  await q("INSERT INTO sessions(id, user_id, expires_at, user_agent) VALUES ($1,$2, now() + ($3 || ' hours')::interval, $4)", [sha256(token), userId, String(ttl), h.get('user-agent')?.slice(0, 200) ?? null]);
  const c = await cookies();
  c.set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: ttl * 3600 });
}

export async function getCurrentUser(): Promise<User | null> {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (!token) return null;
  return q1<User>(
    `SELECT u.id, u.email, u.name, u.role, u.status, u.email_verified_at, u.country, u.timezone, u.phone, u.prefs
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now() AND u.status = 'active'`,
    [sha256(token)],
  );
}

export type SignInResult = { ok: true; user: User } | { ok: false; error: string };

export async function signIn(emailRaw: string, password: string): Promise<SignInResult> {
  const email = emailRaw.trim().toLowerCase();
  const ip = await clientIp();
  const generic = 'E-mail ou palavra-passe incorrectos.';
  const u = await q1<User & { password_hash: string; failed_logins: number; locked_until: string | null }>('SELECT * FROM users WHERE email=$1', [email]);
  if (!u) {
    dummyHash ??= await bcrypt.hash('fixe-learning-timing', 12);
    await bcrypt.compare(password, dummyHash); // tempo semelhante para e-mails inexistentes (evita enumeração)
    await securityEvent(null, email, 'login_unknown_email', ip);
    return { ok: false, error: generic };
  }
  if (u.locked_until && new Date(u.locked_until) > new Date()) {
    await securityEvent(u.id, email, 'login_while_locked', ip);
    return { ok: false, error: `Conta bloqueada temporariamente após várias tentativas. Tente de novo dentro de ${LOCK_MINUTES} minutos ou recupere a palavra-passe.` };
  }
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) {
    const failed = u.failed_logins + 1;
    const lock = failed >= MAX_FAILED;
    await q(`UPDATE users SET failed_logins=$2, locked_until=${lock ? `now() + interval '${LOCK_MINUTES} minutes'` : 'locked_until'} WHERE id=$1`, [u.id, lock ? 0 : failed]);
    await securityEvent(u.id, email, lock ? 'account_locked' : 'login_failed', ip);
    return { ok: false, error: lock ? `Demasiadas tentativas. A conta ficou bloqueada durante ${LOCK_MINUTES} minutos.` : generic };
  }
  if (u.status === 'pending' || !u.email_verified_at) return { ok: false, error: 'Confirme primeiro o seu e-mail. Procure a mensagem de verificação na sua caixa de correio.' };
  if (u.status !== 'active') return { ok: false, error: 'Esta conta não está activa. Contacte o suporte da Fixe Learning.' };
  await q('UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=$1', [u.id]);
  await createSession(u.id);
  await securityEvent(u.id, email, 'login_ok', ip);
  return { ok: true, user: u };
}

export async function signOut(all = false) {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) {
    if (all) await q('DELETE FROM sessions WHERE user_id = (SELECT user_id FROM sessions WHERE id=$1)', [sha256(token)]);
    else await q('DELETE FROM sessions WHERE id=$1', [sha256(token)]);
  }
  c.delete(COOKIE);
}

export async function issueToken(userId: string, kind: 'verify_email' | 'reset_password', minutes: number) {
  const token = newToken();
  await q("UPDATE auth_tokens SET used_at=now() WHERE user_id=$1 AND kind=$2 AND used_at IS NULL", [userId, kind]);
  await q("INSERT INTO auth_tokens(user_id, kind, token_hash, expires_at) VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)", [userId, kind, sha256(token), String(minutes)]);
  return token;
}

/** Consome um token de uso único. Devolve o utilizador ou null (expirado, usado ou inexistente). */
export async function consumeToken(token: string, kind: 'verify_email' | 'reset_password') {
  const row = await q1<{ id: string; user_id: string }>(
    "UPDATE auth_tokens SET used_at=now() WHERE token_hash=$1 AND kind=$2 AND used_at IS NULL AND expires_at > now() RETURNING id, user_id",
    [sha256(token), kind],
  );
  return row?.user_id ?? null;
}
