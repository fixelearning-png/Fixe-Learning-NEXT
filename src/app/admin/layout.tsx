import Link from 'next/link';
import { requireUser } from '@/lib/authz';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser(['admin', 'coordinator', 'finance']);
  const links: [string, string, string[]][] = [
    ['/admin', 'Dashboard', ['admin', 'coordinator', 'finance']], ['/admin/conteudos', 'Content', ['admin', 'coordinator']], ['/admin/media', 'Media', ['admin', 'coordinator']],
    ['/admin/pagamentos', 'Payments', ['admin', 'finance']], ['/admin/turmas', 'Classes', ['admin', 'coordinator']], ['/admin/utilizadores', 'Users', ['admin', 'coordinator']],
    ['/admin/relatorios', 'Reports', ['admin', 'coordinator', 'finance']], ['/admin/modelos', 'Templates & brand', ['admin']], ['/admin/auditoria', 'Audit', ['admin']],
  ];
  return (
    <div className="stack">
      <nav aria-label="Management" className="row card" style={{ padding: 8 }}>
        {links.filter((l) => l[2].includes(u.role)).map(([h, t]) => <Link key={h} className="btn small ghost" href={h}>{t}</Link>)}
      </nav>
      {children}
    </div>
  );
}
