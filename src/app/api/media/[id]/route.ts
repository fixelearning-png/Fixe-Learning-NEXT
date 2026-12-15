import { getCurrentUser } from '@/lib/auth';
import { canAccessLesson } from '@/lib/authz';
import { q1 } from '@/lib/db';
import { serveFile } from '@/lib/serve-file';

// Media de curso: só para quem tem acesso à aula a que o ficheiro pertence. Nunca há ligação pública directa.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const u = await getCurrentUser();
  if (!u) return new Response('Sessão necessária', { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Não encontrado', { status: 404 });
  const m = await q1<{ storage_path: string; storage_path_low: string | null; captions_path: string | null; poster_path: string | null; mime: string; lesson_id: string | null }>(
    'SELECT storage_path, storage_path_low, captions_path, poster_path, mime, lesson_id FROM media WHERE id = $1', [id]);
  if (!m) return new Response('Não encontrado', { status: 404 });
  if (!m.lesson_id || !(await canAccessLesson(u, m.lesson_id))) return new Response('Sem acesso', { status: 403 });
  const url = new URL(req.url);
  const variant = url.searchParams.get('v');
  const t = url.searchParams.get('t');
  let rel = m.storage_path, mime: string | undefined = m.mime;
  if (t === 'captions' && m.captions_path) { rel = m.captions_path; mime = 'text/vtt; charset=utf-8'; }
  else if (t === 'poster' && m.poster_path) { rel = m.poster_path; mime = 'image/webp'; }
  else if (variant === 'low' && m.storage_path_low) rel = m.storage_path_low;
  return serveFile(req, `media/unit1/${rel}`, mime);
}
