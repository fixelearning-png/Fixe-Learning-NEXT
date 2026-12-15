import { ResetForm } from '@/components/AuthForms';
export const metadata = { title: 'Nova palavra-passe' };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (<div className="narrow card"><h1>Nova palavra-passe</h1><ResetForm token={token} /></div>);
}
