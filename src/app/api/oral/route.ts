import { NextResponse } from 'next/server';
import { apiUser, canAccessLesson } from '@/lib/authz';
import { q, q1 } from '@/lib/db';
import { jsonError, sameOrigin } from '@/lib/api';
import { saveAudio } from '@/lib/storage';
import { buildCards } from '@/lib/cards';
import { learningEvent } from '@/lib/audit';

// Tarefa final falada: o aluno envia a gravação; fica guardada para o professor ouvir e comentar.
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
    const u = await apiUser();
    const f = await req.formData();
    const activityId = String(f.get('activityId') ?? '');
    const cardId = String(f.get('cardId') ?? '').slice(0, 120);
    const file = f.get('file');
    if (!/^[0-9a-f-]{36}$/.test(activityId) || !(file instanceof File)) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    const a = await q1<any>("SELECT id, slug, lesson_id, content, version FROM activities WHERE id=$1 AND status='published'", [activityId]);
    if (!a) return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
    if (!(await canAccessLesson(u, a.lesson_id))) return NextResponse.json({ error: 'No access to this lesson' }, { status: 403 });
    const card = buildCards(a, {}).find((c) => c.id === cardId);
    if (!card || card.kind !== 'speak' || !card.record) return NextResponse.json({ error: 'This card does not take recordings.' }, { status: 400 });
    const saved = await saveAudio(file);
    const seconds = Number(f.get('seconds')) || null;
    const transcript = String(f.get('transcript') ?? '').slice(0, 1000) || null;
    const r = await q1<{ id: string }>(`INSERT INTO oral_recordings(user_id, lesson_id, activity_id, card_id, file_path, file_mime, seconds, transcript)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [u.id, a.lesson_id, a.id, cardId, saved.path, saved.mime, seconds, transcript]);
    // Conta como fala feita (o professor confirma a qualidade).
    await q(`INSERT INTO activity_progress(user_id, activity_id, status, state, activity_version) VALUES ($1,$2,'in_progress',jsonb_build_object('results',$3::jsonb),$4)
             ON CONFLICT (user_id, activity_id) DO UPDATE SET state = activity_progress.state || jsonb_build_object('results', coalesce(activity_progress.state->'results','{}'::jsonb) || $3::jsonb), updated_at=now()`,
      [u.id, a.id, JSON.stringify({ [cardId]: { c: null, o: 'rec', g: transcript } }), a.version]);
    await learningEvent(u.id, 'oral_recording', 'activity', a.id, { seconds });
    return NextResponse.json({ ok: true, id: r!.id });
  } catch (e) {
    return jsonError(e);
  }
}
