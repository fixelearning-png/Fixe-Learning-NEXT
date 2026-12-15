import { LoginForm } from '@/components/AuthForms';
export const metadata = { title: 'Entrar' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; saida?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="narrow card">
      <h1>Entrar</h1>
      {sp.saida === 'todos' && <div className="alert info">Sessão terminada em todos os dispositivos.</div>}
      <LoginForm next={sp.next} />
    </div>
  );
}
