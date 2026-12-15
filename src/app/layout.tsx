import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { q1 } from '@/lib/db';
import { logoutAction } from './actions/auth';

export const metadata: Metadata = {
  title: { default: 'Fixe Learning NEXT', template: '%s · Fixe Learning' },
  description: 'Aprender Inglês é Fixe! Plataforma de aprendizagem da Fixe Learning.',
  icons: { icon: '/favicon.png', apple: '/brand/icon-192.png' },
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#091629' };

const NAV: Record<string, [string, string][]> = {
  student: [['/painel', 'Painel'], ['/cursos', 'Cursos'], ['/notificacoes', 'Notificações'], ['/perfil', 'Perfil']],
  teacher: [['/professor', 'Turmas'], ['/notificacoes', 'Notificações'], ['/perfil', 'Perfil']],
  coordinator: [['/admin', 'Gestão'], ['/admin/conteudos', 'Conteúdos'], ['/professor', 'Turmas'], ['/perfil', 'Perfil']],
  admin: [['/admin', 'Gestão'], ['/admin/conteudos', 'Conteúdos'], ['/admin/pagamentos', 'Pagamentos'], ['/perfil', 'Perfil']],
  finance: [['/admin', 'Gestão'], ['/admin/pagamentos', 'Pagamentos'], ['/perfil', 'Perfil']],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user ? Number((await q1<{ n: string }>('SELECT count(*) n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [user.id]))?.n ?? 0) : 0;
  return (
    <html lang="pt-PT">
      <body>
        <a className="skip" href="#conteudo">Saltar para o conteúdo</a>
        <header className="topbar">
          <div className="in">
            <Link href={user ? '/painel' : '/'} aria-label="Fixe Learning — início">
              <img className="logo" src="/brand/logo-white.png" alt="Fixe Learning" width={65} height={34} />
            </Link>
            <nav aria-label="Navegação principal">
              {user ? (
                <>
                  {NAV[user.role].map(([href, label]) => (
                    <Link key={href} href={href}>
                      {label}
                      {href === '/notificacoes' && unread > 0 && <span className="badge" aria-label={`${unread} por ler`}>{unread}</span>}
                    </Link>
                  ))}
                  <form action={logoutAction}><button type="submit">Sair</button></form>
                </>
              ) : (
                <>
                  <Link href="/cursos">Cursos</Link>
                  <Link href="/entrar">Entrar</Link>
                  <Link href="/registar">Criar conta</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main id="conteudo" className="page">{children}</main>
        <footer className="footer">
          Fixe Learning · Aprender Inglês é Fixe! · <a href="https://www.fixelearning.com">www.fixelearning.com</a> · info@fixelearning.com
          <br />Versão de teste (MVP) — dados de demonstração fictícios.
        </footer>
      </body>
    </html>
  );
}
