import { RegisterForm } from '@/components/AuthForms';
export const metadata = { title: 'Criar conta' };
export default function Page() {
  return (<div className="narrow card"><h1>Criar conta</h1><p className="muted">Crie a sua conta de estudante. Depois escolhe o curso e envia o comprovativo.</p><RegisterForm /></div>);
}
