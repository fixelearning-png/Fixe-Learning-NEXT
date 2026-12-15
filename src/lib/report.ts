import 'server-only';
// Resultados de um aluno numa sessão: percentagem por exercício, total e cada resposta (com a resposta certa).
// Usado no PDF da aula, na lista «My mistakes» e no painel.
import { q, q1 } from './db';
import { buildCards, checkCard, type Card } from './cards';
import { lessonActivities, mediaRefs, resolveMedia } from './content';

export type ReportItem = { question: string; given: string; correct: boolean | null; expected: string };
export type ReportActivity = { slug: string; title: string; required: boolean; done: boolean; started: boolean; pct: number | null; correct: number; total: number; items: ReportItem[] };
export type LessonReport = {
  lesson: { id: string; code: string; title: string; course: string };
  student: { name: string; email: string };
  activities: ReportActivity[];
  correct: number; total: number; pct: number; completedAt: string | null; activitiesDone: number; activitiesRequired: number;
};

export const gradable = (c: Card) => c.kind === 'choice' || (c.kind === 'type' && !c.free);

/** Texto da pergunta de um cartão (para o relatório). */
export function questionOf(c: Card): string {
  if (c.gap) return `${c.prompt ? c.prompt + ': ' : ''}${c.gap.before} ____ ${c.gap.after}`.trim();
  const ctx = c.bubbles?.length ? c.bubbles[c.bubbles.length - 1] : null;
  const parts = [ctx ? `${ctx.s ? ctx.s + ': ' : ''}${ctx.t}` : '', c.big ?? '', c.prompt ?? '', c.input?.label && !c.prompt && !ctx ? c.input.label : ''].filter(Boolean);
  return parts.join(' — ') || c.image?.split('/').pop()?.replace(/_/g, ' ') || 'Question';
}
const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v));

export async function lessonReport(userId: string, lessonId: string): Promise<LessonReport | null> {
  const l = await q1<any>(`SELECT l.id, l.code, l.title, c.title || ' ' || c.level AS course FROM lessons l JOIN units un ON un.id=l.unit_id JOIN courses c ON c.id=un.course_id WHERE l.id=$1`, [lessonId]);
  if (!l) return null;
  const u = await q1<any>('SELECT name, email FROM users WHERE id=$1', [userId]);
  const acts = await lessonActivities(lessonId);
  const media = await resolveMedia([...new Set(acts.flatMap((a) => mediaRefs(a.content)))]);
  const prog = await q<any>(`SELECT p.activity_id, p.status, p.state FROM activity_progress p JOIN activities a ON a.id=p.activity_id WHERE p.user_id=$1 AND a.lesson_id=$2`, [userId, lessonId]);
  const lp = await q1<any>('SELECT completed_at FROM lesson_progress WHERE user_id=$1 AND lesson_id=$2', [userId, lessonId]);
  const pm = new Map(prog.map((p) => [p.activity_id, p]));
  let correct = 0, total = 0;
  const activities: ReportActivity[] = acts.map((a) => {
    const p = pm.get(a.id);
    const results: Record<string, { c: boolean | null; g: unknown }> = p?.state?.results ?? {};
    const cards = buildCards(a, media);
    const items: ReportItem[] = [];
    let ac = 0, at = 0;
    for (const c of cards) {
      const r = results[c.id];
      if (!gradable(c) && !(c.kind === 'type' && r)) continue;
      if (gradable(c)) at++;
      if (!r) { if (gradable(c)) items.push({ question: questionOf(c), given: '', correct: null, expected: show(checkCard(c, '').expected).replace(/_+\.?|…\.?/g, '(your name)') }); continue; }
      const chk = checkCard(c, r.g);
      if (r.c) ac++;
      items.push({ question: questionOf(c), given: show(r.g), correct: r.c, expected: show(chk.fixed ?? chk.expected).replace(/_+\.?|…\.?/g, '(your name)') });
    }
    if (a.required) { correct += ac; total += at; }
    const started = Object.keys(results).length > 0 || p?.status === 'completed';
    const answered = items.filter((i) => i.correct !== null).length;
    return { slug: a.slug, title: a.title, required: a.required, done: p?.status === 'completed', started, pct: !started ? null : at ? Math.round((ac / at) * 100) : answered ? null : 100,
      correct: ac, total: at, items: started ? items : [] };
  });
  const req = activities.filter((a) => a.required);
  return {
    lesson: { id: l.id, code: l.code, title: l.title, course: l.course },
    student: { name: u?.name ?? '', email: u?.email ?? '' },
    activities, correct, total, pct: total ? Math.round((correct / total) * 100) : 0,
    completedAt: lp?.completed_at ?? null, activitiesDone: req.filter((a) => a.done).length, activitiesRequired: req.length,
  };
}
