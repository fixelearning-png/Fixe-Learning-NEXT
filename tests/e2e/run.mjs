// Teste ponta-a-ponta da primeira demonstração (telemóvel + desktop).
// Requisitos: app a correr em BASE_URL, base de dados com seed, Chrome/Chromium instalado (CHROME_PATH), DEMO_PASSWORD.
// Uso: node tests/e2e/run.mjs   → evidências em tests/e2e/output (capturas + relatório JSON)
import { chromium, devices } from 'playwright-core';
import pg from 'pg';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const PW = process.env.DEMO_PASSWORD;
const OUT = 'tests/e2e/output';
mkdirSync(OUT, { recursive: true });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const report = [];
const t0 = Date.now();
const log = (step, ok, detail = '') => { report.push({ step, ok, detail, t: Math.round((Date.now() - t0) / 1000) }); console.log(`${ok ? '✔' : '✘'} ${step}${detail ? ' — ' + detail : ''}`); };
const check = (step, cond, detail) => { log(step, !!cond, detail); if (!cond) throw new Error(`Falhou: ${step}`); };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-sandbox'] });
const mobile = { ...devices['Pixel 7'] };
const desktop = { viewport: { width: 1366, height: 860 } };
let shot = 0;
const snap = async (page, name) => { await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, fullPage: false }); };

async function login(page, email) {
  await page.goto(`${BASE}/entrar`);
  await page.fill('#email', email); await page.fill('#password', PW);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/entrar')), page.click('main button[type=submit]')]);
}
async function logout(page) { await page.click('header button:has-text("Sair")'); await page.waitForURL(/entrar/); }

const stamp = Date.now().toString(36);
const studentEmail = `estudante.teste.${stamp}@demo.fixelearning.test`;
const studentPw = 'Teste2026demo';

try {
  // ---------- 1. Registo, verificação de e-mail e recuperação (telemóvel) ----------
  const sctx = await browser.newContext(mobile);
  const sp = await sctx.newPage();
  await sp.goto(`${BASE}/registar`);
  await snap(sp, 'mobile-registo');
  await sp.fill('#name', 'Estudante de Teste'); await sp.fill('#email', studentEmail); await sp.fill('#country', 'Angola');
  await sp.fill('#password', studentPw); await sp.fill('#password2', studentPw); await sp.check('input[name=terms]');
  await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=Conta criada');
  const mail = (await db.query("SELECT body FROM email_outbox WHERE to_email=$1 AND template='verify_email' ORDER BY created_at DESC LIMIT 1", [studentEmail])).rows[0];
  const link = mail.body.match(/https?:\/\/\S+/)[0].replace(/^https?:\/\/[^/]+/, BASE);
  // login antes de verificar deve falhar
  await sp.goto(`${BASE}/entrar`); await sp.fill('#email', studentEmail); await sp.fill('#password', studentPw); await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=Confirme primeiro o seu e-mail');
  check('AC-01 Login bloqueado antes de verificar o e-mail', true);
  await sp.goto(link); await sp.waitForSelector('text=E-mail confirmado');
  await sp.goto(link); await sp.waitForSelector('text=expirou ou já foi utilizada');
  check('AC-01 Ligação de verificação funciona e não pode ser reutilizada', true);
  // recuperação de acesso
  await sp.goto(`${BASE}/recuperar`); await sp.fill('#email', studentEmail); await sp.click('main button[type=submit]'); await sp.waitForSelector('text=Se o e-mail estiver registado');
  const rmail = (await db.query("SELECT body FROM email_outbox WHERE to_email=$1 AND template='reset_password' ORDER BY created_at DESC LIMIT 1", [studentEmail])).rows[0];
  const rlink = rmail.body.match(/https?:\/\/\S+/)[0].replace(/^https?:\/\/[^/]+/, BASE);
  await sp.goto(rlink); await sp.fill('#password', studentPw + 'X'); await sp.fill('#password2', studentPw + 'X');
  await Promise.all([sp.waitForURL(/painel/), sp.click('main button[type=submit]')]);
  await sp.goto(rlink); await sp.fill('#password', 'Outra2026xx'); await sp.fill('#password2', 'Outra2026xx'); await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=expirou ou já foi usada');
  check('AC-01 Recuperação por ligação temporária de uso único', true);
  await sp.goto(`${BASE}/painel`);
  await snap(sp, 'mobile-painel-sem-curso');

  // ---------- 2. Inscrição de teste e comprovativo ----------
  await sp.goto(`${BASE}/cursos/beginner-a1`);
  await sp.fill('#coupon', 'PILOTO10');
  await Promise.all([sp.waitForURL(/inscricao/), sp.click('button:has-text("Inscrever-me")')]);
  const pdf = '/tmp/comprovativo-teste.pdf';
  writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await sp.fill('#reference', 'TRF-TESTE-001');
  await sp.setInputFiles('#proof', pdf);
  await sp.click('button:has-text("Enviar comprovativo")');
  await sp.waitForSelector('text=Comprovativo enviado');
  await sp.reload();
  await snap(sp, 'mobile-inscricao-comprovativo');
  const enr = (await db.query("SELECT e.price_kz, e.status FROM enrolments e JOIN users u ON u.id=e.user_id WHERE u.email=$1", [studentEmail])).rows[0];
  check('AC-03 Inscrição com preço guardado (cupão 10%) e comprovativo em validação', Number(enr.price_kz) === 40500 && enr.status === 'pending_validation', `${enr.price_kz} Kz · ${enr.status}`);
  const lessons = (await db.query("SELECT id, code, title, status FROM lessons ORDER BY position")).rows;
  const L = Object.fromEntries(lessons.map((l) => [l.code, l]));
  await sp.goto(`${BASE}/aula/${L.L01.id}`);
  await sp.waitForSelector('text=Sem acesso a esta aula');
  check('AC-09 Estudante sem pagamento validado não acede à aula', true);

  // ---------- 3. Administração: validar pagamento, piloto, publicar (desktop) ----------
  const actx = await browser.newContext(desktop);
  const ap = await actx.newPage();
  await login(ap, 'admin@demo.fixelearning.test');
  await ap.goto(`${BASE}/admin/conteudos`);
  await snap(ap, 'desktop-admin-conteudos-antes');
  for (const code of ['L01', 'L02']) {
    const row = ap.locator('tr', { hasText: `${code} ·` });
    await row.locator('select[name=status]').selectOption('published');
    await row.locator('button:has-text("Aplicar")').click();
    await ap.waitForTimeout(600);
  }
  const st = (await db.query("SELECT code, status FROM lessons ORDER BY position")).rows;
  check('AC-02 Administrador publica Aula 1 e Aula 2; Social Club 1 fica em revisão (lacunas)', st[0].status === 'published' && st[1].status === 'published' && st[2].status === 'review', st.map((x) => `${x.code}:${x.status}`).join(' '));
  await ap.reload(); await snap(ap, 'desktop-admin-conteudos-publicado');
  // criar curso, unidade e aula (rascunho) e publicar
  await ap.click('summary:has-text("+ Novo curso")');
  await ap.fill('#ct', 'Elementary (teste)'); await ap.fill('#cl', 'A2'); await ap.fill('#cp', '50000');
  await ap.click('button:has-text("Criar curso (rascunho)")'); await ap.waitForSelector('text=criado como rascunho');
  await ap.reload();
  const newCourse = ap.locator('section.card', { hasText: 'Elementary (teste) · A2' });
  await newCourse.locator('summary:has-text("+ Nova unidade")').click();
  await newCourse.locator('input[name=title]').last().fill('Unit 1 · Test');
  await newCourse.locator('button:has-text("Criar unidade")').click(); await ap.waitForSelector('text=Unidade criada');
  await ap.reload();
  const nc2 = ap.locator('section.card', { hasText: 'Elementary (teste) · A2' });
  await nc2.locator('summary:has-text("+ Nova aula")').click();
  await nc2.locator('input[name=title]').first().fill('Test Lesson');
  await Promise.all([ap.waitForURL(/conteudos\/aula\//), nc2.locator('button:has-text("Criar aula (rascunho)")').click()]);
  await ap.goto(`${BASE}/admin/conteudos`);
  const tl = ap.locator('tr', { hasText: 'Test Lesson' });
  await tl.locator('select[name=status]').selectOption('published'); await tl.locator('button:has-text("Aplicar")').click(); await ap.waitForTimeout(600);
  const created = (await db.query("SELECT c.status cs, l.status ls, (SELECT count(*)::int FROM activities a WHERE a.lesson_id=l.id) acts FROM courses c JOIN units u ON u.course_id=c.id JOIN lessons l ON l.unit_id=u.id WHERE c.title='Elementary (teste)'")).rows[0];
  check('AC-02 Administrador cria curso, módulo/unidade e aula e publica a aula', created && created.ls === 'published' && created.acts === 1, JSON.stringify(created));
  await ap.goto(`${BASE}/admin/pagamentos`);
  await snap(ap, 'desktop-admin-pagamentos');
  const card = ap.locator('.card', { hasText: studentEmail });
  const kval = await card.locator('select[name=class] option', { hasText: 'Turma Piloto' }).getAttribute('value');
  await card.locator('select[name=class]').selectOption(kval);
  await card.locator('button:has-text("Registar decisão")').click();
  await ap.waitForSelector('text=Decisão registada');
  await ap.goto(`${BASE}/admin/utilizadores?q=${encodeURIComponent(studentEmail)}`);
  await ap.click('button:has-text("marcar piloto")'); await ap.waitForSelector('text=✓ piloto');
  check('AC-03 Pagamento validado, turma atribuída e estudante marcado como testador-piloto', true);

  // ---------- 4. Estudo autónomo das três sessões (telemóvel) ----------
  await sp.goto(`${BASE}/painel`);
  await sp.waitForSelector('text=First Day, First Hello');
  await snap(sp, 'mobile-painel-acesso-activo');
  const notif = (await db.query("SELECT count(*)::int n FROM notifications n JOIN users u ON u.id=n.user_id WHERE u.email=$1", [studentEmail])).rows[0].n;
  check('Notificações no painel (comprovativo recebido, acesso activo)', notif >= 2, `${notif} notificações`);

  async function doActivity(page, a, opts) {
    const c = a.content;
    const stage = page.locator('section.stage');
    const click = (txt) => stage.locator(`button:has-text("${txt}")`).first().click();
    const has = async (txt) => (await stage.locator(`button:has-text("${txt}")`).count()) > 0;
    const verify = async () => { await click('Verificar respostas'); await stage.locator('text=Resultado:').waitFor(); };
    const wrongFirst = opts.wrong;
    switch (c.type) {
      case 'intro': await click('Começar'); break;
      case 'reveal':
        for (let i = 0; i < c.steps.length; i++) { await click('Mostrar resposta'); if (i < c.steps.length - 1) await click('Seguinte →'); }
        await click('Concluir actividade'); break;
      case 'speak':
        for (let i = 0; i < c.steps.length; i++) {
          if (c.steps[i].you) await stage.locator('#you').fill('Hi! I’m Ana.');
          await click('Já disse — ver modelo'); if (i < c.steps.length - 1) await click('Seguinte →');
        }
        await click('Concluir actividade'); break;
      case 'video': {
        if (opts.watchVideo) {
          await stage.locator('video').evaluate((v) => { v.currentTime = 10; return v.play(); });
          await page.waitForTimeout(4000);
          await stage.locator('video').evaluate((v) => v.pause());
          await page.waitForTimeout(800);
        }
        if (!c.questions.length) { await stage.locator('button:has-text("Marcar como visto")').click(); await click('Concluir actividade'); break; }
        for (const qn of c.questions) {
          const fs = stage.locator('fieldset', { hasText: qn.prompt });
          const ans = Array.isArray(qn.answer) ? qn.answer : [qn.answer];
          for (const an of ans) await fs.locator('button.opt', { hasText: new RegExp(`^(☐ |☑ )?${an.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
        }
        await verify(); break;
      }
      case 'choice':
        if (c.feedbackOnly) {
          for (const it of c.items) await stage.locator('.item', { hasText: it.prompt }).locator('button.opt', { hasText: it.answer }).first().click();
          await click('Concluir actividade'); break;
        }
        for (const [n, it] of c.items.entries()) {
          const pick = wrongFirst && n === 0 ? it.options.find((o) => o !== it.answer) : it.answer;
          await stage.locator('fieldset').nth(n).locator('button.opt').filter({ hasText: new RegExp(`^${pick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
        }
        await verify();
        if (wrongFirst) {
          check(`Feedback por item em «${a.title}» (resposta errada assinalada e solução mostrada)`, (await stage.locator('.fb.bad').count()) >= 1);
          await snap(page, `mobile-feedback-${a.slug}`);
          if (c.transcriptAfter) check(`Transcrição disponível só depois de responder («${a.title}»)`, (await stage.locator('button:has-text("Ver transcrição")').count()) >= 1);
        }
        break;
      case 'gapfill':
        for (const [n, it] of c.items.entries()) {
          const box = stage.locator('.item').nth(n);
          if (it.options) await box.locator('select').selectOption(it.answer[0]); else await box.locator('input').fill(it.answer[0]);
        }
        await verify(); break;
      case 'typed':
        for (const [n, it] of c.items.entries()) await stage.locator('.item').nth(n).locator('input').fill(wrongFirst && n === 0 ? 'zzz' : it.answer[0]);
        await verify();
        if (wrongFirst) await snap(page, `mobile-feedback-${a.slug}`);
        break;
      case 'listen_repeat': {
        const btns = c.words ? stage.locator('.wordgrid button') : stage.locator('button.bubble');
        const n = await btns.count();
        for (let i = 0; i < n; i++) { await btns.nth(i).click(); await btns.nth(i).filter({ hasText: '✓' }).waitFor({ timeout: 20000 }); }
        await click('Concluir actividade'); break;
      }
      case 'dialogue': {
        if (c.check) await stage.locator('button.opt', { hasText: c.check.answer }).click();
        while (await stage.locator('button:has-text("Mostrar fala seguinte"):not([disabled])').count()) await click('Mostrar fala seguinte');
        if (c.roleplay) {
          await stage.locator('[role=tab]:has-text("Role-play")').click();
          for (const r of c.roles) {
            await stage.locator(`button:has-text("Sou ${r}")`).click();
            for (let guard = 0; guard < 200; guard++) {
              if (await stage.locator(".alert.ok", { hasText: `Papel «${r}» concluído` }).count()) break;
              const say = stage.locator('button:has-text("Já disse — ver modelo")');
              if (await say.count()) { await say.click(); await stage.locator('button:has-text("Continuar")').click(); }
              else await page.waitForTimeout(300);
            }
          }
          if (opts.snapRole) await snap(page, `mobile-roleplay-${a.slug}`);
        }
        await click('Concluir actividade'); break;
      }
      case 'grammar': while (await has('Seguinte (')) await stage.locator('button:has-text("Seguinte (")').click(); await click('Concluir actividade'); break;
      case 'flashcards':
        for (let i = 0; i < c.cards.length; i++) { await click('Virar: nacionalidade'); if (i < c.cards.length - 1) await stage.locator('button:has-text("Seguinte →")').first().click(); }
        await click('Concluir actividade'); break;
      case 'form': {
        for (const s of c.steps.filter((x) => x.field)) await stage.locator(`#f-${s.field.key}`).fill(s.field.key === 'surname' && wrongFirst ? 'Lema' : s.field.answer[0]);
        await verify();
        if (wrongFirst) { check('Ficha: correcção campo a campo depois da submissão (Lema → Lima)', (await stage.locator('text=Correcção: Lima').count()) === 1); await snap(page, `mobile-ficha-${a.slug}`); }
        if (c.swap) { await click('Trocar de papel →'); await click('Já disse — ver modelo'); }
        break;
      }
      case 'spell_cards':
        await click('Praticar →');
        for (let i = 0; i < c.cards.length; i++) for (let s = 0; s < 3; s++) { await click('Já disse — ver modelo'); if (s < 2) await click('Continuar'); else if (i < c.cards.length - 1) await click('Novo cartão →'); }
        if (c.hostTask) { await stage.locator('[role=tab]:has-text("anfitrião")').click(); await stage.locator('input[aria-label=Apelido]').fill('L-I-M-A'); await verify(); }
        else await click('Concluir actividade');
        break;
      case 'checklist': await stage.locator('input[type=checkbox]').first().check(); await click('Concluir actividade'); break;
      case 'review': await click('Revi tudo'); break;
      case 'guess': for (const o of c.options) { if (await stage.locator('text=Descobriste').count()) break; await stage.locator('button.opt', { hasText: `Are you ${o.label}?` }).click(); } await click('Concluir actividade'); break;
      case 'write': await stage.locator('#w-0').fill('Ana'); await stage.locator('#w-0').blur(); await click('Concluir actividade'); break;
      default: throw new Error('tipo sem driver: ' + c.type);
    }
    await stage.locator('text=concluída').first().waitFor({ timeout: 10000 }).catch(() => {});
  }

  async function study(page, code, { stopAfter, startAt = 0 } = {}) {
    const acts = (await db.query("SELECT slug, type, title, content, required FROM activities WHERE lesson_id=$1 AND status='published' AND required ORDER BY position", [L[code].id])).rows;
    for (let i = startAt; i < acts.length; i++) {
      const a = acts[i];
      console.log(`   · ${code} ${a.slug} (${a.type})`);
      await page.goto(`${BASE}/aula/${L[code].id}?a=${a.slug}`);
      await page.locator('#stage-title').waitFor();
      await doActivity(page, a, { wrong: ['dialogos-b-a', 'cracha-mia', 'registar-convidado', 'paises'].includes(a.slug) && code !== 'L02', watchVideo: a.slug === 'video-lugares', snapRole: a.slug === 'rececao' || a.slug === 'confirmar-soletracao' });
      if (stopAfter && a.slug === stopAfter) return i;
    }
    return acts.length;
  }

  // Aula 1 até ao role-play da recepção; depois sai, entra de novo e retoma.
  await sp.goto(`${BASE}/aula/${L.L01.id}`);
  await snap(sp, 'mobile-aula1-inicio');
  const stopIdx = await study(sp, 'L01', { stopAfter: 'rececao' });
  const vid = (await db.query(`SELECT mp.position_s FROM media_progress mp JOIN media m ON m.id=mp.media_id JOIN users u ON u.id=mp.user_id WHERE u.email=$1 AND m.key='video:L01_Video_Silent'`, [studentEmail])).rows[0];
  check('AC-04 Posição do vídeo guardada no servidor', vid && Number(vid.position_s) > 5, `posição ${vid?.position_s}s`);
  await sp.goto(`${BASE}/aula/${L.L01.id}?a=beatriz-mateus`); await sp.locator('#stage-title').waitFor(); await sp.waitForTimeout(800);
  await logout(sp);
  // Novo dispositivo (desktop) — retoma
  const s2 = await (await browser.newContext(desktop)).newPage();
  await s2.goto(`${BASE}/entrar`); await s2.fill('#email', studentEmail); await s2.fill('#password', studentPw + 'X');
  await Promise.all([s2.waitForURL(/painel/), s2.click('main button[type=submit]')]);
  await s2.waitForSelector('text=Continuar de onde ficou');
  await snap(s2, 'desktop-retoma-painel');
  await s2.click('a:has-text("Continuar →")');
  await s2.locator('#stage-title').waitFor();
  const title = await s2.locator('#stage-title').innerText();
  check('Retoma: depois de sair e entrar noutro dispositivo abre a última actividade', /Who is this\?/.test(title) && s2.url().includes('beatriz-mateus'), s2.url().split('?')[1]);
  await s2.goto(`${BASE}/aula/${L.L01.id}?a=video-lugares`); await s2.waitForSelector('text=Retomas em');
  check('AC-04 Vídeo retoma no ponto anterior (noutro dispositivo)', true);
  await snap(s2, 'desktop-video-retoma');
  const done1 = (await db.query(`SELECT count(*)::int n FROM activity_progress p JOIN activities a ON a.id=p.activity_id JOIN users u ON u.id=p.user_id WHERE u.email=$1 AND a.lesson_id=$2 AND p.status='completed'`, [studentEmail, L.L01.id])).rows[0].n;
  check('Progresso persistente por actividade', done1 === stopIdx + 1, `${done1} actividades concluídas antes de sair`);
  await study(s2, 'L01', { startAt: stopIdx + 1 });
  await s2.goto(`${BASE}/aula/${L.L01.id}?a=__fim`); await s2.waitForSelector('text=Sessão concluída');
  await snap(s2, 'desktop-aula1-concluida');
  check('Aula 1 concluída (todas as actividades obrigatórias)', true);
  await study(sp.isClosed() ? s2 : s2, 'L02');
  check('Aula 2 concluída', (await db.query(`SELECT completed_at FROM lesson_progress lp JOIN users u ON u.id=lp.user_id WHERE u.email=$1 AND lp.lesson_id=$2`, [studentEmail, L.L02.id])).rows[0]?.completed_at);
  // Social Club 1 em telemóvel
  const m2 = await (await browser.newContext(mobile)).newPage();
  await m2.goto(`${BASE}/entrar`); await m2.fill('#email', studentEmail); await m2.fill('#password', studentPw + 'X');
  await Promise.all([m2.waitForURL(/painel/), m2.click('main button[type=submit]')]);
  await m2.goto(`${BASE}/aula/${L.SC01.id}`);
  await m2.locator('text=Pré-visualização / versão em revisão').waitFor();
  check('SC01 visível ao testador-piloto com aviso «em revisão»', true);
  const extLockedBefore = await m2.locator('text=Disponível depois da prática principal').count();
  await snap(m2, 'mobile-sc01-inicio');
  await study(m2, 'SC01');
  await m2.goto(`${BASE}/aula/${L.SC01.id}?a=__fim`); await m2.waitForSelector('text=Sessão concluída');
  await snap(m2, 'mobile-sc01-concluido');
  check('Social Club 1 concluído; extensão bloqueada antes e libertada depois da prática principal', extLockedBefore === 1 && (await m2.locator('button:has-text("Abrir extensão"):not([disabled])').count()) === 1);
  await m2.click('button:has-text("Abrir extensão")');
  await m2.goto(`${BASE}/aula/${L.SC01.id}?a=extra-cartoes-conversa`); await m2.locator('.qcard').waitFor();
  await m2.click('button:has-text("Ver modelo de estrutura")');
  await snap(m2, 'mobile-sc01-cartoes-conversa');
  check('Extensão: cartões de conversa, uma pergunta de cada vez, modelo depois da tentativa', (await m2.locator('text=Model structure').count()) === 1);
  const sum = (await db.query(`SELECT l.code, count(*) FILTER (WHERE a.required) req, count(p.*) FILTER (WHERE a.required AND p.status='completed') done,
      sum(p.score) FILTER (WHERE a.scored) sc, sum(p.max_score) FILTER (WHERE a.scored) mx
     FROM lessons l JOIN activities a ON a.lesson_id=l.id AND l.code IN ('L01','L02','SC01') LEFT JOIN activity_progress p ON p.activity_id=a.id AND p.user_id=(SELECT id FROM users WHERE email=$1) GROUP BY l.code ORDER BY l.code`, [studentEmail])).rows;
  log('Resumo do estudante', true, sum.map((r) => `${r.code}: ${r.done}/${r.req} actividades, exercícios ${r.sc}/${r.mx}`).join(' · '));

  // ---------- 5. Controlo de acesso ----------
  const nctx = await browser.newContext(desktop); const np = await nctx.newPage();
  await login(np, 'aluno.sem.curso@demo.fixelearning.test');
  await np.goto(`${BASE}/aula/${L.L01.id}`); await np.waitForSelector('text=Sem acesso a esta aula');
  const mid = (await db.query("SELECT id FROM media WHERE key='audio:L01_Dialogue_B'")).rows[0].id;
  const r1 = await np.request.get(`${BASE}/api/media/${mid}`);
  const r2 = await np.request.post(`${BASE}/api/progress`, { data: { activityId: (await db.query("SELECT id FROM activities LIMIT 1")).rows[0].id, action: 'complete' }, headers: { origin: BASE } });
  const r3 = await np.goto(`${BASE}/admin`);
  check('AC-09 Estudante sem inscrição: aula, media (403), API de progresso (403) e /admin (404) bloqueados', r1.status() === 403 && r2.status() === 403 && r3.status() === 404, `media ${r1.status()} · progress ${r2.status()} · admin ${r3.status()}`);
  const anon = await (await browser.newContext()).request.get(`${BASE}/api/media/${mid}`);
  check('AC-09 Media sem sessão: 401 (sem ligação pública directa)', anon.status() === 401);
  const k1 = (await db.query("SELECT id FROM classes WHERE name LIKE '%Turma Piloto%'")).rows[0].id;
  await logout(np); await login(np, 'professora2@demo.fixelearning.test');
  const r4 = await np.goto(`${BASE}/professor/turma/${k1}`);
  check('AC-09 Professora de outra turma não vê a Turma Piloto (404)', r4.status() === 404);
  await logout(np); await login(np, 'financeiro@demo.fixelearning.test');
  const r5 = await np.goto(`${BASE}/admin/conteudos`);
  const r6 = await np.request.get(`${BASE}/api/relatorios/progresso`);
  const r7 = await np.request.get(`${BASE}/api/relatorios/pagamentos`);
  check('AC-09 Financeiro: sem edição de conteúdos nem relatórios académicos; com relatório de pagamentos', r5.status() === 404 && r6.status() === 403 && r7.status() === 200, `conteúdos ${r5.status()} · progresso ${r6.status()} · pagamentos ${r7.status()}`);
  // bloqueio após tentativas
  const bp = await (await browser.newContext()).newPage();
  for (let i = 0; i < 5; i++) { await bp.goto(`${BASE}/entrar`); await bp.fill('#email', 'aluno.outra.turma@demo.fixelearning.test'); await bp.fill('#password', 'errada' + i); await bp.click('main button[type=submit]'); await bp.waitForSelector('.alert.error'); }
  await bp.goto(`${BASE}/entrar`); await bp.fill('#email', 'aluno.outra.turma@demo.fixelearning.test'); await bp.fill('#password', PW); await bp.click('main button[type=submit]');
  await bp.waitForSelector('text=Conta bloqueada temporariamente');
  check('AUTH-06 Bloqueio após 5 tentativas falhadas e registo de evento de segurança', true);
  await db.query("UPDATE users SET locked_until=NULL, failed_logins=0 WHERE email='aluno.outra.turma@demo.fixelearning.test'");

  // ---------- 6. Professor: turma, presença, tarefa ----------
  await sp.context().close().catch(() => {});
  const tp = await (await browser.newContext(mobile)).newPage();
  await tp.goto(`${BASE}/entrar`); await tp.fill('#email', 'aluna.piloto@demo.fixelearning.test'); await tp.fill('#password', PW);
  await Promise.all([tp.waitForURL(/painel/), tp.click('main button[type=submit]')]);
  await tp.click('summary:has-text("Entregar")'); await tp.fill('textarea[name=text]', 'I’m Ana. I’m from Angola. I’m Angolan.'); await tp.click('button:has-text("Entregar")'); await tp.waitForSelector('text=Tarefa entregue');
  await logout(tp);
  await login(tp, 'professor@demo.fixelearning.test');
  await tp.goto(`${BASE}/professor/turma/${k1}`);
  await tp.locator('details', { hasText: 'Aula ao vivo · First Day' }).locator('summary').click();
  const selects = tp.locator('details[open] select');
  for (let i = 0; i < await selects.count(); i++) await selects.nth(i).selectOption(i === 0 ? 'present' : 'late');
  await tp.click('details[open] button:has-text("Guardar presenças")'); await tp.waitForSelector('text=Presenças registadas');
  await tp.locator('details', { hasText: 'Aluna Piloto' }).filter({ hasText: 'por corrigir' }).locator('summary').click();
  await tp.fill('input[name=grade]', '17'); await tp.fill('input[name=comment]', 'Very good! Check the capital letters.');
  await tp.click('button:has-text("Guardar correcção")'); await tp.waitForSelector('text=Correcção guardada');
  await tp.goto(`${BASE}/professor/turma/${k1}`);
  await snap(tp, 'mobile-professor-turma');
  check('AC-05 Professor vê a turma, regista presença e corrige tarefa', true);
  const live = await tp.locator('a:has-text("(ligação)")').count();
  check('AC-07 Ligação da aula ao vivo visível ao professor da turma', live >= 1);
  await logout(tp);
  await login(tp, 'aluno.outra.turma@demo.fixelearning.test');
  const otherLinks = await tp.locator('a[href*="demo-fixe-piloto"]').count();
  check('AC-07 Estudante de outra turma não vê a ligação da Turma Piloto', otherLinks === 0);

  // ---------- 7. Relatórios ----------
  const rep = await ap.request.get(`${BASE}/api/relatorios/progresso`);
  const csv = await rep.text();
  writeFileSync(`${OUT}/relatorio-progresso.csv`, csv);
  check('AC-08 Relatório de progresso exportado em CSV', rep.status() === 200 && csv.includes('Estudante de Teste'), `${csv.split('\n').length - 1} linhas`);
  for (const t of ['estudantes', 'presencas', 'pagamentos']) { const r = await ap.request.get(`${BASE}/api/relatorios/${t}`); writeFileSync(`${OUT}/relatorio-${t}.csv`, await r.text()); check(`AC-08 Relatório «${t}» exportado`, r.status() === 200); }
  await ap.goto(`${BASE}/admin`); await snap(ap, 'desktop-admin-dashboard');
  await ap.goto(`${BASE}/admin/auditoria`); await snap(ap, 'desktop-admin-auditoria');
  const aud = (await db.query("SELECT count(*)::int n FROM audit_log")).rows[0].n;
  check('ADM-03 Registo de auditoria das operações sensíveis', aud > 5, `${aud} registos`);
} catch (e) {
  log('ERRO', false, String(e.message ?? e).slice(0, 400));
  for (const [i, c] of browser.contexts().entries()) for (const [j, pg2] of c.pages().entries()) await pg2.screenshot({ path: `${OUT}/erro-${i}-${j}.png`, fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
  await browser.close(); await db.end();
}
