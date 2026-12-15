import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireUser, canAccessLesson } from '@/lib/authz';
import { lessonActivities, lessonContext, mediaRefs, progressFor, resolveMedia } from '@/lib/content';
import { q1 } from '@/lib/db';
import Player from '@/components/player/Player';
import { buildCards, publicCard } from '@/lib/cards';
import { Tr } from '@/components/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return {};
  const l = await q1<{ title: string }>('SELECT title FROM lessons WHERE id=$1', [id]);
  return { title: l?.title ?? 'Lesson' };
}

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ a?: string }> }) {
  const { id } = await params;
  const { a } = await searchParams;
  const u = await requireUser();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  if (!(await canAccessLesson(u, id))) {
    return (
      <div className="narrow card">
        <h1>No access to this lesson</h1>
        <p><Tr en="This lesson is only available to students with an active enrolment (or it has not been published yet)." block /></p>
        <Link className="btn" href="/cursos">See courses and enrol</Link>
      </div>
    );
  }
  const lesson = await lessonContext(id);
  const acts = await lessonActivities(id);
  const pr = await progressFor(u.id, id);
  const refs = [...new Set(acts.flatMap((x) => mediaRefs(x.content)))];
  const media = await resolveMedia(refs, u.id, !!u.prefs?.lowData);
  const lastSlug = pr.last ? acts.find((x) => x.id === pr.last)?.slug ?? null : null;
  const next = await q1<{ id: string; title: string }>(
    `SELECT l.id, l.title FROM lessons l WHERE l.unit_id=$1 AND l.position > $2 AND l.status = ANY($3::text[]) ORDER BY l.position LIMIT 1`,
    [lesson.unit_id, lesson.position, u.role === 'student' && !u.prefs?.pilot ? ['published'] : ['published', 'review']]);
  const brand = (await q1<{ value: any }>("SELECT value FROM settings WHERE key='brand'"))?.value;
  return (
    <Player
      lesson={{ id, code: lesson.code, title: lesson.title, kind: lesson.kind, status: lesson.status, course_title: `${lesson.course_title} ${lesson.level}`, unit_title: lesson.unit_title, review_note: lesson.review_note }}
      activities={acts.map((x) => ({ id: x.id, slug: x.slug, type: x.type, title: x.title, stage: x.stage, instructions_en: x.instructions_en, instructions_pt: x.instructions_pt, required: x.required, scored: x.scored, cards: buildCards(x, media).map(publicCard) }))}
      media={media}
      progress={pr.map}
      startSlug={a ?? lastSlug}
      lowData={!!u.prefs?.lowData}
      preview={lesson.status !== 'published'}
      next={next}
      brand={brand}
    />
  );
}
