import Link from 'next/link';
import { verifyEmail } from '@/app/actions/auth';
import { Tr } from '@/components/i18n';
export const metadata = { title: 'Confirm email' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ok = await verifyEmail(token);
  return (
    <div className="narrow card">
      <h1>Confirm email</h1>
      {ok ? <><div className="alert ok"><Tr en="Email confirmed. Your account is active." block /></div><Link className="btn" href="/entrar">Sign in</Link></>
          : <><div className="alert error"><Tr en="This link has expired or has already been used." block /></div><Link href="/recuperar">Request a new link</Link></>}
    </div>
  );
}
