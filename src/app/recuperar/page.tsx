import { ForgotForm } from '@/components/AuthForms';
import { Tr } from '@/components/i18n';
export const metadata = { title: 'Reset access' };
export default function Page() {
  return (<div className="narrow card"><h1>Reset access</h1><p className="muted"><Tr en="We’ll send you a temporary link (30 minutes, single use)." block /></p><ForgotForm /></div>);
}
