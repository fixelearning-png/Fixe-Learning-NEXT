import { ForgotForm } from '@/components/AuthForms';
export const metadata = { title: 'Recuperar acesso' };
export default function Page() {
  return (<div className="narrow card"><h1>Recuperar acesso</h1><p className="muted">Enviamos uma ligação temporária (30 minutos, uso único).</p><ForgotForm /></div>);
}
