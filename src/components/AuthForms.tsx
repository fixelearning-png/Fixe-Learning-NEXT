'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { loginAction, registerAction, forgotAction, resetAction, type FormState } from '@/app/actions/auth';
import { SUPPORT_LANGS } from '@/lib/i18n';
import { Tr } from './i18n';

export function Alert({ s }: { s: FormState }) {
  if (s.error) return <div className="alert error" role="alert"><Tr en={s.error} block /></div>;
  if (s.ok) return <div className="alert ok" role="status"><Tr en={s.ok} block /></div>;
  return null;
}
function Field({ name, label, type = 'text', s, hint, auto, required = true }: { name: string; label: string; type?: string; s: FormState; hint?: string; auto?: string; required?: boolean }) {
  const err = s.fieldErrors?.[name];
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={type === 'password' ? undefined : s.fields?.[name]} autoComplete={auto} required={required}
        aria-invalid={!!err} aria-describedby={err ? `${name}-err` : hint ? `${name}-hint` : undefined} />
      {hint && !err && <div className="hint" id={`${name}-hint`}><Tr en={hint} /></div>}
      {err && <div className="err" id={`${name}-err`}><Tr en={err} /></div>}
    </div>
  );
}
function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return <button className="btn block" type="submit" disabled={pending}>{pending ? <><span className="loading" aria-hidden /> Sending…</> : children}</button>;
}

export function LoginForm({ next }: { next?: string }) {
  const [s, act, pending] = useActionState(loginAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <input type="hidden" name="next" value={next ?? ''} />
      <Field name="email" label="Email" type="email" s={s} auto="email" />
      <Field name="password" label="Password" type="password" s={s} auto="current-password" />
      <Submit pending={pending}>Sign in</Submit>
      <p className="small" style={{ marginTop: 12 }}><Link href="/recuperar">Forgot your password?</Link> · <Link href="/registar">Create account</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const [s, act, pending] = useActionState(registerAction, {});
  if (s.ok) return <><Alert s={s} /><p><Tr en="Open the message and click the link to activate your account." block /> <Link href="/entrar">Sign in</Link></p></>;
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <Field name="name" label="Full name" s={s} auto="name" />
      <Field name="email" label="Email" type="email" s={s} auto="email" />
      <Field name="country" label="Country" s={s} auto="country-name" required={false} />
      <div className="field">
        <label htmlFor="support_lang">Support language</label>
        <select id="support_lang" name="support_lang" defaultValue={s.fields?.support_lang ?? 'pt'}>
          {SUPPORT_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          <option value="none">English only (no translation)</option>
        </select>
        <div className="hint"><Tr en="The platform is in English. You can show translations in this language at any time." /></div>
      </div>
      <Field name="password" label="Password" type="password" s={s} auto="new-password" hint="At least 10 characters, with letters and numbers." />
      <Field name="password2" label="Repeat password" type="password" s={s} auto="new-password" />
      <div className="field">
        <label className="check"><input type="checkbox" name="terms" /> <span>I accept the <Link href="/termos" target="_blank">terms of use and privacy policy</Link>.</span></label>
        {s.fieldErrors?.terms && <div className="err"><Tr en={s.fieldErrors.terms} /></div>}
      </div>
      <Submit pending={pending}>Create account</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState(forgotAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <Field name="email" label="Account email" type="email" s={s} auto="email" />
      <Submit pending={pending}>Send link</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, act, pending] = useActionState(resetAction, {});
  return (
    <form action={act} noValidate>
      <Alert s={s} />
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="New password" type="password" s={s} auto="new-password" hint="At least 10 characters, with letters and numbers." />
      <Field name="password2" label="Repeat password" type="password" s={s} auto="new-password" />
      <Submit pending={pending}>Save and sign in</Submit>
    </form>
  );
}
