// Autorização no servidor (RBAC + âmbito). Esconder botões na interface NÃO substitui estas verificações.
import 'server-only';
import { redirect, notFound } from 'next/navigation';
import { getCurrentUser, type Role, type User } from './auth';
import { q1 } from './db';

export class Forbidden extends Error { status = 403; }

export const isStaff = (u: User) => u.role === 'admin' || u.role === 'coordinator';
export const canEditContent = (u: User) => u.role === 'admin' || u.role === 'coordinator';
export const canValidatePayments = (u: User) => u.role === 'admin' || u.role === 'finance';
export const canSeeAllReports = (u: User) => u.role === 'admin' || u.role === 'coordinator' || u.role === 'finance';

/** Páginas: exige sessão (e papel). Redirecciona para o login ou devolve 404 para não revelar a existência do recurso. */
export async function requireUser(roles?: Role[]): Promise<User> {
  const u = await getCurrentUser();
  if (!u) redirect('/entrar');
  if (roles && !roles.includes(u.role)) notFound();
  return u;
}

/** APIs: igual mas lança erro em vez de redireccionar. */
export async function apiUser(roles?: Role[]): Promise<User> {
  const u = await getCurrentUser();
  if (!u) throw Object.assign(new Error('Sessão inválida'), { status: 401 });
  if (roles && !roles.includes(u.role)) throw new Forbidden('Sem permissão');
  return u;
}

/** Estado visível de uma aula para um utilizador. Estudantes vêem 'published'; testers-piloto também vêem 'review'. */
export function visibleStatuses(u: User): string[] {
  if (u.role === 'student') return u.prefs?.pilot ? ['published', 'review'] : ['published'];
  return ['published', 'review', 'draft'];
}

/** Pode este utilizador estudar/ver a aula? */
export async function canAccessLesson(u: User, lessonId: string): Promise<boolean> {
  if (u.role === 'admin' || u.role === 'coordinator') return true;
  const row = await q1<{ ok: boolean }>(
    `SELECT true AS ok
       FROM lessons l JOIN units un ON un.id = l.unit_id JOIN courses c ON c.id = un.course_id
      WHERE l.id = $1 AND l.status = ANY($3::text[]) AND (l.available_from IS NULL OR l.available_from <= now())
        AND (
          ($4 = 'student' AND EXISTS (SELECT 1 FROM enrolments e WHERE e.course_id = c.id AND e.user_id = $2 AND e.status IN ('active','completed')))
          OR ($4 = 'teacher' AND EXISTS (SELECT 1 FROM classes k WHERE k.course_id = c.id AND k.teacher_id = $2))
        )`,
    [lessonId, u.id, visibleStatuses(u), u.role],
  );
  return !!row?.ok;
}

/** Professor só vê estudantes das turmas que lhe estão atribuídas. */
export async function teacherHasStudent(teacherId: string, studentId: string) {
  const r = await q1(
    `SELECT 1 FROM class_members m JOIN classes k ON k.id = m.class_id WHERE k.teacher_id = $1 AND m.user_id = $2 LIMIT 1`,
    [teacherId, studentId],
  );
  return !!r;
}
export async function teacherHasClass(teacherId: string, classId: string) {
  return !!(await q1('SELECT 1 FROM classes WHERE id=$1 AND teacher_id=$2', [classId, teacherId]));
}
export async function canManageClass(u: User, classId: string) {
  if (u.role === 'admin' || u.role === 'coordinator') return true;
  if (u.role === 'teacher') return teacherHasClass(u.id, classId);
  return false;
}
