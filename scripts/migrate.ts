// Executor de migrações versionadas (up/down/reset) — sem dependências externas.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

const dir = join(process.cwd(), 'db', 'migrations');
const cmd = process.argv[2] ?? 'up';

async function main() {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const applied = new Set((await c.query('SELECT version FROM schema_migrations')).rows.map((r) => r.version));
  const versions = readdirSync(dir).filter((f) => f.endsWith('.up.sql')).map((f) => f.replace('.up.sql', '')).sort();
  const run = async (v: string, dirn: 'up' | 'down') => {
    const sql = readFileSync(join(dir, `${v}.${dirn}.sql`), 'utf8');
    await c.query('BEGIN');
    try {
      await c.query(sql);
      if (dirn === 'up') await c.query('INSERT INTO schema_migrations(version) VALUES ($1)', [v]);
      else await c.query('DELETE FROM schema_migrations WHERE version=$1', [v]);
      await c.query('COMMIT');
      console.log(`${dirn === 'up' ? '↑' : '↓'} ${v}`);
    } catch (e) { await c.query('ROLLBACK'); throw e; }
  };
  if (cmd === 'up') { for (const v of versions) if (!applied.has(v)) await run(v, 'up'); }
  else if (cmd === 'down') { const last = [...applied].sort().pop(); if (last) await run(last, 'down'); }
  else if (cmd === 'reset') {
    for (const v of [...applied].sort().reverse()) await run(v, 'down');
    for (const v of versions) await run(v, 'up');
  }
  console.log('migrações: ok');
  await c.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
