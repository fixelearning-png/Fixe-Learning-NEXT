import { chromium, devices } from 'playwright-core';
import pg from 'pg';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required','--mute-audio'] });
const p = await (await b.newContext(devices['Pixel 7'])).newPage();
await p.goto('http://localhost:3000/entrar'); await p.fill('#email','aluna.piloto@demo.fixelearning.test'); await p.fill('#password', process.env.DEMO_PASSWORD); await Promise.all([p.waitForURL(/painel/), p.click('main button[type=submit]')]);
const l = (await db.query("SELECT id FROM lessons WHERE code='L01'")).rows[0].id;
await p.goto(`http://localhost:3000/aula/${l}?a=porta-sala`); await p.locator('#stage-title').waitFor();
const stage = p.locator('section.stage');
while (await stage.locator('button:has-text("Mostrar fala seguinte"):not([disabled])').count()) await stage.locator('button:has-text("Mostrar fala seguinte")').click();
await stage.locator('[role=tab]:has-text("Role-play")').click();
for (const r of ['Mia','Alex']) {
  await stage.locator(`button:has-text("Sou ${r}")`).click();
  for (let guard = 0; guard < 60; guard++) {
    const d = await stage.locator(".alert.ok", { hasText: `Papel «${r}» concluído` }).count();
    const say = stage.locator('button:has-text("Já disse — ver modelo")');
    const n = await say.count();
    console.log(r, guard, 'done', d, 'say', n);
    if (d) break;
    if (n) { await say.click(); await stage.locator('button:has-text("Continuar")').click(); }
    else await p.waitForTimeout(300);
  }
}
await p.waitForTimeout(1500); console.log(await stage.locator("button:has-text(\"Concluir actividade\")").isEnabled(), await stage.locator(".small.muted").allInnerTexts());
await b.close(); await db.end();
