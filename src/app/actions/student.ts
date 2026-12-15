'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, q1 } from '@/lib/db';
import { requireUser } from '@/lib/authz';
import { saveUpload } from '@/lib/storage';
import { audit } from '@/lib/audit';
import { notify, notifyAndEmail } from '@/lib/notify';
import type { FormState } from './auth';
import { priceFor } from '@/lib/pricing';

export async function enrolAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['student']);
  const slug = String(fd.get('course') ?? '');
  const course = await q1<{ id: string; price_kz: string; title: string }>("SELECT id, price_kz, title FROM courses WHERE slug=$1 AND status='published'", [slug]);
  if (!course) return { error: 'Course not available.' };
  const p = await priceFor(Number(course.price_kz), String(fd.get('coupon') ?? ''));
  if (p.invalidCoupon) return { error: 'Invalid coupon.', fields: { coupon: String(fd.get('coupon')) } };
  const existing = await q1<{ id: string }>('SELECT id FROM enrolments WHERE user_id=$1 AND course_id=$2', [u.id, course.id]);
  if (!existing) {
    const e = await q1<{ id: string }>(
      `INSERT INTO enrolments(user_id, course_id, plan, price_kz, coupon, discount_kz, status) VALUES ($1,$2,'full level',$3,$4,$5,'pending_payment') RETURNING id`,
      [u.id, course.id, p.final, p.coupon, p.discount]);
    await audit(u.id, 'enrolment.create', 'enrolment', e!.id, { price: p.final, coupon: p.coupon });
  }
  redirect(`/inscricao/${slug}`);
}

export async function uploadProofAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['student']);
  const enrolmentId = String(fd.get('enrolment') ?? '');
  const e = await q1<any>("SELECT e.*, c.title, c.slug FROM enrolments e JOIN courses c ON c.id=e.course_id WHERE e.id=$1 AND e.user_id=$2", [enrolmentId, u.id]);
  if (!e) return { error: 'Enrolment not found.' };
  if (!['pending_payment', 'pending_validation'].includes(e.status)) return { error: 'This enrolment no longer accepts payment proofs.' };
  const file = fd.get('proof');
  if (!(file instanceof File) || file.size === 0) return { error: 'Choose the proof of payment file (PDF or image).', fields: { reference: String(fd.get('reference') ?? '') } };
  let saved;
  try { saved = await saveUpload('payments', file); } catch (err: any) { return { error: err.message, fields: { reference: String(fd.get('reference') ?? '') } }; }
  const pay = await q1<{ id: string }>(
    "INSERT INTO payments(enrolment_id, amount_kz, reference, proof_path, proof_mime) VALUES ($1,$2,$3,$4,$5) RETURNING id",
    [e.id, e.price_kz, String(fd.get('reference') ?? '').slice(0, 80) || null, saved.path, saved.mime]);
  await q("UPDATE enrolments SET status='pending_validation' WHERE id=$1", [e.id]);
  await audit(u.id, 'payment.submit', 'payment', pay!.id, { enrolment: e.id });
  await notifyAndEmail(u, 'Proof of payment received', `We’ve received your proof of payment for ${e.title}. We’ll check it soon.`, 'payment_received',
    { amount: `${Number(e.price_kz).toLocaleString('en-GB')} Kz`, course: e.title }, `/inscricao/${e.slug}`);
  const staff = await q<{ id: string }>("SELECT id FROM users WHERE role IN ('admin','finance') AND status='active'");
  for (const s of staff) await notify(s.id, 'New payment proof to check', `${u.name} · ${e.title}`, '/admin/pagamentos');
  revalidatePath(`/inscricao/${e.slug}`);
  return { ok: 'Proof sent. You’ll get a notification when your access is activated.' };
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const name = String(fd.get('name') ?? '').trim();
  if (name.length < 2) return { fieldErrors: { name: 'Enter your name.' } };
  const sl = String(fd.get('support_lang') ?? 'pt');
  const prefs = { ...u.prefs, lowData: fd.get('lowData') === 'on', captions: fd.get('captions') === 'on', support_lang: ['pt', 'none'].includes(sl) ? sl : 'pt' };
  await q('UPDATE users SET name=$2, phone=$3, country=$4, timezone=$5, prefs=$6, updated_at=now() WHERE id=$1',
    [u.id, name.slice(0, 120), String(fd.get('phone') ?? '').slice(0, 40) || null, String(fd.get('country') ?? '').slice(0, 60) || null, String(fd.get('timezone') ?? 'Africa/Luanda').slice(0, 60), JSON.stringify(prefs)]);
  await audit(u.id, 'user.update_profile', 'user', u.id, { fields: ['name', 'phone', 'country', 'timezone', 'prefs'] });
  revalidatePath('/', 'layout');
  return { ok: 'Profile updated.' };
}

export async function markNotificationsRead() {
  const u = await requireUser();
  await q('UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL', [u.id]);
  revalidatePath('/notificacoes');
}

export async function submitAssignmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser(['student']);
  const id = String(fd.get('assignment') ?? '');
  const a = await q1<any>(`SELECT a.id, a.title, k.teacher_id FROM assignments a JOIN classes k ON k.id=a.class_id JOIN class_members m ON m.class_id=k.id AND m.user_id=$2 WHERE a.id=$1`, [id, u.id]);
  if (!a) return { error: 'Assignment not found.' };
  const text = String(fd.get('text') ?? '').trim().slice(0, 4000);
  const file = fd.get('file');
  let saved: { path: string; mime: string } | null = null;
  if (file instanceof File && file.size > 0) { try { saved = await saveUpload('submissions', file); } catch (e: any) { return { error: e.message, fields: { text } }; } }
  if (!text && !saved) return { error: 'Write your answer or attach a file.' };
  await q(`INSERT INTO submissions(assignment_id, user_id, text_answer, file_path, file_mime) VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (assignment_id, user_id) DO UPDATE SET text_answer=$3, file_path=coalesce($4, submissions.file_path), file_mime=coalesce($5, submissions.file_mime), status='submitted', created_at=now()`,
    [a.id, u.id, text || null, saved?.path ?? null, saved?.mime ?? null]);
  if (a.teacher_id) await notify(a.teacher_id, 'New assignment submitted', `${u.name} · ${a.title}`, '/professor');
  revalidatePath('/painel');
  return { ok: 'Assignment submitted.' };
}

