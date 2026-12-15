import Link from 'next/link';
import { verifyEmail } from '@/app/actions/auth';
export const metadata = { title: 'Confirmar e-mail' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ok = await verifyEmail(token);
  return (
    <div className="narrow card">
      <h1>Confirmar e-mail</h1>
      {ok ? <><div className="alert ok">E-mail confirmado. A sua conta está activa.</div><Link className="btn" href="/entrar">Entrar</Link></>
          : <><div className="alert error">Esta ligação expirou ou já foi utilizada.</div><Link href="/recuperar">Pedir nova ligação</Link></>}
    </div>
  );
}
