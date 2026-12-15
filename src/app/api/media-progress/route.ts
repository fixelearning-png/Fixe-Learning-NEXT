import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, canAccessLesson } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { jsonError, sameOrigin } from '@/lib/api';
import { learningEvent } from '@/lib/audit';

const body = z.object({ mediaId: z.string().uuid(), position: z.number().min(0).max(36000), duration: z.number().min(0).max(36000).optional(), event: z.enum(['progress', 'start', 'end', 'pause']).default('progress') });

// Guarda a posição do vídeo/áudio (retoma no mesmo ponto, noutro dispositivo também) e métricas de início/conclusão/saída.
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return NextResponse.json({ error: 'Origem inválida' }, { status: 403 });
    const u = await apiUser();
    const b = body.parse(await req.json());
    const m = await q1<{ lesson_id: string }>('SELECT lesson_id FROM media WHERE id=$1', [b.mediaId]);
    if (!m || !(await canAccessLesson(u, m.lesson_id))) return NextResponse.json({ error: 'Sem acesso' }, { status: 403 });
    const completed = b.event === 'end' || (b.duration ? b.position / b.duration > 0.95 : false);
    await q(`INSERT INTO media_progress(user_id, media_id, position_s, duration_s, completed) VALUES ($1,$2,$3,$4,$5)
             ON CONFLICT (user_id, media_id) DO UPDATE SET position_s=$3, duration_s=coalesce($4, media_progress.duration_s), completed=media_progress.completed OR $5, updated_at=now()`,
      [u.id, b.mediaId, completed ? 0 : b.position, b.duration ?? null, completed]);
    if (b.event !== 'progress') await learningEvent(u.id, `media_${b.event}`, 'media', b.mediaId, { position: b.position });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: 'Pedido inválido' }, { status: 400 });
    return jsonError(e);
  }
}
