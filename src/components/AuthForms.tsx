'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { loginAction, registerAction, forgotAction, resetAction, type FormState } from '@/app/actions/auth';

function Alert({ s }: { s: FormState }) {
  if (s.error) return <div className="alert error" role="alert">{s.error}</div>;
  if (s.ok) return <div className="alert ok" role="status">{s.ok}</div>;
  return null;
}
function Field({ name, label, type = 'text', s, hint, auto, required = true }: { name: string; label: string; type?: string; s: FormState; hint?: string; auto?: string; required?: boolean }) {
  const err = s.fieldErrors?.[name];
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={type === 'password' ? undefined : s.fields?.[name]} autoComplete={auto} required={required}
        aria-invalid={!!err} aria-describedby={err ? `${name}-err` : hint ? `${name}-hint` : undefined} />
      {hint && !err && <div className="hint" id={`${name}-hint`}>{hint}</div>}
      {err && <div className="err" id={`${name}-err`}>{err}</div>}
    </div>
  );
}
function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return <button className="btn block" type="submit" disabled={pending}>{pending ? <><span className="loading" aria-hidden /> A enviar…</> : children}</button>;
}

export function LoginForm({ next }: { next?: string }) {
  const [s, act, pending] = useActionState(loginAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <input type="hidden" name="next" value={next ?? ''} />
      <Field name="email" label="E-mail" type="email" s={s} auto="email" />
      <Field name="password" label="Palavra-passe" type="password" s={s} auto="current-password" />
      <Submit pending={pending}>Entrar</Submit>
      <p className="small" style={{ marginTop: 12 }}><Link href="/recuperar">Esqueceu-se da palavra-passe?</Link> · <Link href="/registar">Criar conta</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const [s, act, pending] = useActionState(registerAction, {});
  if (s.ok) return <><Alert s={s} /><p>Abra a mensagem e carregue na ligação para activar a conta. Depois <Link href="/entrar">entre aqui</Link>.</p></>;
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <Field name="name" label="Nome completo" s={s} auto="name" />
      <Field name="email" label="E-mail" type="email" s={s} auto="email" />
      <Field name="country" label="País" s={s} auto="country-name" required={false} />
      <Field name="password" label="Palavra-passe" type="password" s={s} auto="new-password" hint="Pelo menos 10 caracteres, com letras e números." />
      <Field name="password2" label="Repetir palavra-passe" type="password" s={s} auto="new-password" />
      <div className="field">
        <label className="check"><input type="checkbox" name="terms" /> <span>Aceito os <Link href="/termos" target="_blank">termos de utilização e a política de privacidade</Link>.</span></label>
        {s.fieldErrors?.terms && <div className="err">{s.fieldErrors.terms}</div>}
      </div>
      <Submit pending={pending}>Criar conta</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState(forgotAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <Field name="email" label="E-mail da conta" type="email" s={s} auto="email" />
      <Submit pending={pending}>Enviar ligação</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, act, pending] = useActionState(resetAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="Nova palavra-passe" type="password" s={s} auto="new-password" hint="Pelo menos 10 caracteres, com letras e números." />
      <Field name="password2" label="Repetir palavra-passe" type="password" s={s} auto="new-password" />
      <Submit pending={pending}>Guardar e entrar</Submit>
    </form>
  );
}
