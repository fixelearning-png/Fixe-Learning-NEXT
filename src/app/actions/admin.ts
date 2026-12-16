'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { q, q1, tx } from '@/lib/db';
import { requireUser, canManageClass, teacherHasStudent } from '@/lib/authz';
import { audit } from '@/lib/audit';
import { notify, notifyAndEmail } from '@/lib/notify';
import { sendTemplate } from '@/lib/email';
import { safePath } from '@/lib/storage';
import { promises as fs } from 'node:fs';
import { join, dirname } from 'node:path';
import type { FormState } from './auth';

const STATUSES = ['draft', 'review', 'published', 'archived'] as const;
const APP = () => process.env.APP_URL ?? 'http://localhost:3000';
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/* ---------- Conteúdos ---------- */
export async function setLessonStatus(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const status = String(fd.get('status'));
  if (!STATUSES.includes(status as any)) return;
  const before = await q1<any>('SELECT status, title FROM lessons WHERE id=$1', [id]);
  if (!before) return;
  await q('UPDATE lessons SET status=$2, version = version + CASE WHEN $2=\'published\' AND status<>\'published\' THEN 1 ELSE 0 END, updated_at=now() WHERE id=$1', [id, status]);
  await audit(u.id, 'lesson.status', 'lesson', id, { from: before.status, to: status, title: before.title });
  revalidatePath('/admin/conteudos');
}
export async function setCourseStatus(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const status = String(fd.get('status'));
  if (!STATUSES.includes(status as any)) return;
  await q('UPDATE courses SET status=$2, updated_at=now() WHERE id=$1', [id, status]);
  await audit(u.id, 'course.status', 'course', id, { to: status });
  revalidatePath('/admin/conteudos');
}
export async function moveLesson(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const dir = Number(fd.get('dir'));
  await tx(async (c) => {
    const l = (await c.query('SELECT unit_id, position FROM lessons WHERE id=$1', [id])).rows[0];
    const other = (await c.query(`SELECT id, position FROM lessons WHERE unit_id=$1 AND position ${dir < 0 ? '<' : '>'} $2 ORDER BY position ${dir < 0 ? 'DESC' : 'ASC'} LIMIT 1`, [l.unit_id, l.position])).rows[0];
    if (!other) return;
    await c.query('UPDATE lessons SET position=$2 WHERE id=$1', [id, other.position]);
    await c.query('UPDATE lessons SET position=$2 WHERE id=$1', [other.id, l.position]);
  });
  await audit(u.id, 'lesson.reorder', 'lesson', id, { dir });
  revalidatePath('/admin/conteudos');
}
export async function moveActivity(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const dir = Number(fd.get('dir'));
  let lessonId = '';
  await tx(async (c) => {
    const a = (await c.query('SELECT lesson_id, position FROM activities WHERE id=$1', [id])).rows[0];
    lessonId = a.lesson_id;
    const other = (await c.query(`SELECT id, position FROM activities WHERE lesson_id=$1 AND position ${dir < 0 ? '<' : '>'} $2 ORDER BY position ${dir < 0 ? 'DESC' : 'ASC'} LIMIT 1`, [a.lesson_id, a.position])).rows[0];
    if (!other) return;
    await c.query('UPDATE activities SET position=-1 WHERE id=$1', [id]);
    await c.query('UPDATE activities SET position=$2 WHERE id=$1', [other.id, a.position]);
    await c.query('UPDATE activities SET position=$2 WHERE id=$1', [id, other.position]);
  });
  await audit(u.id, 'activity.reorder', 'activity', id, { dir });
  revalidatePath(`/admin/conteudos/aula/${lessonId}`);
}
export async function setActivityStatus(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const status = String(fd.get('status'));
  if (!['draft', 'published', 'archived'].includes(status)) return;
  const a = await q1<any>('UPDATE activities SET status=$2, updated_at=now() WHERE id=$1 RETURNING lesson_id', [id, status]);
  await audit(u.id, 'activity.status', 'activity', id, { to: status });
  revalidatePath(`/admin/conteudos/aula/${a?.lesson_id}`);
}

export async function createCourseAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const title = String(fd.get('title') ?? '').trim(); const level = String(fd.get('level') ?? '').trim();
  if (!title || !level) return { error: 'Enter the title and level.' };
  const prog = await q1<any>("SELECT id FROM programmes WHERE slug='ingles-geral'");
  const slug = slugify(`${title}-${level}`);
  const c = await q1<any>(`INSERT INTO courses(programme_id, slug, title, level, price_kz, duration, modality, status, description) VALUES ($1,$2,$3,$4,$5,$6,$7,'draft',$8) ON CONFLICT (slug) DO NOTHING RETURNING id`,
    [prog.id, slug, title, level, Number(fd.get('price') ?? 0) || 0, String(fd.get('duration') ?? ''), String(fd.get('modality') ?? 'Blended'), String(fd.get('description') ?? '')]);
  if (!c) return { error: 'A course with this title and level already exists.' };
  await audit(u.id, 'course.create', 'course', c.id, { title, level });
  revalidatePath('/admin/conteudos');
  return { ok: `Course “${title} ${level}” created as a draft.` };
}
export async function createUnitAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const course = String(fd.get('course')); const title = String(fd.get('title') ?? '').trim();
  if (!title) return { error: 'Enter the unit title.' };
  const pos = (await q1<any>('SELECT coalesce(max(position),0)+1 p FROM units WHERE course_id=$1', [course]))!.p;
  const un = await q1<any>("INSERT INTO units(course_id, slug, title, position, status) VALUES ($1,$2,$3,$4,'draft') RETURNING id", [course, slugify(title) || `unidade-${pos}`, title, pos]);
  await audit(u.id, 'unit.create', 'unit', un.id, { title });
  revalidatePath('/admin/conteudos');
  return { ok: 'Unit created.' };
}
export async function createLessonAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const unit = String(fd.get('unit')); const title = String(fd.get('title') ?? '').trim();
  if (!title) return { error: 'Enter the lesson title.' };
  const pos = (await q1<any>('SELECT coalesce(max(position),0)+1 p FROM lessons WHERE unit_id=$1', [unit]))!.p;
  const l = await q1<any>(`INSERT INTO lessons(unit_id, slug, code, title, kind, summary_pt, position, status) VALUES ($1,$2,$3,$4,$5,$6,$7,'draft') RETURNING id`,
    [unit, slugify(title) || `aula-${pos}`, (String(fd.get('code') ?? '').trim() || `AULA-${pos}`).slice(0, 10), title, fd.get('kind') === 'social_club' ? 'social_club' : 'lesson', String(fd.get('summary') ?? ''), pos]);
  await q(`INSERT INTO activities(lesson_id, slug, position, type, title, stage, instructions_pt, content, instructions_en) VALUES ($1,'objectivos',1,'intro',$2,'objectives','Lê os objectivos da aula.',$3,'Read the lesson goals.')`,
    [l.id, title, JSON.stringify({ type: 'intro', heading: title, text_en: String(fd.get('summary') ?? ''), text_pt: '' })]);
  await audit(u.id, 'lesson.create', 'lesson', l.id, { title });
  revalidatePath('/admin/conteudos');
  redirect(`/admin/conteudos/aula/${l.id}`);
}
export async function updateLessonAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id'));
  const title = String(fd.get('title') ?? '').trim();
  if (!title) return { error: 'The title is required.' };
  const avail = String(fd.get('available_from') ?? '');
  await q('UPDATE lessons SET title=$2, summary_pt=$3, review_note=$4, available_from=$5, summary_en=$6, updated_at=now() WHERE id=$1',
    [id, title, String(fd.get('summary_pt') ?? ''), String(fd.get('review_note') ?? '') || null, avail ? new Date(avail) : null, String(fd.get('summary_en') ?? '') || null]);
  await audit(u.id, 'lesson.update', 'lesson', id, { title });
  revalidatePath(`/admin/conteudos/aula/${id}`);
  return { ok: 'Lesson saved.' };
}

const contentSchema = z.object({ type: z.string() }).passthrough();
export async function saveActivityAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id') ?? '');
  const raw = String(fd.get('content') ?? '');
  let content: any;
  try { content = contentSchema.parse(JSON.parse(raw)); } catch { return { error: 'The content is not valid JSON (it needs at least "type").', fields: { content: raw } }; }
  const title = String(fd.get('title') ?? '').trim();
  const instr = String(fd.get('instructions_pt') ?? '').trim();
  const instrEn = String(fd.get('instructions_en') ?? '').trim();
  const stage = String(fd.get('stage') ?? 'practice');
  const required = fd.get('required') === 'on';
  if (!title) return { error: 'The title is required.', fields: { content: raw } };
  const SCORED = ['video', 'choice', 'gapfill', 'typed', 'form'];
  const scored = (SCORED.includes(content.type) && !content.feedbackOnly && !(content.type === 'video' && !content.questions?.length)) || (content.type === 'spell_cards' && !!content.hostTask);
  if (id) {
    const a = await q1<any>(
      `UPDATE activities SET title=$2, instructions_pt=$3, stage=$4, required=$5, type=$6, content=$7, scored=$8, instructions_en=$9, version=version+1, updated_at=now() WHERE id=$1 RETURNING lesson_id, version`,
      [id, title, instr, stage, required, content.type, JSON.stringify(content), scored, instrEn]);
    await q('INSERT INTO activity_versions(activity_id, version, content, title, changed_by) VALUES ($1,$2,$3,$4,$5)', [id, a.version, JSON.stringify(content), title, u.id]);
    await audit(u.id, 'activity.update', 'activity', id, { version: a.version });
    revalidatePath(`/admin/conteudos/aula/${a.lesson_id}`);
    return { ok: `Saved as version ${a.version}. Previous results are kept.` };
  }
  const lesson = String(fd.get('lesson'));
  const pos = (await q1<any>('SELECT coalesce(max(position),0)+1 p FROM activities WHERE lesson_id=$1', [lesson]))!.p;
  const a = await q1<any>(`INSERT INTO activities(lesson_id, slug, position, type, title, stage, instructions_pt, content, required, scored, status, instructions_en) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'draft',$11) RETURNING id`,
    [lesson, `${slugify(title)}-${pos}`, pos, content.type, title, stage, instr, JSON.stringify(content), required, scored, instrEn]);
  await audit(u.id, 'activity.create', 'activity', a.id, { lesson });
  redirect(`/admin/conteudos/actividade/${a.id}`);
}

export async function uploadCaptionsAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('media'));
  const file = fd.get('vtt');
  if (!(file instanceof File) || !file.size) return { error: 'Choose a .vtt file.' };
  if (file.size > 300_000) return { error: 'File too large.' };
  const text = await file.text();
  if (!text.startsWith('WEBVTT')) return { error: 'The file must be WebVTT (it starts with “WEBVTT”).' };
  const m = await q1<any>('SELECT storage_path FROM media WHERE id=$1', [id]);
  if (!m) return { error: 'Media not found.' };
  const rel = m.storage_path.replace(/\.[^.]+\.mp4$|\.mp4$|\.mp3$/, '') + '.vtt';
  const abs = safePath(join('media/unit1', rel));
  await fs.mkdir(dirname(abs), { recursive: true });
  await fs.writeFile(abs, text);
  await q('UPDATE media SET captions_path=$2 WHERE id=$1', [id, rel]);
  await audit(u.id, 'media.captions', 'media', id, { bytes: file.size });
  revalidatePath('/admin/media');
  return { ok: 'Captions uploaded.' };
}
export async function updateMediaAltAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('media'));
  await q('UPDATE media SET alt_text=$2 WHERE id=$1', [id, String(fd.get('alt') ?? '').slice(0, 300)]);
  await audit(u.id, 'media.alt', 'media', id);
  revalidatePath('/admin/media');
  return { ok: 'Alt text saved.' };
}

/* ---------- Pagamentos ---------- */
export async function reviewPaymentAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'finance']);
  const id = String(fd.get('payment')); const decision = String(fd.get('decision')); const note = String(fd.get('note') ?? '').trim();
  const p = await q1<any>(`SELECT p.*, e.user_id, e.course_id, e.id AS enrolment_id, c.title, c.slug, us.email, us.name FROM payments p JOIN enrolments e ON e.id=p.enrolment_id JOIN courses c ON c.id=e.course_id JOIN users us ON us.id=e.user_id WHERE p.id=$1`, [id]);
  if (!p) return { error: 'Payment not found.' };
  if (p.status !== 'submitted') return { error: 'This payment has already been reviewed.' };
  const student = { id: p.user_id, email: p.email, name: p.name };
  if (decision === 'validate') {
    const classId = String(fd.get('class') ?? '');
    try { await tx(async (c) => {
      await c.query("UPDATE payments SET status='validated', reviewed_by=$2, reviewed_at=now(), review_note=$3 WHERE id=$1", [id, u.id, note || null]);
      await c.query("UPDATE enrolments SET status='active', activated_at=now() WHERE id=$1", [p.enrolment_id]);
      if (classId) {
        const k = (await c.query('SELECT capacity, (SELECT count(*) FROM class_members WHERE class_id=$1)::int n FROM classes WHERE id=$1 AND course_id=$2', [classId, p.course_id])).rows[0];
        if (!k) throw new Error('Invalid class for this course.');
        if (k.n >= k.capacity) throw new Error('The class is full.');
        await c.query('INSERT INTO class_members(class_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [classId, p.user_id]);
      }
    }); } catch (e: any) { return { error: e.message }; }
    await audit(u.id, 'payment.validate', 'payment', id, { enrolment: p.enrolment_id, class: classId || null });
    await notifyAndEmail(student, 'Access activated', `Your payment has been confirmed. You can now study ${p.title}.`, 'payment_validated', { course: p.title, link: `${APP()}/cursos/${p.slug}` }, `/cursos/${p.slug}`);
  } else if (decision === 'reject' || decision === 'correction') {
    if (!note) return { error: 'Give the student a reason.' };
    const st = decision === 'reject' ? 'rejected' : 'correction_requested';
    await q('UPDATE payments SET status=$2, reviewed_by=$3, reviewed_at=now(), review_note=$4 WHERE id=$1', [id, st, u.id, note]);
    await q("UPDATE enrolments SET status='pending_payment' WHERE id=$1", [p.enrolment_id]);
    await audit(u.id, `payment.${st}`, 'payment', id, { note });
    await notifyAndEmail(student, 'Payment proof needs correcting', note, 'payment_rejected', { note, link: `${APP()}/inscricao/${p.slug}` }, `/inscricao/${p.slug}`);
  } else return { error: 'Invalid decision.' };
  revalidatePath('/admin/pagamentos');
  redirect(`/admin/pagamentos?feito=${encodeURIComponent(p.name)}`);
}

/* ---------- Utilizadores ---------- */
export async function setUserStatus(fd: FormData) {
  const u = await requireUser(['admin']);
  const id = String(fd.get('id')); const status = String(fd.get('status'));
  if (!['active', 'pending', 'suspended', 'archived'].includes(status) || id === u.id) return;
  await q('UPDATE users SET status=$2, updated_at=now() WHERE id=$1', [id, status]);
  if (status !== 'active') await q('DELETE FROM sessions WHERE user_id=$1', [id]);
  await audit(u.id, 'user.status', 'user', id, { to: status });
  revalidatePath('/admin/utilizadores');
}
export async function setUserRole(fd: FormData) {
  const u = await requireUser(['admin']);
  const id = String(fd.get('id')); const role = String(fd.get('role'));
  if (!['student', 'teacher', 'coordinator', 'admin', 'finance'].includes(role) || id === u.id) return;
  await q('UPDATE users SET role=$2, updated_at=now() WHERE id=$1', [id, role]);
  await q('DELETE FROM sessions WHERE user_id=$1', [id]);
  await audit(u.id, 'user.role', 'user', id, { to: role });
  revalidatePath('/admin/utilizadores');
}

/* ---------- Turmas, sessões ao vivo, assiduidade, tarefas ---------- */
export async function createClassAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const name = String(fd.get('name') ?? '').trim();
  if (!name) return { error: 'Enter the class name.' };
  const k = await q1<any>('INSERT INTO classes(course_id, name, teacher_id, starts_on, ends_on, capacity, schedule) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [String(fd.get('course')), name, String(fd.get('teacher') ?? '') || null, String(fd.get('starts_on') ?? '') || null, String(fd.get('ends_on') ?? '') || null, Number(fd.get('capacity') ?? 12) || 12, String(fd.get('schedule') ?? '')]);
  await audit(u.id, 'class.create', 'class', k.id, { name });
  revalidatePath('/admin/turmas');
  return { ok: 'Class created.' };
}
export async function addMemberAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator']);
  const classId = String(fd.get('class')); const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const s = await q1<any>("SELECT id FROM users WHERE email=$1 AND role='student'", [email]);
  if (!s) return { error: 'Student not found.' };
  const k = await q1<any>('SELECT capacity, (SELECT count(*) FROM class_members WHERE class_id=$1)::int n FROM classes WHERE id=$1', [classId]);
  if (k.n >= k.capacity) return { error: 'The class is full.' };
  await q('INSERT INTO class_members(class_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [classId, s.id]);
  await audit(u.id, 'class.add_member', 'class', classId, { student: s.id });
  revalidatePath('/admin/turmas');
  return { ok: 'Student added.' };
}
export async function createLiveSessionAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator', 'teacher']);
  const classId = String(fd.get('class'));
  if (!(await canManageClass(u, classId))) return { error: 'No permission for this class.' };
  const starts = new Date(String(fd.get('starts_at'))); const mins = Number(fd.get('minutes') ?? 90);
  if (isNaN(starts.getTime())) return { error: 'Invalid date.' };
  const url = String(fd.get('meeting_url') ?? '').trim();
  if (url && !/^https:\/\/(meet\.google\.com|([a-z0-9-]+\.)?zoom\.us|teams\.microsoft\.com)\//.test(url)) return { error: 'Use an https link from Google Meet, Zoom or Teams.' };
  const s = await q1<any>("INSERT INTO live_sessions(class_id, title, starts_at, ends_at, provider, meeting_url) VALUES ($1,$2,$3,$3::timestamptz + ($4 || ' minutes')::interval,$5,$6) RETURNING id",
    [classId, String(fd.get('title') ?? 'Aula ao vivo'), starts.toISOString(), String(mins), url.includes('zoom') ? 'zoom' : url.includes('teams') ? 'teams' : 'google_meet', url || null]);
  const members = await q<any>('SELECT us.id, us.email, us.name, us.timezone FROM class_members m JOIN users us ON us.id=m.user_id WHERE m.class_id=$1', [classId]);
  for (const m of members) await notifyAndEmail(m, 'New live class', `${fd.get('title')} · ${starts.toLocaleString('en-GB', { timeZone: m.timezone })}`, 'live_session', { title: String(fd.get('title')), when: starts.toLocaleString('en-GB', { timeZone: m.timezone }) }, '/painel');
  await audit(u.id, 'live_session.create', 'live_session', s.id, { class: classId });
  revalidatePath(`/professor/turma/${classId}`);
  return { ok: 'Live class scheduled and students notified.' };
}
export async function saveAttendanceAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator', 'teacher']);
  const sessionId = String(fd.get('session'));
  const s = await q1<any>('SELECT class_id FROM live_sessions WHERE id=$1', [sessionId]);
  if (!s || !(await canManageClass(u, s.class_id))) return { error: 'No permission.' };
  const members = await q<any>('SELECT user_id FROM class_members WHERE class_id=$1', [s.class_id]);
  let n = 0;
  for (const m of members) {
    const st = String(fd.get(`st-${m.user_id}`) ?? '');
    if (!['present', 'late', 'absent', 'excused'].includes(st)) continue;
    await q(`INSERT INTO attendance(live_session_id, user_id, status, note, recorded_by) VALUES ($1,$2,$3,$4,$5)
             ON CONFLICT (live_session_id, user_id) DO UPDATE SET status=$3, note=$4, recorded_by=$5, recorded_at=now()`, [sessionId, m.user_id, st, String(fd.get(`nt-${m.user_id}`) ?? '') || null, u.id]);
    n++;
  }
  await audit(u.id, 'attendance.save', 'live_session', sessionId, { count: n });
  revalidatePath(`/professor/turma/${s.class_id}`);
  return { ok: `Attendance saved (${n}).` };
}
export async function createAssignmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator', 'teacher']);
  const classId = String(fd.get('class'));
  if (!(await canManageClass(u, classId))) return { error: 'No permission.' };
  const title = String(fd.get('title') ?? '').trim();
  if (!title) return { error: 'Enter the title.' };
  const due = String(fd.get('due_at') ?? '');
  await q('INSERT INTO assignments(class_id, title, instructions, due_at, created_by) VALUES ($1,$2,$3,$4,$5)', [classId, title, String(fd.get('instructions') ?? ''), due ? new Date(due) : null, u.id]);
  const members = await q<any>('SELECT user_id FROM class_members WHERE class_id=$1', [classId]);
  for (const m of members) await notify(m.user_id, 'New assignment', title, '/painel');
  revalidatePath(`/professor/turma/${classId}`);
  return { ok: 'Assignment created.' };
}
export async function gradeSubmissionAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin', 'coordinator', 'teacher']);
  const id = String(fd.get('submission'));
  const s = await q1<any>('SELECT s.user_id, a.class_id, a.title FROM submissions s JOIN assignments a ON a.id=s.assignment_id WHERE s.id=$1', [id]);
  if (!s || !(await canManageClass(u, s.class_id))) return { error: 'No permission.' };
  const grade = Number(fd.get('grade'));
  if (isNaN(grade) || grade < 0 || grade > 20) return { error: 'Grade must be between 0 and 20.' };
  await q("UPDATE submissions SET grade=$2, comment=$3, status='graded', graded_by=$4, graded_at=now() WHERE id=$1", [id, grade, String(fd.get('comment') ?? '') || null, u.id]);
  await notify(s.user_id, 'Assignment marked', `${s.title}: ${grade}/20`, '/painel');
  await audit(u.id, 'submission.grade', 'submission', id, { grade });
  revalidatePath(`/professor/turma/${s.class_id}`);
  return { ok: 'Feedback saved and student notified.' };
}

/* ---------- Modelos e configurações (sem novo deploy) ---------- */
export async function saveTemplateAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin']);
  const key = String(fd.get('key'));
  await q('UPDATE email_templates SET subject=$2, body=$3, updated_by=$4, updated_at=now() WHERE key=$1', [key, String(fd.get('subject') ?? ''), String(fd.get('body') ?? ''), u.id]);
  await audit(u.id, 'template.update', 'email_template', key);
  revalidatePath('/admin/modelos');
  return { ok: 'Template saved.' };
}
export async function saveSettingAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['admin']);
  const key = String(fd.get('key'));
  let value: unknown;
  try { value = JSON.parse(String(fd.get('value'))); } catch { return { error: 'Invalid JSON.' }; }
  await q('UPDATE settings SET value=$2, updated_by=$3, updated_at=now() WHERE key=$1', [key, JSON.stringify(value), u.id]);
  await audit(u.id, 'setting.update', 'setting', key);
  revalidatePath('/admin/modelos');
  return { ok: 'Settings saved.' };
}
export async function testEmailAction(fd: FormData) {
  const u = await requireUser(['admin']);
  await sendTemplate({ to: u.email, template: String(fd.get('key')), vars: { name: u.name, link: APP(), course: 'Beginner A1', amount: '45 000 Kz', note: 'teste', lesson: 'First Day, First Hello', title: 'Aula ao vivo', when: 'amanhã' } });
  revalidatePath('/admin/modelos');
}

/** Testador-piloto: estudante que vê sessões em «Revisão pedagógica» (versão de teste), nunca rascunhos. */
export async function setPilot(fd: FormData) {
  const u = await requireUser(['admin', 'coordinator']);
  const id = String(fd.get('id')); const on = fd.get('on') === '1';
  await q("UPDATE users SET prefs = prefs || jsonb_build_object('pilot', $2::boolean), updated_at=now() WHERE id=$1 AND role='student'", [id, on]);
  await audit(u.id, 'user.pilot', 'user', id, { pilot: on });
  revalidatePath('/admin/utilizadores');
}

/* ---------- Desbloqueio manual de uma aula (professor da turma / coordenação) ---------- */
export async function unlockLessonAction(fd: FormData) {
  const u = await requireUser(['teacher', 'admin', 'coordinator']);
  const student = String(fd.get('student') ?? ''); const lesson = String(fd.get('lesson') ?? ''); const back = String(fd.get('back') ?? '/professor');
  if (!/^[0-9a-f-]{36}$/.test(student) || !/^[0-9a-f-]{36}$/.test(lesson)) return;
  if (u.role === 'teacher' && !(await teacherHasStudent(u.id, student))) return;
  await q('INSERT INTO lesson_unlocks(user_id, lesson_id, unlocked_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [student, lesson, u.id]);
  await audit(u.id, 'lesson.unlock', 'lesson', lesson, { student });
  revalidatePath(back.startsWith('/') ? back : '/professor');
}

/** Comentário do professor a uma gravação da tarefa final falada (o aluno recebe uma notificação). */
export async function saveOralNoteAction(fd: FormData) {
  const u = await requireUser(['teacher', 'admin', 'coordinator']);
  const id = String(fd.get('id') ?? ''); const note = String(fd.get('note') ?? '').trim().slice(0, 1000); const back = String(fd.get('back') ?? '/professor');
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  const r = await q1<{ user_id: string; lesson_id: string }>('SELECT user_id, lesson_id FROM oral_recordings WHERE id=$1', [id]);
  if (!r) return;
  if (u.role === 'teacher' && !(await teacherHasStudent(u.id, r.user_id))) return;
  await q('UPDATE oral_recordings SET teacher_note=$2, reviewed_by=$3, reviewed_at=now() WHERE id=$1', [id, note || null, u.id]);
  await audit(u.id, 'oral.review', 'oral_recording', id, {});
  if (note) await notify(r.user_id, 'Your teacher listened to your speaking task', note, '/painel').catch(() => {});
  revalidatePath(back.startsWith('/') ? back : '/professor');
}
