import { LoginForm } from '@/components/AuthForms';
import { Tr } from '@/components/i18n';
export const metadata = { title: 'Sign in' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; saida?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="narrow card">
      <h1>Sign in</h1>
      {sp.saida === 'todos' && <div className="alert info"><Tr en="You have been signed out on all devices." block /></div>}
      <LoginForm next={sp.next} />
    </div>
  );
}
