'use client';
import { useActionState, useRef } from 'react';
import type { FormState } from '@/app/actions/auth';
import { Tr } from './i18n';

/** Formulário genérico com estado de envio, erros e preservação dos dados. */
export function ActionForm({ action, children, submit, className, resetOnOk }: { action: (s: FormState, fd: FormData) => Promise<FormState>; children: React.ReactNode; submit: string; className?: string; resetOnOk?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [s, act, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const r = await action(prev, fd);
    if (r.ok && resetOnOk) ref.current?.reset();
    return r;
  }, {});
  return (
    <form ref={ref} action={act} className={className} noValidate>
      {s.error && <div className="alert error" role="alert"><Tr en={s.error} block /></div>}
      {s.ok && <div className="alert ok" role="status"><Tr en={s.ok} block /></div>}
      {s.fieldErrors && Object.values(s.fieldErrors).map((e) => <div key={e} className="alert error" role="alert"><Tr en={e} block /></div>)}
      <fieldset disabled={pending} style={{ border: 0, padding: 0, margin: 0 }}>{children}</fieldset>
      <button className="btn" type="submit" disabled={pending}>{pending ? <><span className="loading" aria-hidden /> Sending…</> : submit}</button>
    </form>
  );
}
