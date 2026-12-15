import 'server-only';
import { NextResponse } from 'next/server';

/** Protecção CSRF para APIs JSON: o pedido tem de vir da mesma origem. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // pedidos sem Origin (mesma origem em alguns navegadores) — cookies SameSite=Lax mantêm a protecção
  try { return new URL(origin).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host')); } catch { return false; }
}
export function jsonError(e: any) {
  const status = e?.status ?? 500;
  if (status === 500) console.error(e);
  return NextResponse.json({ error: status === 500 ? 'Erro inesperado. Tente de novo.' : e.message }, { status });
}
