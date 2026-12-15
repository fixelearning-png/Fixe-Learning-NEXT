import { getCurrentUser } from '@/lib/auth';
import { runReport, toCsv } from '@/lib/reports';
import { audit } from '@/lib/audit';

// Exportação CSV (abre no Excel; separador «;» e BOM UTF-8) conforme o perfil.
export async function GET(req: Request, ctx: { params: Promise<{ tipo: string }> }) {
  const u = await getCurrentUser();
  if (!u) return new Response('Sessão necessária', { status: 401 });
  const { tipo } = await ctx.params;
  const r = await runReport(u, tipo);
  if (!r) return new Response('Sem permissão', { status: 403 });
  await audit(u.id, 'report.export', 'report', tipo, { rows: r.rows.length });
  const fmt = new URL(req.url).searchParams.get('formato');
  if (fmt === 'json') return Response.json(r.rows);
  return new Response(toCsv(r.rows), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="fixe-${tipo}-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
}
