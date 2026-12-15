import './globals.css';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/lib/auth';
import { q1 } from '@/lib/db';
import { supportLangOf } from '@/lib/i18n';
import { LangProvider, TranslateToggle, Tr } from '@/components/i18n';
import { logoutAction } from './actions/auth';

export const metadata: Metadata = {
  title: { default: 'Fixe Learning NEXT', template: '%s · Fixe Learning' },
  description: 'Learning English is Fixe! The Fixe Learning platform.',
  icons: { icon: '/favicon.png', apple: '/brand/icon-192.png' },
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#091629' };

const NAV: Record<string, [string, string][]> = {
  student: [['/painel', 'Dashboard'], ['/cursos', 'Courses'], ['/notificacoes', 'Notifications'], ['/perfil', 'Profile']],
  teacher: [['/professor', 'Classes'], ['/notificacoes', 'Notifications'], ['/perfil', 'Profile']],
  coordinator: [['/admin', 'Management'], ['/admin/conteudos', 'Content'], ['/professor', 'Classes'], ['/perfil', 'Profile']],
  admin: [['/admin', 'Management'], ['/admin/conteudos', 'Content'], ['/admin/pagamentos', 'Payments'], ['/perfil', 'Profile']],
  finance: [['/admin', 'Management'], ['/admin/pagamentos', 'Payments'], ['/perfil', 'Profile']],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user ? Number((await q1<{ n: string }>('SELECT count(*) n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [user.id]))?.n ?? 0) : 0;
  const jar = await cookies();
  const support = user ? supportLangOf(user.prefs) : 'pt';
  const trOn = jar.get('fl_tr')?.value === '1';
  return (
    <html lang="en-GB">
      <body>
        <LangProvider support={support} initialOn={trOn}>
          <a className="skip" href="#conteudo">Skip to content</a>
          <header className="topbar">
            <div className="in">
              <Link href={user ? '/painel' : '/'} aria-label="Fixe Learning — home">
                <img className="logo" src="/brand/logo-white.png" alt="Fixe Learning" width={65} height={34} />
              </Link>
              <nav aria-label="Main navigation">
                {user ? (
                  <>
                    {NAV[user.role].map(([href, label]) => (
                      <Link key={href} href={href}>
                        {label}
                        {href === '/notificacoes' && unread > 0 && <span className="badge" aria-label={`${unread} unread`}>{unread}</span>}
                      </Link>
                    ))}
                    <form action={logoutAction}><button type="submit">Sign out</button></form>
                  </>
                ) : (
                  <>
                    <Link href="/cursos">Courses</Link>
                    <Link href="/entrar">Sign in</Link>
                    <Link href="/registar">Create account</Link>
                  </>
                )}
              </nav>
              <TranslateToggle />
            </div>
          </header>
          <main id="conteudo" className="page">{children}</main>
          <footer className="footer">
            Fixe Learning · Learning English is Fixe! · <a href="https://www.fixelearning.com">www.fixelearning.com</a> · info@fixelearning.com
            <br /><Tr en="Test version (MVP) — fictitious demo data." />
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
