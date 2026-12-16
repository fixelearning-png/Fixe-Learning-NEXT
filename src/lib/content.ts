import 'server-only';
import { q, q1 } from './db';
import type { User } from './auth';
import { visibleStatuses } from './authz';
import { stripAnswers } from './grading';
import type { ActivityContent } from './content-types';

export type MediaInfo = {
  id: string; kind: string; url: string; low?: string; captions?: string; poster?: string;
  cues?: { start: number; end: number; text: string }[]; transcript?: string; duration?: number; alt?: string; position?: number;
};

export type ActivityView = {
  id: string; slug: string; position: number; type: string; title: string; stage: string; instructions_pt: string; instructions_en: string;
  required: boolean; scored: boolean; version: number; source_slides: string | null; content: ActivityContent;
};
export type ProgressView = { status: 'in_progress' | 'completed'; score: number | null; max_score: number | null; attempts: number; state: any };

/** Recolhe todas as referências a media de um conteúdo. */
export function mediaRefs(content: unknown): string[] {
  const out = new Set<string>();
  const walk = (o: any) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (o && typeof o === 'object') {
      for (const [k, v] of Object.entries(o)) {
        if ((k === 'image' || k === 'flag') && typeof v === 'string') out.add(`img:${v}`);
        else if (k === 'audio' && typeof v === 'string') out.add(`audio:${v}`);
        else if (k === 'video' && typeof v === 'string') out.add(`video:${v}`);
        else if (k === 'pics' && Array.isArray(v)) v.forEach((x) => typeof x === 'string' && out.add(`img:${x}`));
        else if (k === 'optionImages' && v && typeof v === 'object') Object.values(v).forEach((x) => typeof x === 'string' && out.add(`img:${x}`));
        else walk(v);
      }
    }
  };
  walk(content);
  return [...out];
}

export async function resolveMedia(keys: string[], userId?: string, low = false): Promise<Record<string, MediaInfo>> {
  if (!keys.length) return {};
  const rows = await q<any>(
    `SELECT m.id, m.key, m.kind, m.captions_path, m.poster_path, m.storage_path_low, m.cues, m.transcript, m.duration_s, m.alt_text,
            mp.position_s
       FROM media m LEFT JOIN media_progress mp ON mp.media_id = m.id AND mp.user_id = $2
      WHERE m.key = ANY($1::text[])`, [keys, userId ?? null]);
  const map: Record<string, MediaInfo> = {};
  for (const r of rows) {
    const base = `/api/media/${r.id}`;
    map[r.key] = {
      id: r.id, kind: r.kind,
      url: low && r.storage_path_low ? `${base}?v=low` : base,
      low: r.storage_path_low ? `${base}?v=low` : undefined,
      captions: r.captions_path ? `${base}?t=captions` : undefined,
      poster: r.poster_path ? `${base}?t=poster` : undefined,
      cues: r.cues ?? undefined, transcript: r.transcript ?? undefined,
      duration: r.duration_s ? Number(r.duration_s) : undefined, alt: r.alt_text ?? undefined,
      position: r.position_s ? Number(r.position_s) : undefined,
    };
  }
  return map;
}

export async function lessonContext(lessonId: string) {
  return q1<any>(
    `SELECT l.*, un.title AS unit_title, un.id AS unit_id, c.title AS course_title, c.slug AS course_slug, c.level, p.title_en AS programme, p.title_pt AS programme_pt
       FROM lessons l JOIN units un ON un.id = l.unit_id JOIN courses c ON c.id = un.course_id JOIN programmes p ON p.id = c.programme_id
      WHERE l.id = $1`, [lessonId]);
}

export async function lessonActivities(lessonId: string, includeDraft = false): Promise<ActivityView[]> {
  return q<ActivityView>(
    `SELECT id, slug, position, type, title, stage, instructions_pt, instructions_en, required, scored, version, source_slides, content
       FROM activities WHERE lesson_id = $1 AND status = ANY($2::text[]) ORDER BY position`,
    [lessonId, includeDraft ? ['published', 'draft'] : ['published']]);
}

export async function progressFor(userId: string, lessonId: string) {
  const rows = await q<any>(
    `SELECT p.activity_id, p.status, p.score, p.max_score, p.attempts, p.state
       FROM activity_progress p JOIN activities a ON a.id = p.activity_id WHERE p.user_id=$1 AND a.lesson_id=$2`, [userId, lessonId]);
  const map: Record<string, ProgressView> = {};
  for (const r of rows) map[r.activity_id] = { status: r.status, score: r.score === null ? null : Number(r.score), max_score: r.max_score === null ? null : Number(r.max_score), attempts: r.attempts, state: r.state };
  const lp = await q1<{ last_activity_id: string | null; completed_at: string | null }>('SELECT last_activity_id, completed_at FROM lesson_progress WHERE user_id=$1 AND lesson_id=$2', [userId, lessonId]);
  return { map, last: lp?.last_activity_id ?? null, completedAt: lp?.completed_at ?? null };
}

/** Conteúdo pronto para o navegador: sem respostas nas actividades pontuadas ainda não submetidas. */
export function clientActivities(acts: ActivityView[], progress: Record<string, ProgressView>) {
  return acts.map((a) => {
    const p = progress[a.id];
    const submitted = a.scored && p && p.attempts > 0;
    return { ...a, content: submitted ? a.content : stripAnswers(a.content) };
  });
}

/** Cursos e unidades com aulas visíveis para o utilizador e respectivo progresso. */
/** Nota mínima para desbloquear a aula seguinte. */
export const PASS_MARK = 70;

/** A aula está bloqueada para este aluno? (percurso sequencial com 70%) */
export async function lessonLocked(user: User, lessonId: string): Promise<boolean> {
  if (user.role !== 'student') return false;
  const c = await q1<{ slug: string }>('SELECT c.slug FROM lessons l JOIN units un ON un.id=l.unit_id JOIN courses c ON c.id=un.course_id WHERE l.id=$1', [lessonId]);
  if (!c) return false;
  const o = await courseOutline(user, c.slug);
  return !!o?.lessons.find((l: any) => l.id === lessonId)?.locked;
}

export async function courseOutline(user: User, courseSlug: string) {
  const course = await q1<any>('SELECT c.*, p.title_en AS programme, p.title_pt AS programme_pt FROM courses c JOIN programmes p ON p.id=c.programme_id WHERE c.slug=$1', [courseSlug]);
  if (!course) return null;
  const statuses = visibleStatuses(user);
  const lessons = await q<any>(
    `SELECT l.id, l.slug, l.code, l.title, l.kind, l.summary_pt, l.summary_en, l.status, l.position, un.title AS unit_title, un.position AS unit_pos,
            (SELECT count(*) FROM activities a WHERE a.lesson_id=l.id AND a.required AND a.status='published')::int AS required_total,
            (SELECT count(*) FROM activity_progress p JOIN activities a ON a.id=p.activity_id WHERE a.lesson_id=l.id AND a.required AND p.user_id=$2 AND p.status='completed')::int AS required_done,
            (SELECT completed_at FROM lesson_progress lp WHERE lp.lesson_id=l.id AND lp.user_id=$2) AS completed_at,
            (SELECT updated_at FROM lesson_progress lp WHERE lp.lesson_id=l.id AND lp.user_id=$2) AS last_seen,
            (SELECT round(100.0 * count(*) FILTER (WHERE r.value->>'c' = 'true') / nullif(count(*) FILTER (WHERE r.value->>'c' IN ('true','false')), 0))
               FROM activity_progress p JOIN activities a ON a.id=p.activity_id AND a.required, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r
              WHERE a.lesson_id=l.id AND p.user_id=$2)::int AS score,
            (SELECT round(100.0 * count(*) FILTER (WHERE r.value->>'c' = 'true' OR p.state->'retry'->r.key->>'c' = 'true') / nullif(count(*) FILTER (WHERE r.value->>'c' IN ('true','false')), 0))
               FROM activity_progress p JOIN activities a ON a.id=p.activity_id AND a.required, jsonb_each(coalesce(p.state->'results','{}'::jsonb)) r
              WHERE a.lesson_id=l.id AND p.user_id=$2)::int AS unlock_score,
            EXISTS (SELECT 1 FROM lesson_unlocks x WHERE x.lesson_id=l.id AND x.user_id=$2) AS manual_unlock,
            (SELECT count(*) FROM activities a WHERE a.lesson_id=l.id AND a.required AND a.status='published' AND a.type='oral' AND a.content->'steps' @> '[{"step":"final"}]')::int AS oral_final_total,
            (SELECT count(DISTINCT r.activity_id) FROM oral_recordings r WHERE r.lesson_id=l.id AND r.user_id=$2)::int AS oral_final_done
       FROM lessons l JOIN units un ON un.id=l.unit_id
      WHERE un.course_id=$1 AND l.status = ANY($3::text[]) ORDER BY un.position, l.position`, [course.id, user.id, statuses]);
  // Percurso sequencial: a aula seguinte abre quando a anterior está concluída com pelo menos PASS_MARK %
  // (contam as correcções feitas em «Practise my mistakes») e com a tarefa final falada gravada, ou quando o professor a desbloqueia.
  let open = true;
  for (const l of lessons) {
    l.complete = l.required_total > 0 && l.required_done >= l.required_total;
    // Com tarefa final falada, a aula seguinte só abre depois de a gravar (o professor pode desbloquear).
    l.oral_ok = l.oral_final_done >= l.oral_final_total;
    l.passed = l.complete && (l.unlock_score ?? 100) >= PASS_MARK && l.oral_ok;
    l.locked = user.role === 'student' && !open && !l.manual_unlock;
    open = !!l.passed;
  }
  return { course, lessons };
}
