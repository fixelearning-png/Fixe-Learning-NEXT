import Link from 'next/link';
import { requireUser } from '@/lib/authz';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser(['admin', 'coordinator', 'finance']);
  const links: [string, string, string[]][] = [
    ['/admin', 'Dashboard', ['admin', 'coordinator', 'finance']], ['/admin/conteudos', 'Conteúdos', ['admin', 'coordinator']], ['/admin/media', 'Media', ['admin', 'coordinator']],
    ['/admin/pagamentos', 'Pagamentos', ['admin', 'finance']], ['/admin/turmas', 'Turmas', ['admin', 'coordinator']], ['/admin/utilizadores', 'Utilizadores', ['admin', 'coordinator']],
    ['/admin/relatorios', 'Relatórios', ['admin', 'coordinator', 'finance']], ['/admin/modelos', 'Modelos e marca', ['admin']], ['/admin/auditoria', 'Auditoria', ['admin']],
  ];
  return (
    <div className="stack">
      <nav aria-label="Administração" className="row card" style={{ padding: 8 }}>
        {links.filter((l) => l[2].includes(u.role)).map(([h, t]) => <Link key={h} className="btn small ghost" href={h}>{t}</Link>)}
      </nav>
      {children}
    </div>
  );
}
