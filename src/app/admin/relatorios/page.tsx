import { requireUser } from '@/lib/authz';
import { REPORTS, runReport } from '@/lib/reports';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Relatórios' };
export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const u = await requireUser(['admin', 'coordinator', 'finance']);
  const allowed = Object.entries(REPORTS).filter(([, r]) => r.roles.includes(u.role));
  const sel = (await searchParams).r ?? allowed[0]?.[0];
  const data = sel ? await runReport(u, sel) : null;
  return (
    <div className="stack">
      <h1>Relatórios</h1>
      <div className="row">{allowed.map(([k, r]) => <a key={k} className={`btn small ${k === sel ? '' : 'ghost'}`} href={`?r=${k}`}>{r.title}</a>)}</div>
      {data && (
        <div className="card">
          <div className="spread"><h2>{data.title} <span className="small muted">({data.rows.length} linhas)</span></h2><a className="btn small orange" href={`/api/relatorios/${sel}`}>Exportar CSV (Excel)</a></div>
          <div className="tablewrap"><table className="data"><thead><tr>{Object.keys(data.rows[0] ?? {}).map((h) => <th key={h}>{h.replace(/_/g, ' ')}</th>)}</tr></thead>
            <tbody>{data.rows.slice(0, 200).map((r, i) => <tr key={i}>{Object.values(r).map((v: any, j) => <td key={j}>{v === null ? '—' : String(v)}</td>)}</tr>)}</tbody></table></div>
          <p className="small muted">PDF: use «Imprimir → Guardar como PDF» do navegador (estilos de impressão incluídos).</p>
        </div>
      )}
    </div>
  );
}
