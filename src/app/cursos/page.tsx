import Link from 'next/link';
import { q } from '@/lib/db';
export const metadata = { title: 'Cursos' };
export const dynamic = 'force-dynamic';
export default async function Page() {
  const rows = await q<any>(`SELECT c.*, p.title_pt AS programme FROM courses c JOIN programmes p ON p.id=c.programme_id WHERE c.status='published' ORDER BY p.position, c.position`);
  return (
    <div className="stack">
      <h1>Cursos</h1>
      <div className="grid two">
        {rows.map((c) => (
          <article className="card" key={c.id}>
            <span className="tag orange">{c.programme}</span>
            <h2 style={{ marginTop: 8 }}>{c.title} · {c.level}</h2>
            <p>{c.description}</p>
            <p className="small muted">Modalidade: {c.modality} · Duração: {c.duration} · Idioma: inglês britânico · Preço: {Number(c.price_kz).toLocaleString('pt-PT')} Kz</p>
            <Link className="btn" href={`/cursos/${c.slug}`}>Ver curso</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
