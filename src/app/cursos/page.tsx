import Link from 'next/link';
import { q } from '@/lib/db';
import { Tr } from '@/components/i18n';
export const metadata = { title: 'Courses' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const rows = await q<any>(`SELECT c.*, p.title_en AS programme FROM courses c JOIN programmes p ON p.id=c.programme_id WHERE c.status='published' ORDER BY p.position, c.position`);
  return (
    <div className="stack">
      <h1>Courses</h1>
      <div className="grid two">
        {rows.map((c) => (
          <article className="card" key={c.id}>
            <span className="tag orange">{c.programme}</span>
            <h2 style={{ marginTop: 8 }}>{c.title} · {c.level}</h2>
            <p><Tr en={c.description} block /></p>
            <p className="small muted">{c.modality} · {c.duration} · British English · {Number(c.price_kz).toLocaleString('en-GB')} Kz</p>
            <Link className="btn" href={`/cursos/${c.slug}`}>View course</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
