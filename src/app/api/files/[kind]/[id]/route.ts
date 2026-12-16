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
    const o = await q1<{ data: Buffer | null; file_mime: string; owner: string }>('SELECT data, file_mime, user_id AS owner FROM oral_recordings WHERE id=$1', [id]);
    if (!o?.data) return new Response('Not found', { status: 404 });
    const ok = o.owner === u.id || u.role === 'admin' || u.role === 'coordinator' || (u.role === 'teacher' && (await teacherHasStudent(u.id, o.owner)));
    if (!ok) return new Response('No access', { status: 403 });
    // Pedidos Range (Safari/iPhone precisam deles para tocar áudio).
    const size = o.data.length; const base = { 'Content-Type': o.file_mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' };
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') ?? '');
    if (m) {
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2] || 0)); const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      return new Response(new Uint8Array(o.data.subarray(start, end + 1)), { status: 206, headers: { ...base, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
    }
    return new Response(new Uint8Array(o.data), { status: 200, headers: { ...base, 'Content-Length': String(size) } });
  }
  return new Response('Not found', { status: 404 });
}
