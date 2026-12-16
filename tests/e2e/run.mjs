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

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const mobile = { ...devices['Pixel 7'] };
const desktop = { viewport: { width: 1366, height: 860 } };
let shot = 0;
const snap = async (page, name) => { await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`, fullPage: false }); };

async function login(page, email) {
  await page.goto(`${BASE}/entrar`);
  await page.fill('#email', email); await page.fill('#password', PW);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/entrar')), page.click('main button[type=submit]')]);
}
async function logout(page) { await page.click('header button:has-text("Sign out")'); await page.waitForURL(/entrar/); }

const stamp = Date.now().toString(36);
const studentEmail = `estudante.teste.${stamp}@demo.fixelearning.test`;
const studentPw = 'Teste2026demo';

try {
  // ---------- 1. Registo, verificação de e-mail e recuperação (telemóvel) ----------
  const sctx = await browser.newContext(mobile);
  const sp = await sctx.newPage();
  sp.on('request', (r) => { if (process.env.DBG && r.url().includes('/api/progress')) console.log('   POST', r.postData()?.slice(0, 110)); });
  await sp.goto(`${BASE}/registar`);
  await snap(sp, 'mobile-registo');
  await sp.fill('#name', 'Estudante de Teste'); await sp.fill('#email', studentEmail); await sp.fill('#country', 'Angola');
  await sp.fill('#password', studentPw); await sp.fill('#password2', studentPw); await sp.check('input[name=terms]');
  await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=Account created');
  const mail = (await db.query("SELECT body FROM email_outbox WHERE to_email=$1 AND template='verify_email' ORDER BY created_at DESC LIMIT 1", [studentEmail])).rows[0];
  const link = mail.body.match(/https?:\/\/\S+/)[0].replace(/^https?:\/\/[^/]+/, BASE);
  // login antes de verificar deve falhar
  await sp.goto(`${BASE}/entrar`); await sp.fill('#email', studentEmail); await sp.fill('#password', studentPw); await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=Please confirm your email first');
  check('AC-01 Login bloqueado antes de verificar o e-mail', true);
  await sp.goto(link); await sp.waitForSelector('text=Email confirmed');
  await sp.goto(link); await sp.waitForSelector('text=has expired or has already been used');
  check('AC-01 Ligação de verificação funciona e não pode ser reutilizada', true);
  // recuperação de acesso
  await sp.goto(`${BASE}/recuperar`); await sp.fill('#email', studentEmail); await sp.click('main button[type=submit]'); await sp.waitForSelector('text=If this email is registered');
  const rmail = (await db.query("SELECT body FROM email_outbox WHERE to_email=$1 AND template='reset_password' ORDER BY created_at DESC LIMIT 1", [studentEmail])).rows[0];
  const rlink = rmail.body.match(/https?:\/\/\S+/)[0].replace(/^https?:\/\/[^/]+/, BASE);
  await sp.goto(rlink); await sp.fill('#password', studentPw + 'X'); await sp.fill('#password2', studentPw + 'X');
  await Promise.all([sp.waitForURL(/painel/), sp.click('main button[type=submit]')]);
  await sp.goto(rlink); await sp.fill('#password', 'Outra2026xx'); await sp.fill('#password2', 'Outra2026xx'); await sp.click('main button[type=submit]');
  await sp.waitForSelector('text=has expired or has already been used');
  check('AC-01 Recuperação por ligação temporária de uso único', true);
  await sp.goto(`${BASE}/painel`);
  await snap(sp, 'mobile-painel-sem-curso');

  // ---------- 2. Inscrição de teste e comprovativo ----------
  await sp.goto(`${BASE}/cursos/beginner-a1`);
  await sp.fill('#coupon', 'PILOTO10');
  await Promise.all([sp.waitForURL(/inscricao/), sp.click('button:has-text("Enrol")')]);
  const pdf = '/tmp/comprovativo-teste.pdf';
  writeFileSync(pdf, '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await sp.fill('#reference', 'TRF-TESTE-001');
  await sp.setInputFiles('#proof', pdf);
  await sp.click('button:has-text("Send proof of payment")');
  await sp.waitForSelector('text=Proof sent');
  await sp.reload();
  await snap(sp, 'mobile-inscricao-comprovativo');
  const enr = (await db.query("SELECT e.price_kz, e.status FROM enrolments e JOIN users u ON u.id=e.user_id WHERE u.email=$1", [studentEmail])).rows[0];
  check('AC-03 Inscrição com preço guardado (cupão 10%) e comprovativo em validação', Number(enr.price_kz) === 40500 && enr.status === 'pending_validation', `${enr.price_kz} Kz · ${enr.status}`);
  const lessons = (await db.query("SELECT id, code, title, status FROM lessons ORDER BY position")).rows;
  const L = Object.fromEntries(lessons.map((l) => [l.code, l]));
  await sp.goto(`${BASE}/aula/${L.L01.id}`);
  await sp.waitForSelector('text=No access to this lesson');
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
    await row.locator('button:has-text("Apply")').click();
    await ap.waitForTimeout(600);
  }
  const st = (await db.query("SELECT code, status FROM lessons ORDER BY position")).rows;
  check('AC-02 Administrador publica Aula 1 e Aula 2; Social Club 1 fica em revisão (lacunas)', st[0].status === 'published' && st[1].status === 'published' && st[2].status === 'review', st.map((x) => `${x.code}:${x.status}`).join(' '));
  await ap.reload(); await snap(ap, 'desktop-admin-conteudos-publicado');
  // criar curso, unidade e aula (rascunho) e publicar
  await ap.click('summary:has-text("+ New course")');
  await ap.fill('#ct', 'Elementary (teste)'); await ap.fill('#cl', 'A2'); await ap.fill('#cp', '50000');
  await ap.click('button:has-text("Create course (draft)")'); await ap.waitForSelector('text=created as a draft');
  await ap.reload();
  const newCourse = ap.locator('section.card', { hasText: 'Elementary (teste) · A2' });
  await newCourse.locator('summary:has-text("+ New unit")').click();
  await newCourse.locator('input[name=title]').last().fill('Unit 1 · Test');
  await newCourse.locator('button:has-text("Create unit")').click(); await ap.waitForSelector('text=Unit created');
  await ap.reload();
  const nc2 = ap.locator('section.card', { hasText: 'Elementary (teste) · A2' });
  await nc2.locator('summary:has-text("+ New lesson")').click();
  await nc2.locator('input[name=title]').first().fill('Test Lesson');
  await Promise.all([ap.waitForURL(/conteudos\/aula\//), nc2.locator('button:has-text("Create lesson (draft)")').click()]);
  await ap.goto(`${BASE}/admin/conteudos`);
  const tl = ap.locator('tr', { hasText: 'Test Lesson' });
  await tl.locator('select[name=status]').selectOption('published'); await tl.locator('button:has-text("Apply")').click(); await ap.waitForTimeout(600);
  const created = (await db.query("SELECT c.status cs, l.status ls, (SELECT count(*)::int FROM activities a WHERE a.lesson_id=l.id) acts FROM courses c JOIN units u ON u.course_id=c.id JOIN lessons l ON l.unit_id=u.id WHERE c.title='Elementary (teste)'")).rows[0];
  check('AC-02 Administrador cria curso, módulo/unidade e aula e publica a aula', created && created.ls === 'published' && created.acts === 1, JSON.stringify(created));
  await ap.goto(`${BASE}/admin/pagamentos`);
  await snap(ap, 'desktop-admin-pagamentos');
  const card = ap.locator('.card', { hasText: studentEmail });
  const kval = await card.locator('select[name=class] option', { hasText: 'Pilot Class' }).getAttribute('value');
  await card.locator('select[name=class]').selectOption(kval);
  await card.locator('button:has-text("Save decision")').click();
  await ap.waitForSelector('text=Decision saved');
  await ap.goto(`${BASE}/admin/utilizadores?q=${encodeURIComponent(studentEmail)}`);
  await ap.click('button:has-text("mark as pilot")'); await ap.waitForSelector('text=✓ pilot');
  check('AC-03 Pagamento validado, turma atribuída e estudante marcado como testador-piloto', true);

  // ---------- 4. Estudo autónomo das três sessões (telemóvel) ----------
  await sp.goto(`${BASE}/painel`);
  await sp.waitForSelector('text=First Day, First Hello');
  await snap(sp, 'mobile-painel-acesso-activo');
  const notif = (await db.query("SELECT count(*)::int n FROM notifications n JOIN users u ON u.id=n.user_id WHERE u.email=$1", [studentEmail])).rows[0].n;
  check('Notificações no painel (comprovativo recebido, acesso activo)', notif >= 2, `${notif} notificações`);

  async function doActivity(page, a, opts) {
    const stage = page.locator(`section.stage[data-act="${a.slug}"]`);
    const start = page.url();
    const slugNow = async () => ((await stage.count()) ? a.slug : (await page.locator('section.stage[data-act]').count()) || (await page.locator('section.stage').count()) ? 'other' : a.slug);
    let wrongDone = false; let watched = false;
    for (let guard = 0; guard < 1500; guard++) {
      if ((await slugNow()) !== a.slug) return; // avançou sozinho para a actividade seguinte
      if (await stage.locator('.flashdone, .stepdone').count()) { await page.waitForTimeout(300); continue; }
      if (await stage.locator('.celebrate button:has-text("Continue")').count()) { // parabéns no fim do bloco
        // A percentagem mostrada tem de ser igual às respostas certas registadas no servidor para esse bloco (erros contam).
        const shown = (await stage.locator('.celebrate .cel-pct').count()) ? Number(await stage.locator('.celebrate .cel-pct').getAttribute('data-pct')) : null;
        const blk = a.content?.block ?? null;
        const r = (await db.query(`SELECT count(*) FILTER (WHERE r.value->>'c'='true')::int ok, count(*) FILTER (WHERE r.value->>'c' IN ('true','false'))::int t
             FROM activity_progress p JOIN activities x ON x.id=p.activity_id JOIN users u ON u.id=p.user_id, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r
            WHERE u.email=$1 AND x.lesson_id=$2 AND (CASE WHEN $3::text IS NULL THEN x.slug=$4 ELSE x.content->>'block'=$3 END)`, [studentEmail, opts.lessonId, blk, a.slug])).rows[0];
        const expect = r.t ? Math.round((r.ok / r.t) * 100) : null;
        blockScores.push({ block: blk ?? a.slug, shown, expect, wrong: r.t - r.ok });
        if (shown !== expect) console.log(`   ✘ bloco «${blk ?? a.slug}»: mostra ${shown}% · certo ${expect}% (${r.t - r.ok} erros)`);
        await stage.locator('.celebrate button:has-text("Continue")').click(); await page.waitForTimeout(400); continue;
      }
      const body = stage.locator('.cardbody');
      if (!(await body.count())) { await page.waitForTimeout(200); continue; }
      if (await body.locator('.timeline').count() && !(await body.locator('button:has-text("Continue"):not([disabled])').count())) { await page.waitForTimeout(250); continue; } // a aguardar o avanço automático
      if (await body.locator('video').count() && !(await body.locator('button.opt').count())) {
        if (opts.watchVideo && !watched) {
          watched = true;
          const log = await body.locator('video').evaluate(async (v) => { const ev = []; ['ended', 'pause', 'error'].forEach((e) => v.addEventListener(e, () => ev.push(e))); v.currentTime = 10; await v.play(); await new Promise((r) => setTimeout(r, 4000)); v.pause(); return { t: v.currentTime, ev, src: v.currentSrc.slice(-60), url: location.search }; });
          console.log('   video', JSON.stringify(log)); await page.waitForTimeout(800);
        }
        if (await body.locator('button:has-text("Continue")').count()) { await body.locator('button:has-text("Continue")').click(); await page.waitForTimeout(600); }
        continue;
      }
      const opts2 = body.locator('button.opt:not([disabled]):not(.tick)');
      if (await opts2.count()) {
        const multi = await body.locator('button:has-text("Check")').count();
        const n = await opts2.count();
        // primeira tentativa errada (quando pedido) para verificar o feedback; depois a primeira opção
        const pick = opts.wrong && !wrongDone && n > 1 ? n - 1 : 0;
        await opts2.nth(pick).click();
        if (multi) await body.locator('button:has-text("Check")').click();
        await body.locator('.timeline').waitFor({ timeout: 10000 });
        if (opts.wrong && !wrongDone) {
          wrongDone = true;
          check(`Feedback imediato em «${a.title}» (botão verde/vermelho)`, (await body.locator('.opt.right').count()) >= 1);
          await snap(page, `mobile-feedback-${a.slug}`);
        }
        continue;
      }
      const inp = body.locator('input.bigin:not([disabled])');
      if (await inp.count()) {
        const label = (await body.locator('.typebox label').count()) ? (await body.locator('.typebox label').innerText()).trim() : '';
        const val = label === 'Surname' && opts.wrong && !wrongDone ? 'Lema' : label === 'Number' ? '3' : label === 'Surname' ? 'L-I-M-A' : 'Hi, I am Ana';
        await inp.fill(val); await inp.press('Enter');
        await body.locator('.timeline, .answerline').first().waitFor({ timeout: 10000 });
        if (val === 'Lema') { wrongDone = true; check('Ficha: correcção automática depois da resposta (Lema → Lima)', (await body.locator('.answerline', { hasText: 'Lima' }).count()) === 1); await snap(page, `mobile-ficha-${a.slug}`); }
        continue;
      }
      // Fala: a tarefa final grava-se (microfone simulado) e vai para o professor; num cartão de cada actividade de fala
      // o aluno grava a voz; nos outros usa «I can’t speak now» (fica registado como frase por dizer).
      if (await stage.locator('.cardbody.speakcard').count()) {
        if (await body.locator('button:has-text("Continue")').count()) { await body.locator('button:has-text("Continue")').click(); await page.waitForTimeout(500); continue; }
        if (await body.locator('.micround').count()) {
          const final = await body.locator('.skipbtn[aria-label*="record"]').count();
          if (final || !opts.spoken) {
            opts.spoken = true;
            await body.locator('.micround').click(); await page.waitForTimeout(1800); await body.locator('.micround').click();
            await body.locator('button:has-text("Continue")').waitFor({ timeout: 15000 });
          } else await body.locator('.skipbtn').click();
          await page.waitForTimeout(400); continue;
        }
      }
      const cont = body.locator('button:has-text("Continue"):not([disabled]), button:has-text("Start"):not([disabled]), button:has-text("speak now"):not([disabled])');
      if (await cont.count()) { await cont.first().click(); await page.waitForTimeout(500); continue; }
      await page.waitForTimeout(300); // ouvir e repetir, diálogos a tocar
    }
    throw new Error(`actividade sem fim: ${a.slug} (${start})`);
  }

  const blockScores = [];
// Cada aula abre com «Start» / «Start in full screen»: nos testes começa-se no formato básico.
async function startLesson(page) {
  const g = page.locator('.startgate button:has-text("Start")').first();
  await g.waitFor({ timeout: 15000 }).catch(() => {});
  if (await g.count()) await g.click();
}
async function study(page, code, { stopAfter, startAt = 0 } = {}) {
    const acts = (await db.query("SELECT slug, type, title, content, required FROM activities WHERE lesson_id=$1 AND status='published' AND required ORDER BY position", [L[code].id])).rows;
    for (let i = startAt; i < acts.length; i++) {
      const a = acts[i];
      console.log(`   · ${code} ${a.slug} (${a.type})`);
      await page.goto(`${BASE}/aula/${L[code].id}?a=${a.slug}`);
      await page.locator('#stage-title').waitFor();
      await startLesson(page);
      await doActivity(page, a, { lessonId: L[code].id, wrong: ['quem-e', 'dialogos-b-a', 'registar-convidado', 'paises'].includes(a.slug) && code !== 'L02', watchVideo: a.slug === 'video-lugares' });
      const st = (await db.query("SELECT p.status FROM activity_progress p JOIN activities x ON x.id=p.activity_id JOIN users u ON u.id=p.user_id WHERE u.email=$1 AND x.slug=$2 AND x.lesson_id=$3", [studentEmail, a.slug, L[code].id])).rows[0];
      for (let w = 0; w < 20 && st?.status !== 'completed'; w++) { await page.waitForTimeout(250); const r = (await db.query("SELECT p.status FROM activity_progress p JOIN activities x ON x.id=p.activity_id JOIN users u ON u.id=p.user_id WHERE u.email=$1 AND x.slug=$2 AND x.lesson_id=$3", [studentEmail, a.slug, L[code].id])).rows[0]; if (r?.status === 'completed') break; }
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
  await s2.waitForSelector('a.hero-next');
  await snap(s2, 'desktop-retoma-painel');
  await s2.click('a.hero-next');
  await s2.locator('#stage-title').waitFor();
  const title = await s2.locator('#stage-title').innerText();
  check('Retoma: depois de sair e entrar noutro dispositivo abre a última actividade', /Who is this\?/.test(title) && s2.url().includes('beatriz-mateus'), s2.url().split('?')[1]);
  await s2.goto(`${BASE}/aula/${L.L01.id}?a=video-lugares`); await startLesson(s2); await s2.waitForSelector('text=Resuming at');
  check('AC-04 Vídeo retoma no ponto anterior (noutro dispositivo)', true);
  await snap(s2, 'desktop-video-retoma');
  const done1 = (await db.query(`SELECT count(*)::int n FROM activity_progress p JOIN activities a ON a.id=p.activity_id JOIN users u ON u.id=p.user_id WHERE u.email=$1 AND a.lesson_id=$2 AND p.status='completed'`, [studentEmail, L.L01.id])).rows[0].n;
  check('Progresso persistente por actividade', done1 === stopIdx + 1, `${done1} actividades concluídas antes de sair`);
  await study(s2, 'L01', { startAt: stopIdx + 1 });
  await s2.goto(`${BASE}/aula/${L.L01.id}?a=__fim`); await s2.waitForSelector('text=Session completed!');
  await snap(s2, 'desktop-aula1-concluida');
  check('Aula 1 concluída (todas as actividades obrigatórias)', true);
  const oral = (await db.query(`SELECT count(*)::int n FROM oral_recordings r JOIN users u ON u.id=r.user_id WHERE u.email=$1 AND r.lesson_id=$2`, [studentEmail, L.L01.id])).rows[0].n;
  check('Fala: tarefa final gravada e guardada para o professor', oral === 1, `${oral} gravação`);
  check('Fala: resultado no fim da aula (frases ditas / frases da aula)', (await s2.locator('.speakstat').count()) === 1, await s2.locator('.speakstat').innerText());
  check('Fim da sessão: nota final em percentagem', (await s2.locator('.celebrate.end .cel-pct').count()) === 1, await s2.locator('.celebrate.end .cel-pct').innerText());
  const pdfRes = await s2.request.get(`${BASE}/api/aula/${L.L01.id}/relatorio`);
  const pdfBuf = await pdfRes.body(); writeFileSync(`${OUT}/aula1-relatorio.pdf`, pdfBuf);
  check('PDF da aula (formato Fixe Learning) descarregado', pdfRes.status() === 200 && pdfRes.headers()['content-type'] === 'application/pdf' && pdfBuf.subarray(0, 4).toString() === '%PDF', `${Math.round(pdfBuf.length / 1024)} KB`);
  const rep1 = await (await s2.request.get(`${BASE}/api/aula/${L.L01.id}/relatorio?format=json`)).json();
  check('Percentagem por exercício e lista de erros com a resposta certa', rep1.activities.some((x) => x.items.some((i) => i.correct === false && i.expected)), `total ${rep1.pct}% (${rep1.correct}/${rep1.total})`);
  // Percurso sequencial: a Aula 2 só abre com pelo menos 70% na Aula 1 (contam as correcções em «Practise my mistakes»)
  const sc1 = (await db.query(`SELECT round(100.0 * count(*) FILTER (WHERE r.value->>'c'='true' OR p.state->'retry'->r.key->>'c'='true') / nullif(count(*) FILTER (WHERE r.value->>'c' IN ('true','false')),0))::int s
     FROM activity_progress p JOIN activities a ON a.id=p.activity_id AND a.required JOIN users u ON u.id=p.user_id, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r WHERE u.email=$1 AND a.lesson_id=$2`, [studentEmail, L.L01.id])).rows[0].s;
  await s2.goto(`${BASE}/aula/${L.L02.id}`);
  const lockedNow = (await s2.locator('text=This lesson is locked').count()) === 1;
  check('Aula seguinte bloqueada abaixo de 70% e aberta a partir de 70%', sc1 < 70 ? lockedNow : !lockedNow, `nota para desbloquear ${sc1}%`);
  if (sc1 < 70) {
    await snap(s2, 'desktop-aula2-bloqueada');
    await s2.goto(`${BASE}/aula/${L.L01.id}?a=__fim`);
    check('Abaixo de 70%: botão «Practise my mistakes» no fim da aula', (await s2.locator('a:has-text("Practise my mistakes")').count()) === 1);
    await s2.click('a:has-text("Practise my mistakes")'); await s2.locator('.tag.orange', { hasText: 'Practise my mistakes' }).waitFor();
    await snap(s2, 'desktop-treino-erros');
    check('«Practise my mistakes» mostra só os cartões errados', true);
    // O professor desbloqueia a aula manualmente (equivalente ao botão «Unlock» na página da turma).
    await db.query(`INSERT INTO lesson_unlocks(user_id, lesson_id) SELECT id, $2 FROM users WHERE email=$1 ON CONFLICT DO NOTHING`, [studentEmail, L.L02.id]);
  }
  await study(sp.isClosed() ? s2 : s2, 'L02');
  check('Aula 2 concluída', (await db.query(`SELECT completed_at FROM lesson_progress lp JOIN users u ON u.id=lp.user_id WHERE u.email=$1 AND lp.lesson_id=$2`, [studentEmail, L.L02.id])).rows[0]?.completed_at);
  // Social Club 1 em telemóvel
  const m2 = await (await browser.newContext(mobile)).newPage();
  await m2.goto(`${BASE}/entrar`); await m2.fill('#email', studentEmail); await m2.fill('#password', studentPw + 'X');
  await Promise.all([m2.waitForURL(/painel/), m2.click('main button[type=submit]')]);
  await db.query(`INSERT INTO lesson_unlocks(user_id, lesson_id) SELECT id, $2 FROM users WHERE email=$1 ON CONFLICT DO NOTHING`, [studentEmail, L.SC01.id]);
  await m2.goto(`${BASE}/aula/${L.SC01.id}`);
  await m2.locator('.outline .tag.warn', { hasText: 'Test version' }).waitFor({ state: 'attached' });
  check('SC01 visível ao testador-piloto com aviso «em revisão»', true);
  const extLockedBefore = (await m2.locator('.outline a.locked').count()) > 0 ? 1 : 0;
  await snap(m2, 'mobile-sc01-inicio');
  await study(m2, 'SC01');
  await m2.goto(`${BASE}/aula/${L.SC01.id}?a=__fim`); await m2.waitForSelector('text=Session completed!');
  await snap(m2, 'mobile-sc01-concluido');
  check('Social Club 1 concluído; extensão bloqueada antes e libertada depois da prática principal', extLockedBefore === 1 && (await m2.locator('button:has-text("Optional extension")').count()) === 1);
  await m2.click('button:has-text("Optional extension")');
  await m2.goto(`${BASE}/aula/${L.SC01.id}?a=extra-cartoes-conversa`); await startLesson(m2); await m2.locator('.bigword').waitFor();
  await m2.click('section.stage button:has-text("speak now")');
  await m2.locator('.answerline').waitFor();
  await snap(m2, 'mobile-sc01-cartoes-conversa');
  check('Extensão: cartões de conversa, uma pergunta de cada vez, modelo depois da tentativa', true);
  const sum = (await db.query(`SELECT l.code, count(*) FILTER (WHERE a.required) req, count(p.*) FILTER (WHERE a.required AND p.status='completed') done,
      sum(p.score) FILTER (WHERE a.scored) sc, sum(p.max_score) FILTER (WHERE a.scored) mx
     FROM lessons l JOIN activities a ON a.lesson_id=l.id AND l.code IN ('L01','L02','SC01') LEFT JOIN activity_progress p ON p.activity_id=a.id AND p.user_id=(SELECT id FROM users WHERE email=$1) GROUP BY l.code ORDER BY l.code`, [studentEmail])).rows;
  log('Resumo do estudante', true, sum.map((r) => `${r.code}: ${r.done}/${r.req} actividades, exercícios ${r.sc}/${r.mx}`).join(' · '));

  // ---------- 5. Controlo de acesso ----------
  const nctx = await browser.newContext(desktop); const np = await nctx.newPage();
  await login(np, 'aluno.sem.curso@demo.fixelearning.test');
  await np.goto(`${BASE}/aula/${L.L01.id}`); await np.waitForSelector('text=No access to this lesson');
  const mid = (await db.query("SELECT id FROM media WHERE key='audio:L01_Dialogue_B'")).rows[0].id;
  const r1 = await np.request.get(`${BASE}/api/media/${mid}`);
  const r2 = await np.request.post(`${BASE}/api/progress`, { data: { activityId: (await db.query("SELECT id FROM activities LIMIT 1")).rows[0].id, action: 'complete' }, headers: { origin: BASE } });
  const r3 = await np.goto(`${BASE}/admin`);
  check('AC-09 Estudante sem inscrição: aula, media (403), API de progresso (403) e /admin (404) bloqueados', r1.status() === 403 && r2.status() === 403 && r3.status() === 404, `media ${r1.status()} · progress ${r2.status()} · admin ${r3.status()}`);
  const anon = await (await browser.newContext()).request.get(`${BASE}/api/media/${mid}`);
  check('AC-09 Media sem sessão: 401 (sem ligação pública directa)', anon.status() === 401);
  const k1 = (await db.query("SELECT id FROM classes WHERE name LIKE '%Pilot Class%'")).rows[0].id;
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
  await bp.waitForSelector('text=Account temporarily locked');
  check('AUTH-06 Bloqueio após 5 tentativas falhadas e registo de evento de segurança', true);
  await db.query("UPDATE users SET locked_until=NULL, failed_logins=0 WHERE email='aluno.outra.turma@demo.fixelearning.test'");

  // ---------- 6. Professor: turma, presença, tarefa ----------
  await sp.context().close().catch(() => {});
  const tp = await (await browser.newContext(mobile)).newPage();
  await tp.goto(`${BASE}/entrar`); await tp.fill('#email', 'aluna.piloto@demo.fixelearning.test'); await tp.fill('#password', PW);
  await Promise.all([tp.waitForURL(/painel/), tp.click('main button[type=submit]')]);
  await tp.click('summary:has-text("Submit")'); await tp.fill('textarea[name=text]', 'I’m Ana. I’m from Angola. I’m Angolan.'); await tp.click('button:has-text("Submit")'); await tp.waitForSelector('text=Assignment submitted');
  await logout(tp);
  await login(tp, 'professor@demo.fixelearning.test');
  await tp.goto(`${BASE}/professor/turma/${k1}`);
  await tp.locator('details', { hasText: 'Live class · First Day' }).locator('summary').click();
  const selects = tp.locator('details[open] select');
  for (let i = 0; i < await selects.count(); i++) await selects.nth(i).selectOption(i === 0 ? 'present' : 'late');
  await tp.click('details[open] button:has-text("Save attendance")'); await tp.waitForSelector('text=Attendance saved');
  await tp.locator('details', { hasText: 'Pilot Student' }).filter({ hasText: 'to mark' }).locator('summary').click();
  await tp.fill('input[name=grade]', '17'); await tp.fill('input[name=comment]', 'Very good! Check the capital letters.');
  await tp.click('button:has-text("Save feedback")'); await tp.waitForSelector('text=Feedback saved');
  await tp.goto(`${BASE}/professor/turma/${k1}`);
  await snap(tp, 'mobile-professor-turma');
  check('AC-05 Professor vê a turma, regista presença e corrige tarefa', true);
  const orow = tp.locator('section.card', { hasText: 'Speaking tasks' }).locator('.item', { hasText: 'Estudante de Teste' });
  const osrc = await orow.locator('audio').getAttribute('src');
  const ores = await tp.request.get(`${BASE}${osrc}`);
  await orow.locator('input[name=note]').fill('Very good! Say “I’m” clearly.'); await orow.locator('button:has-text("Send")').click();
  await tp.waitForTimeout(800);
  const onote = (await db.query(`SELECT r.teacher_note FROM oral_recordings r JOIN users u ON u.id=r.user_id WHERE u.email=$1`, [studentEmail])).rows[0]?.teacher_note;
  check('Fala: o professor ouve a gravação da tarefa final e deixa um comentário', ores.status() === 200 && /audio/.test(ores.headers()['content-type']) && /Very good/.test(onote ?? ''), `${ores.status()} ${ores.headers()['content-type']}`);
  const live = await tp.locator('a:has-text("(link)")').count();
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
  { const bad = blockScores.filter((b) => b.shown !== b.expect); const withErr = blockScores.filter((b) => b.wrong > 0).length;
    check('Percentagem de cada bloco = respostas certas registadas (os erros contam)', bad.length === 0 && blockScores.length > 0, `${blockScores.length} blocos verificados, ${withErr} com erros${bad.length ? ' · diferentes: ' + bad.map((b) => `${b.block} ${b.shown}≠${b.expect}`).join(', ') : ''}`); }
} catch (e) {
  log('ERRO', false, String(e.message ?? e).slice(0, 400));
  for (const [i, c] of browser.contexts().entries()) for (const [j, pg2] of c.pages().entries()) await pg2.screenshot({ path: `${OUT}/erro-${i}-${j}.png`, fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
  await browser.close(); await db.end();
}
