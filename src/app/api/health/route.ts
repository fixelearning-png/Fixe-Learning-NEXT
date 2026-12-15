import { q1 } from '@/lib/db';
// Verificação de saúde para monitorização (uptime / alertas): base de dados e versão.
export const dynamic = 'force-dynamic';
export async function GET() {
  const t = Date.now();
  try {
    await q1('SELECT 1');
    return Response.json({ status: 'ok', db: 'ok', latency_ms: Date.now() - t, version: process.env.npm_package_version ?? '0.1.0' });
  } catch {
    return Response.json({ status: 'error', db: 'unavailable' }, { status: 503 });
  }
}
