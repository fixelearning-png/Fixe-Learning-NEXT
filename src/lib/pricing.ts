import 'server-only';
import { q1 } from './db';

/** Calcula o preço final (cupões configuráveis) — guardado na matrícula, não recalculado depois. */
export async function priceFor(base: number, coupon?: string) {
  const list = ((await q1<{ value: any }>("SELECT value FROM settings WHERE key='coupons'"))?.value ?? []) as { code: string; percent: number }[];
  const c = coupon ? list.find((x) => x.code.toUpperCase() === coupon.trim().toUpperCase()) : undefined;
  const discount = c ? Math.round((base * c.percent) / 100) : 0;
  return { coupon: c?.code ?? null, discount, final: base - discount, invalidCoupon: !!coupon?.trim() && !c };
}

