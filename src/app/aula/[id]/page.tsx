import { AVATAR_REFS } from '@/lib/people';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireUser, canAccessLesson } from '@/lib/authz';
import { lessonActivities, lessonContext, lessonLocked, mediaRefs, progressFor, resolveMedia, PASS_MARK } from '@/lib/content';
import Sticker from '@/components/Sticker';
import { q1 } from '@/lib/db';
import Player from '@/components/player/Player';
import { buildCards, publicCard, shuffle } from '@/lib/cards';
import { Tr } from '@/components/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return {};
  const l = await q1<{ title: string }>('SELECT title FROM lessons WHERE id=$1', [id]);
  return { title: l?.title ?? 'Lesson' };
}

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ a?: string; practice?: string }> }) {
  const { id } = await params;
  const { a, practice } = await searchParams;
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
  if (await lessonLocked(u, id)) {
    return (
      <div className="narrow card locked-card">
        <Sticker name="lock" size={72} />
        <h1>This lesson is locked</h1>
        <p><Tr en={`Finish the previous lesson with at least ${PASS_MARK}% and record its final speaking task to unlock it.`} pt={`Termina a aula anterior com pelo menos ${PASS_MARK}% e grava a tarefa final falada para a desbloquear.`} block /></p>
        <Link className="btn orange big" href="/painel">Back to dashboard</Link>
      </div>
    );
  }
  const lesson = await lessonContext(id);
  const acts = await lessonActivities(id);
  const pr = await progressFor(u.id, id);
  const refs = [...new Set([...acts.flatMap((x) => mediaRefs(x.content)), ...AVATAR_REFS])];
  const media = await resolveMedia(refs, u.id, !!u.prefs?.lowData);
  const lastSlug = pr.last ? acts.find((x) => x.id === pr.last)?.slug ?? null : null;
  const next = await q1<{ id: string; title: string }>(
    `SELECT l.id, l.title FROM lessons l WHERE l.unit_id=$1 AND l.position > $2 AND l.status = ANY($3::text[]) ORDER BY l.position LIMIT 1`,
    [lesson.unit_id, lesson.position, u.role === 'student' && !u.prefs?.pilot ? ['published'] : ['published', 'review']]);
  const brand = (await q1<{ value: any }>("SELECT value FROM settings WHERE key='brand'"))?.value;
  let activities = acts.map((x) => ({ id: x.id, slug: x.slug, type: x.type, title: x.title, stage: x.stage, instructions_en: x.instructions_en, instructions_pt: x.instructions_pt, required: x.required, scored: x.scored, block: (x.content as any).block ?? null, cards: buildCards(x, media).map(publicCard) }));
  // «Practise my mistakes»: só os cartões errados (e ainda não corrigidos), com as opções baralhadas de novo.
  const isPractice = practice === '1';
  if (isPractice) {
    const seed = String(Date.now());
    activities = activities.filter((x) => x.required).map((x) => {
      const st: any = pr.map[x.id]?.state ?? {};
      const said = (v: any) => v?.o === true || v?.o === 'rec';
      // Erros por corrigir e frases que o aluno ainda não disse em voz alta.
      const wrong = x.cards.filter((c) => (c.kind === 'speak' ? !said(st.results?.[c.id]) && !said(st.retry?.[c.id]) : st.results?.[c.id]?.c === false && st.retry?.[c.id]?.c !== true))
        .map((c) => ({ ...c, options: c.options && !c.multi ? shuffle(c.options, c.id + seed) : c.options }));
      return { ...x, cards: wrong };
    }).filter((x) => x.cards.length);
  }
  return (
    <Player
      lesson={{ id, code: lesson.code, title: lesson.title, kind: lesson.kind, status: lesson.status, course_title: `${lesson.course_title} ${lesson.level}`, unit_title: lesson.unit_title, review_note: lesson.review_note }}
      activities={activities}
      practice={isPractice}
      grammar={acts.filter((x) => (x.content as any).type === 'grammar').flatMap((x) => { const c = x.content as any; const out: { title?: string; rows: string[] }[] = [];
        if (c.table) out.push({ title: x.title, rows: c.table.rows.map((r: string[]) => r.join('  ·  ')) });
        (c.panels ?? []).forEach((pn: any) => out.push({ title: pn.title, rows: pn.rows }));
        return out; })}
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
