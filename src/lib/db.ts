import { Pool, type PoolClient, type QueryResultRow } from 'pg';

declare global { var __fixePool: Pool | undefined; }

export const pool = global.__fixePool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== 'production') global.__fixePool = pool;

export async function q<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query<T>(sql, params as any[]);
  return r.rows;
}
export async function q1<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(sql, params);
  return r[0] ?? null;
}
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const out = await fn(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
