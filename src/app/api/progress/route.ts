import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, canAccessLesson } from '@/lib/authz';
import { q, q1, tx } from '@/lib/db';
import { grade } from '@/lib/grading';
import { jsonError, sameOrigin } from '@/lib/api';
import { learningEvent } from '@/lib/audit';
import { notifyAndEmail } from '@/lib/notify';
import { buildCards, checkCard } from '@/lib/cards';
import { mediaRefs, resolveMedia } from '@/lib/content';

const body = z.object({
  activityId: z.string().uuid(),
  action: z.enum(['visit', 'save', 'complete', 'submit', 'check']),
  cardId: z.string().max(120).optional(),
  answer: z.any().optional(),
  practice: z.boolean().optional(),
  state: z.record(z.any()).optional(),
  answers: z.record(z.any()).optional(),
});

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
    const u = await apiUser();
    const b = body.parse(await req.json());
    if (b.state && JSON.stringify(b.state).length > 20000) return NextResponse.json({ error: 'State too large' }, { status: 413 });
    const a = await q1<any>('SELECT id, slug, lesson_id, type, scored, required, content, version FROM activities WHERE id=$1 AND status=\'published\'', [b.activityId]);
    if (!a) return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
    if (!(await canAccessLesson(u, a.lesson_id))) return NextResponse.json({ error: 'No access to this lesson' }, { status: 403 });

    const upsert = (status: string | null, state: object | null) =>
      q(`INSERT INTO activity_progress(user_id, activity_id, status, state, activity_version) VALUES ($1,$2,coalesce($3,'in_progress'),coalesce($4,'{}'::jsonb),$5)
         ON CONFLICT (user_id, activity_id) DO UPDATE SET
           status = CASE WHEN activity_progress.status='completed' THEN 'completed' ELSE coalesce($3, activity_progress.status) END,
           state = CASE WHEN $4::jsonb IS NULL THEN activity_progress.state ELSE activity_progress.state || $4::jsonb END,
           first_completed_at = CASE WHEN $3='completed' AND activity_progress.first_completed_at IS NULL THEN now() ELSE activity_progress.first_completed_at END,
           updated_at = now()`, [u.id, a.id, status, state ? JSON.stringify(state) : null, a.version]);

    let result: any = { ok: true };
    if (b.action === 'check') {
      // Verificação de uma resposta (um cartão): a resposta certa só sai do servidor depois da tentativa.
      const media = await resolveMedia(mediaRefs(a.content), u.id);
      const card = buildCards(a, media).find((c) => c.id === b.cardId);
      if (!card) return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
      const r = checkCard(card, b.answer);
      // Guarda a resposta deste cartão (percentagem por actividade, lista de erros e PDF da aula).
      const graded = !(card.kind === 'type' && card.free);
      // Fala: não entra na nota de leitura/escrita (c = null); fica em «o» (percebido / tentou / gravou / não falou).
      const given = card.kind === 'speak' ? (Array.isArray(b.answer?.alts) ? String(b.answer.alts[0] ?? '').slice(0, 300) : b.answer) : typeof b.answer === 'string' ? b.answer.slice(0, 300) : b.answer;
      const rec = JSON.stringify({ [card.id]: card.kind === 'speak' ? { c: null, o: r.oral ?? null, g: given } : { c: graded ? r.correct : null, g: given } });
      // «Practise my mistakes»: as correcções ficam em state.retry (a nota da 1.ª tentativa mantém-se para o professor e o PDF).
      const field = b.practice ? 'retry' : 'results';
      await q(`INSERT INTO activity_progress(user_id, activity_id, status, state, activity_version) VALUES ($1,$2,'in_progress',jsonb_build_object($5::text,$3::jsonb),$4)
               ON CONFLICT (user_id, activity_id) DO UPDATE SET state = activity_progress.state || jsonb_build_object($5::text, coalesce(activity_progress.state->$5,'{}'::jsonb) || $3::jsonb), updated_at=now()`,
        [u.id, a.id, rec, a.version, field]);
      // graded: o cliente usa exactamente a mesma regra do servidor para a percentagem do bloco.
      return NextResponse.json({ ...r, graded: card.kind !== 'speak' && graded });
    }
    if (b.action === 'visit') {
      await upsert(null, null);
      await q(`INSERT INTO lesson_progress(user_id, lesson_id, last_activity_id) VALUES ($1,$2,$3)
               ON CONFLICT (user_id, lesson_id) DO UPDATE SET last_activity_id=$3, updated_at=now()`, [u.id, a.lesson_id, a.id]);
      await learningEvent(u.id, 'activity_view', 'activity', a.id);
    } else if (b.action === 'save') {
      await upsert(null, b.state ?? {});
    } else if (b.action === 'complete') {
      if (a.scored) return NextResponse.json({ error: 'This activity is completed when you submit your answers.' }, { status: 400 });
      await upsert('completed', b.state ?? null);
      await learningEvent(u.id, 'activity_complete', 'activity', a.id);
    } else if (b.action === 'submit') {
      const g = grade(a.content, b.answers ?? {});
      if (!g) return NextResponse.json({ error: 'This activity has no automatic marking.' }, { status: 400 });
      await tx(async (c) => {
        await c.query('INSERT INTO attempts(user_id, activity_id, activity_version, answers, score, max_score) VALUES ($1,$2,$3,$4,$5,$6)', [u.id, a.id, a.version, JSON.stringify(b.answers ?? {}), g.score, g.max]);
        await c.query(`INSERT INTO activity_progress(user_id, activity_id, status, score, max_score, attempts, state, activity_version, first_completed_at)
                       VALUES ($1,$2,'completed',$3,$4,1,$5,$6,now())
                       ON CONFLICT (user_id, activity_id) DO UPDATE SET status='completed', score=$3, max_score=$4, attempts=activity_progress.attempts+1,
                         state = activity_progress.state || $5::jsonb, first_completed_at=coalesce(activity_progress.first_completed_at, now()), updated_at=now()`,
          [u.id, a.id, g.score, g.max, JSON.stringify({ answers: b.answers ?? {}, ...(b.state ?? {}) }), a.version]);
      });
      await learningEvent(u.id, 'exercise_attempt', 'activity', a.id, { score: g.score, max: g.max });
      result = { ok: true, score: g.score, max: g.max, items: g.items, content: a.content };
    }

    // Conclusão da aula: todas as actividades obrigatórias concluídas.
    if (b.action === 'complete' || b.action === 'submit') {
      const left = await q1<{ n: number }>(
        `SELECT count(*)::int n FROM activities x WHERE x.lesson_id=$1 AND x.required AND x.status='published'
           AND NOT EXISTS (SELECT 1 FROM activity_progress p WHERE p.activity_id=x.id AND p.user_id=$2 AND p.status='completed')`, [a.lesson_id, u.id]);
      if (left && left.n === 0) {
        const done = await q1<any>(`UPDATE lesson_progress SET completed_at=now() WHERE user_id=$1 AND lesson_id=$2 AND completed_at IS NULL RETURNING lesson_id`, [u.id, a.lesson_id]);
        if (done) {
          const l = await q1<any>('SELECT title FROM lessons WHERE id=$1', [a.lesson_id]);
          await learningEvent(u.id, 'lesson_complete', 'lesson', a.lesson_id);
          await notifyAndEmail(u, `You completed “${l.title}”`, 'Well done! All required activities are complete.', 'lesson_completed', { lesson: l.title, link: `${process.env.APP_URL ?? ''}/painel` }, '/painel');
          result.lessonCompleted = true;
        }
      }
      result.requiredLeft = left?.n ?? null;
    }
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    return jsonError(e);
  }
}
