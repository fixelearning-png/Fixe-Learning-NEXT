import { RegisterForm } from '@/components/AuthForms';
import { Tr } from '@/components/i18n';
export const metadata = { title: 'Create account' };
export default function Page() {
  return (<div className="narrow card"><h1>Create account</h1><p className="muted"><Tr en="Create your student account. Then choose a course and upload your proof of payment." block /></p><RegisterForm /></div>);
}
