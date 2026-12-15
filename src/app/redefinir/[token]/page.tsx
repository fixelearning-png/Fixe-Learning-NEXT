import { ResetForm } from '@/components/AuthForms';
export const metadata = { title: 'New password' };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (<div className="narrow card"><h1>New password</h1><ResetForm token={token} /></div>);
}
