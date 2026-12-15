// Dados iniciais: catálogo Inglês Geral → Beginner → Unidade 1 (Aula 1, Aula 2, Social Club 1),
// media aprovada, modelos de e-mail e contas de DEMONSTRAÇÃO com dados fictícios.
// Idempotente para o conteúdo (actualiza por slug). Palavra-passe das contas demo: variável DEMO_PASSWORD.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';
import bcrypt from 'bcryptjs';
import { lesson01 } from '../content/unit1/lesson01';
import { lesson02 } from '../content/unit1/lesson02';
import { socialClub01 } from '../content/unit1/socialclub01';
import { SCORED_TYPES, type LessonSeed } from '../src/lib/content-types';

const lessons: LessonSeed[] = [lesson01, lesson02, socialClub01];
const manifest = JSON.parse(readFileSync(join(process.cwd(), 'storage/media/unit1/manifest.json'), 'utf8'));
const cues = JSON.parse(readFileSync(join(process.cwd(), 'scripts/media/cues.json'), 'utf8'));

async function main() {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const one = async (sql: string, p: unknown[] = []) => (await db.query(sql, p as any[])).rows[0];
  await db.query('BEGIN');

  // ---------- Catálogo ----------
  const prog = await one(`INSERT INTO programmes(slug, title_pt, title_en, position) VALUES ('ingles-geral','Inglês Geral','General English',1)
    ON CONFLICT (slug) DO UPDATE SET title_pt=EXCLUDED.title_pt RETURNING id`);
  const course = await one(
    `INSERT INTO courses(programme_id, slug, title, level, modality, duration, language, price_kz, description, status, position)
     VALUES ($1,'beginner-a1','Beginner','A1','Híbrido (autoestudo + aulas ao vivo)','12 unidades','en-GB',45000,
       'Inglês do zero: cumprimentos, nomes, países, soletração e apresentações. Conteúdos em inglês britânico.', 'published', 1)
     ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title RETURNING id`, [prog.id]);
  const unit = await one(`INSERT INTO units(course_id, slug, title, position, status) VALUES ($1,'unidade-1','Unit 1 · Hello!',1,'published')
    ON CONFLICT (course_id, slug) DO UPDATE SET title=EXCLUDED.title RETURNING id`, [course.id]);

  const lessonIds: Record<string, string> = {};
  for (const [i, l] of lessons.entries()) {
    const row = await one(
      `INSERT INTO lessons(unit_id, slug, code, title, kind, summary_pt, objectives, position, status, source_ref, review_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (unit_id, slug) DO UPDATE SET title=EXCLUDED.title, summary_pt=EXCLUDED.summary_pt, objectives=EXCLUDED.objectives,
         source_ref=EXCLUDED.source_ref, review_note=EXCLUDED.review_note, updated_at=now()
       RETURNING id`,
      [unit.id, l.slug, l.code, l.title, l.kind, l.summary_pt, JSON.stringify(l.objectives), i + 1, l.status, l.source_ref, l.review_note ?? null]);
    lessonIds[l.code] = row.id;
    for (const [j, a] of l.activities.entries()) {
      const scored = SCORED_TYPES.includes(a.content.type) && !(a.content.type === 'choice' && a.content.feedbackOnly) && !(a.content.type === 'video' && a.content.questions.length === 0)
        || (a.content.type === 'spell_cards' && !!a.content.hostTask);
      const act = await one(
        `INSERT INTO activities(lesson_id, slug, position, type, title, stage, instructions_pt, content, required, scored, source_slides)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (lesson_id, slug) DO UPDATE SET position=EXCLUDED.position, type=EXCLUDED.type, title=EXCLUDED.title, stage=EXCLUDED.stage,
           instructions_pt=EXCLUDED.instructions_pt, content=EXCLUDED.content, required=EXCLUDED.required, scored=EXCLUDED.scored,
           source_slides=EXCLUDED.source_slides, updated_at=now()
         RETURNING id, version`,
        [row.id, a.slug, j + 1, a.content.type, a.title, a.stage, a.instructions_pt, JSON.stringify(a.content), a.required !== false, scored, a.slides]);
      await db.query('INSERT INTO activity_versions(activity_id, version, content, title) SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM activity_versions WHERE activity_id=$1 AND version=$2)', [act.id, act.version, JSON.stringify(a.content), a.title]);
    }
  }

  // ---------- Media (armazenamento privado) ----------
  const upMedia = (key: string, lesson: string, kind: string, f: Record<string, unknown>) =>
    db.query(
      `INSERT INTO media(key, lesson_id, kind, title, storage_path, storage_path_low, captions_path, poster_path, mime, bytes, duration_s, transcript, cues, source_ref, alt_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (key) DO UPDATE SET storage_path=EXCLUDED.storage_path, storage_path_low=EXCLUDED.storage_path_low, captions_path=EXCLUDED.captions_path,
         poster_path=EXCLUDED.poster_path, bytes=EXCLUDED.bytes, duration_s=EXCLUDED.duration_s, transcript=EXCLUDED.transcript, cues=EXCLUDED.cues, alt_text=EXCLUDED.alt_text`,
      [key, lessonIds[lesson], kind, f.title ?? null, f.path, f.low ?? null, f.captions ?? null, f.poster ?? null, f.mime, f.bytes ?? null, f.duration ?? null,
        f.transcript ?? null, f.cues ? JSON.stringify(f.cues) : null, f.source ?? null, f.alt ?? null]);
  for (const im of manifest.images) {
    await upMedia(`img:${im.lesson}/${im.key}`, im.lesson, 'image', { path: im.lg.path, low: im.sm.path, mime: 'image/webp', bytes: im.lg.bytes, source: im.source, alt: im.key.replace(/_/g, ' ') });
  }
  for (const a of manifest.audio) {
    const c = cues[a.key];
    await upMedia(`audio:${a.key}`, a.lesson, 'audio', {
      path: a.original, low: a.low, captions: a.captions, mime: 'audio/mpeg', bytes: a.original_bytes, duration: a.duration,
      transcript: c.cues.map((x: any) => x.text).join('\n'), cues: c.cues, source: a.source, title: a.source.split('/').pop(),
    });
  }
  for (const v of manifest.video) {
    await upMedia(`video:${v.key}`, v.lesson, 'video', { path: v.renditions['540p'].path, low: v.renditions['360p'].path, poster: v.poster, mime: 'video/mp4', bytes: v.renditions['540p'].bytes, duration: v.duration, source: v.source, title: v.source.split('/').pop() });
  }
  for (const c of manifest.cards) await upMedia(`card:${c.key}`, 'SC01', 'card', { path: c.path, mime: 'image/webp', bytes: c.bytes, source: c.source });

  // ---------- Modelos de e-mail e configurações ----------
  const tpl: [string, string, string][] = [
    ['verify_email', 'Confirme o seu e-mail · Fixe Learning', 'Olá {{name}},\n\nBem-vindo(a) à Fixe Learning! Confirme o seu e-mail nesta ligação (válida 24 horas):\n{{link}}\n\nAprender Inglês é Fixe!'],
    ['reset_password', 'Recuperar acesso · Fixe Learning', 'Olá {{name}},\n\nPara definir uma nova palavra-passe use esta ligação (válida 30 minutos, uso único):\n{{link}}\n\nSe não pediu a recuperação, ignore esta mensagem.'],
    ['payment_received', 'Recebemos o seu comprovativo', 'Olá {{name}},\n\nRecebemos o comprovativo de {{amount}} para {{course}}. Vamos validar e avisamos assim que o acesso estiver activo.'],
    ['payment_validated', 'Acesso activo · {{course}}', 'Olá {{name}},\n\nO seu pagamento foi validado. Já pode estudar {{course}}: {{link}}\n\nBons estudos!'],
    ['payment_rejected', 'Comprovativo: é preciso corrigir', 'Olá {{name}},\n\nNão foi possível validar o comprovativo ({{note}}). Envie um novo comprovativo em: {{link}}'],
    ['live_session', 'Aula ao vivo: {{title}}', 'Olá {{name}},\n\nA sua aula ao vivo «{{title}}» é em {{when}}. A ligação está no seu painel.'],
    ['lesson_completed', 'Parabéns! Concluiu {{lesson}}', 'Olá {{name}},\n\nConcluiu {{lesson}}. Continue na próxima sessão: {{link}}'],
  ];
  for (const [k, s, b] of tpl) await db.query('INSERT INTO email_templates(key, subject, body) VALUES ($1,$2,$3) ON CONFLICT (key) DO NOTHING', [k, s, b]);
  const settings: [string, unknown][] = [
    ['brand', { name: 'Fixe Learning', slogan: 'Aprender Inglês é Fixe!', site: 'https://www.fixelearning.com', email: 'info@fixelearning.com', phones: ['+351 931 461 161', '+244 950 693 471', '+244 946 477 145'], whatsapp: 'https://wa.me/351931461161' }],
    ['terms', { version: '2026-12-v1', text: 'Termos de utilização de teste (texto definitivo a aprovar pela Fixe Learning).' }],
    ['payment_instructions', { bank: 'DADOS BANCÁRIOS DE TESTE — substituir pelos dados oficiais', iban: 'AO06 0000 0000 0000 0000 0000 0 (fictício)', note: 'Indique o seu nome e o curso na descrição da transferência.' }],
    ['coupons', [{ code: 'PILOTO10', percent: 10, note: 'Cupão de teste' }]],
  ];
  for (const [k, v] of settings) await db.query('INSERT INTO settings(key, value) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING', [k, JSON.stringify(v)]);

  // ---------- Contas de demonstração (dados fictícios) ----------
  const pw = process.env.DEMO_PASSWORD;
  if (pw) {
    const hash = await bcrypt.hash(pw, 12);
    const mk = async (email: string, name: string, role: string, prefs: object = {}) =>
      (await one(`INSERT INTO users(email, password_hash, name, role, status, email_verified_at, country, prefs) VALUES ($1,$2,$3,$4,'active',now(),'Angola',$5)
        ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [email, hash, name, role, JSON.stringify(prefs)])).id;
    const admin = await mk('admin@demo.fixelearning.test', 'Administração (demo)', 'admin');
    await mk('financeiro@demo.fixelearning.test', 'Financeiro (demo)', 'finance');
    await mk('coordenacao@demo.fixelearning.test', 'Coordenação (demo)', 'coordinator');
    const teacher = await mk('professor@demo.fixelearning.test', 'Professor Demo', 'teacher');
    const teacher2 = await mk('professora2@demo.fixelearning.test', 'Professora Outra Turma (demo)', 'teacher');
    const s1 = await mk('aluna.piloto@demo.fixelearning.test', 'Aluna Piloto (demo)', 'student', { pilot: true });
    const s2 = await mk('aluno.outra.turma@demo.fixelearning.test', 'Aluno Outra Turma (demo)', 'student', { pilot: true });
    await mk('aluno.sem.curso@demo.fixelearning.test', 'Aluno Sem Inscrição (demo)', 'student');
    for (const s of [s1, s2]) {
      await db.query(`INSERT INTO enrolments(user_id, course_id, price_kz, status, activated_at) VALUES ($1,$2,45000,'active',now()) ON CONFLICT DO NOTHING`, [s, course.id]);
    }
    const k1 = await one(`INSERT INTO classes(course_id, name, teacher_id, starts_on, ends_on, capacity, schedule)
      SELECT $1,'Beginner A1 · Turma Piloto (demo)',$2,current_date, current_date + 90, 12,'2.ª, 4.ª e 6.ª · 18:30–20:00 (Luanda)'
      WHERE NOT EXISTS (SELECT 1 FROM classes WHERE name='Beginner A1 · Turma Piloto (demo)') RETURNING id`, [course.id, teacher]);
    const k2 = await one(`INSERT INTO classes(course_id, name, teacher_id, starts_on, ends_on, capacity, schedule)
      SELECT $1,'Beginner A1 · Turma B (demo)',$2,current_date, current_date + 90, 12,'3.ª e 5.ª · 19:00–20:30 (Luanda)'
      WHERE NOT EXISTS (SELECT 1 FROM classes WHERE name='Beginner A1 · Turma B (demo)') RETURNING id`, [course.id, teacher2]);
    if (k1 && k2) {
      await db.query('INSERT INTO class_members(class_id, user_id) VALUES ($1,$2),($3,$4) ON CONFLICT DO NOTHING', [k1.id, s1, k2.id, s2]);
      await db.query(`INSERT INTO live_sessions(class_id, lesson_id, title, starts_at, ends_at, provider, meeting_url) VALUES
        ($1,$2,'Aula ao vivo · First Day, First Hello', date_trunc('day', now()) + interval '1 day 17 hours 30 minutes', date_trunc('day', now()) + interval '1 day 19 hours', 'google_meet','https://meet.google.com/demo-fixe-piloto'),
        ($1,$3,'Aula ao vivo · Where Are You From?', date_trunc('day', now()) + interval '3 day 17 hours 30 minutes', date_trunc('day', now()) + interval '3 day 19 hours', 'google_meet','https://meet.google.com/demo-fixe-piloto'),
        ($4,$2,'Aula ao vivo (Turma B)', date_trunc('day', now()) + interval '2 day 18 hours', date_trunc('day', now()) + interval '2 day 19 hours 30 minutes', 'zoom','https://zoom.us/j/0000000000')`,
        [k1.id, lessonIds.L01, lessonIds.L02, k2.id]);
      await db.query(`INSERT INTO assignments(class_id, lesson_id, title, instructions, due_at, created_by) VALUES
        ($1,$2,'My profile (Lesson 02 · 02J)','Write your profile: I’m … I’m from … I’m … Upload a photo or PDF of your page, or type it.', now() + interval '7 days', $3)`, [k1.id, lessonIds.L02, teacher]);
    }
    console.log(`contas demo criadas (admin: ${admin})`);
  } else {
    console.log('DEMO_PASSWORD não definido: contas de demonstração não criadas.');
  }
  await db.query('COMMIT');
  await db.end();
  console.log(`seed: ${lessons.length} sessões, ${lessons.reduce((n, l) => n + l.activities.length, 0)} actividades, ${manifest.images.length + manifest.audio.length + manifest.video.length + manifest.cards.length} media`);
}
main().catch((e) => { console.error(e); process.exit(1); });
