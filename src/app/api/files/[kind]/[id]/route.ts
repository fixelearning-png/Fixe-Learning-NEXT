import { getCurrentUser } from '@/lib/auth';
import { teacherHasStudent } from '@/lib/authz';
import { q1 } from '@/lib/db';
import { serveFile } from '@/lib/serve-file';

// Comprovativos e trabalhos enviados: armazenamento privado com verificação de dono/papel.
export async function GET(req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  const u = await getCurrentUser();
  if (!u) return new Response('Sign-in required', { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  if (kind === 'payments') {
    const p = await q1<{ proof_path: string; proof_mime: string; owner: string }>(
      'SELECT p.proof_path, p.proof_mime, e.user_id AS owner FROM payments p JOIN enrolments e ON e.id = p.enrolment_id WHERE p.id=$1', [id]);
    if (!p?.proof_path) return new Response('Not found', { status: 404 });
    const ok = p.owner === u.id || u.role === 'admin' || u.role === 'finance';
    if (!ok) return new Response('No access', { status: 403 });
    return serveFile(req, p.proof_path, p.proof_mime);
  }
  if (kind === 'submissions') {
    const s = await q1<{ file_path: string; file_mime: string; owner: string }>('SELECT file_path, file_mime, user_id AS owner FROM submissions WHERE id=$1', [id]);
    if (!s?.file_path) return new Response('Not found', { status: 404 });
    const ok = s.owner === u.id || u.role === 'admin' || u.role === 'coordinator' || (u.role === 'teacher' && (await teacherHasStudent(u.id, s.owner)));
    if (!ok) return new Response('No access', { status: 403 });
    return serveFile(req, s.file_path, s.file_mime);
  }
  if (kind === 'oral') {
    const o = await q1<{ file_path: string; file_mime: string; owner: string }>('SELECT file_path, file_mime, user_id AS owner FROM oral_recordings WHERE id=$1', [id]);
    if (!o) return new Response('Not found', { status: 404 });
    const ok = o.owner === u.id || u.role === 'admin' || u.role === 'coordinator' || (u.role === 'teacher' && (await teacherHasStudent(u.id, o.owner)));
    if (!ok) return new Response('No access', { status: 403 });
    return serveFile(req, o.file_path, o.file_mime);
  }
  return new Response('Not found', { status: 404 });
}
