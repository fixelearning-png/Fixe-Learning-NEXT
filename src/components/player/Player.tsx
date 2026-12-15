'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MediaInfo, ProgressView } from '@/lib/content';
import { Tr, useT } from '@/components/i18n';
import { AudioProvider } from './media';
import { REGISTRY, type Api, type SubmitResult } from './activities';

type Act = { id: string; slug: string; type: string; title: string; stage: string; instructions_pt: string; instructions_en: string; required: boolean; scored: boolean; source_slides: string | null; content: any };
type Props = {
  lesson: { id: string; code: string; title: string; kind: string; status: string; course_title: string; unit_title: string; review_note: string | null };
  activities: Act[];
  media: Record<string, MediaInfo>;
  progress: Record<string, ProgressView>;
  startSlug: string | null;
  lowData: boolean;
  preview: boolean;
  next: { id: string; title: string } | null;
  brand: { site: string; email: string; phones: string[]; whatsapp: string };
};

const STAGE: Record<string, string> = { objectives: 'Goals', context: 'Context', comprehension: 'Comprehension', model: 'Model', practice: 'Practice', review: 'Review', extension: 'Optional extension' };

async function post(body: object) {
  const r = await fetch('/api/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? 'No connection. Your changes will be sent again.');
  return j;
}
// Fila simples para ligações instáveis: guarda pedidos falhados e reenvia quando a ligação volta.
const QKEY = 'fl-pending';
function enqueue(b: object) { try { const q = JSON.parse(localStorage.getItem(QKEY) ?? '[]'); q.push(b); localStorage.setItem(QKEY, JSON.stringify(q.slice(-50))); } catch {} }
async function flush() {
  let q: object[] = [];
  try { q = JSON.parse(localStorage.getItem(QKEY) ?? '[]'); } catch {}
  if (!q.length) return;
  localStorage.setItem(QKEY, '[]');
  for (const b of q) { try { await post(b); } catch { enqueue(b); } }
}

export default function Player(p: Props) {
  const router = useRouter();
  const t = useT();
  const [progress, setProgress] = useState(p.progress);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [panel, setPanel] = useState(false); // lista de actividades visível
  const required = p.activities.filter((a) => a.required);
  const extras = p.activities.filter((a) => !a.required);
  const isDone = (id: string) => progress[id]?.status === 'completed';
  const requiredDone = required.filter((a) => isDone(a.id)).length;
  const coreComplete = requiredDone === required.length;
  const initial = Math.max(0, p.activities.findIndex((a) => a.slug === p.startSlug));
  const [idx, setIdx] = useState<number | 'end'>(p.startSlug === '__fim' ? 'end' : initial);
  const act = typeof idx === 'number' ? p.activities[idx] : null;
  const locked = (a: Act) => !a.required && !coreComplete;

  useEffect(() => {
    setOnline(navigator.onLine);
    let saved: string | null = null;
    try { saved = localStorage.getItem('fl-panel'); } catch {}
    setPanel(saved ? saved === '1' : window.matchMedia('(min-width: 980px)').matches);
    const on = () => { setOnline(true); flush(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    flush();
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const togglePanel = () => setPanel((v) => {
    const n = !v;
    if (window.matchMedia('(min-width: 980px)').matches) { try { localStorage.setItem('fl-panel', n ? '1' : '0'); } catch {} }
    return n;
  });

  useEffect(() => {
    if (!act) { router.replace(`?a=__fim`, { scroll: false }); return; }
    router.replace(`?a=${act.slug}`, { scroll: false });
    post({ activityId: act.id, action: 'visit' }).catch(() => enqueue({ activityId: act.id, action: 'visit' }));
    setProgress((pr) => (pr[act.id] ? pr : { ...pr, [act.id]: { status: 'in_progress', score: null, max_score: null, attempts: 0, state: {} } }));
    document.getElementById('stage-title')?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const sessionDone = 'Well done! You have completed this session.';
  const api: Api = useMemo(() => {
    if (!act) return {} as Api;
    return {
      save: (state) => {
        setProgress((pr) => ({ ...pr, [act.id]: { ...(pr[act.id] ?? { status: 'in_progress', score: null, max_score: null, attempts: 0 }), state: { ...(pr[act.id]?.state ?? {}), ...state } } }));
        post({ activityId: act.id, action: 'save', state }).catch(() => enqueue({ activityId: act.id, action: 'save', state }));
      },
      complete: async (state) => {
        setProgress((pr) => ({ ...pr, [act.id]: { ...(pr[act.id] as any), status: 'completed', state: { ...(pr[act.id]?.state ?? {}), ...(state ?? {}) } } }));
        try {
          const r = await post({ activityId: act.id, action: 'complete', state });
          if (r.lessonCompleted) setToast(sessionDone);
        } catch {
          enqueue({ activityId: act.id, action: 'complete', state });
        }
      },
      submit: async (answers, state) => {
        const r: SubmitResult & { lessonCompleted?: boolean } = await post({ activityId: act.id, action: 'submit', answers, state });
        setProgress((pr) => ({ ...pr, [act.id]: { status: 'completed', score: r.score, max_score: r.max, attempts: (pr[act.id]?.attempts ?? 0) + 1, state: { ...(pr[act.id]?.state ?? {}), answers } } }));
        if (r.lessonCompleted) setToast(sessionDone);
        return r;
      },
    };
  }, [act]);

  const go = useCallback((i: number | 'end') => {
    setIdx(i); window.scrollTo({ top: 0 });
    if (!window.matchMedia('(min-width: 980px)').matches) setPanel(false);
  }, []);
  const nextIdx = typeof idx === 'number' ? (idx + 1 < p.activities.length && !locked(p.activities[idx + 1]) ? idx + 1 : 'end') : null;
  const Comp = act ? REGISTRY[act.type] : null;
  const done = act ? isDone(act.id) : false;

  const Item = ({ a, i }: { a: Act; i: number }) => {
    const pr = progress[a.id];
    return (
      <li>
        <a href={`?a=${a.slug}`} aria-current={idx === i ? 'step' : undefined} aria-disabled={locked(a)}
          onClick={(e) => { e.preventDefault(); if (!locked(a)) go(i); }} className={locked(a) ? 'locked' : undefined}>
          <span className={`dot ${pr?.status === 'completed' ? 'done' : pr ? 'started' : ''}`} aria-hidden>{pr?.status === 'completed' ? '✓' : ''}</span>
          <span lang="en-GB">
            {a.title}
            <span className="sr-only">{pr?.status === 'completed' ? ' — completed' : pr ? ' — in progress' : ''}{locked(a) ? ' — locked' : ''}</span>
            {a.scored && pr?.score != null && <span className="score"> {pr.score}/{pr.max_score}</span>}
          </span>
        </a>
      </li>
    );
  };

  return (
    <AudioProvider lowData={p.lowData}>
      {!online && <div className="alert warn" role="status"><Tr en="You are offline. Your progress is saved on this device and sent when you reconnect." block /></div>}
      {toast && <div className="alert ok toast" role="status"><Tr en={toast} block /> <button className="linkbtn" onClick={() => setToast(null)}>Close</button></div>}
      <div className={`player ${panel ? 'with-panel' : 'no-panel'}`}>
        {panel && <div className="scrim" onClick={togglePanel} aria-hidden />}
        <aside className="outline" aria-label="Session activities" hidden={!panel}>
          <div className="outline-head">
            <button className="closepanel" onClick={togglePanel} aria-label="Hide activity list">✕</button>
            <div className="small muted">{p.lesson.course_title} · {p.lesson.unit_title}</div>
            <h2 lang="en-GB">{p.lesson.title}</h2>
            {coreComplete && <span className="tag ok">✓ <Tr en="Session completed" /></span>}
            {p.preview && <span className="tag warn" title={p.lesson.review_note ?? undefined}><Tr en="Test version" /></span>}
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={requiredDone} aria-label="Progress"><span style={{ width: `${(requiredDone / Math.max(1, required.length)) * 100}%` }} /></div>
            <p className="small muted">{requiredDone} / {required.length}</p>
          </div>
          <ol>{p.activities.map((a, i) => (a.required ? <Item key={a.id} a={a} i={i} /> : null))}</ol>
          {extras.length > 0 && <><h3><Tr en="Optional extension" /> {coreComplete ? '' : '🔒'}</h3>
            <ol>{p.activities.map((a, i) => (!a.required ? <Item key={a.id} a={a} i={i} /> : null))}</ol></>}
        </aside>

        {act && Comp ? (
          <section className="stage" aria-labelledby="stage-title">
            <div className="stage-head">
              <button className="paneltoggle" onClick={togglePanel} aria-expanded={panel} aria-label={panel ? 'Hide activity list' : 'Show activity list'} title={t(panel ? 'Hide activity list' : 'Show activity list') ?? (panel ? 'Hide activity list' : 'Show activity list')}>
                <span aria-hidden>{panel ? '⟨' : '☰'}</span>
              </button>
              <div className="stage-title">
                <div className="meta">
                  <span>{STAGE[act.stage]}</span>
                  <span aria-hidden>·</span>
                  <span>{(idx as number) + 1} / {p.activities.length}</span>
                  {done && <span className="tag ok">✓ Done</span>}
                </div>
                <h1 id="stage-title" tabIndex={-1} lang="en-GB">{act.title}</h1>
                {act.instructions_en && <p className="instr"><Tr en={act.instructions_en} pt={act.instructions_pt} block /></p>}
              </div>
            </div>
            <div className="stage-body">
              <Comp key={act.id} content={act.content} media={p.media} progress={progress[act.id]} api={api} done={done} />
            </div>
            <div className="stage-foot">
              {typeof idx === 'number' && idx > 0 ? <button className="btn ghost" onClick={() => go(idx - 1)}>← Back</button> : <span />}
              <button className={`btn ${done ? 'orange pulse' : 'ghost'}`} onClick={() => nextIdx !== null && go(nextIdx)}>
                {nextIdx === 'end' ? 'Finish' : 'Next'} →
              </button>
            </div>
          </section>
        ) : (
          <section className="stage" aria-labelledby="stage-title">
            <div className="stage-head">
              <button className="paneltoggle" onClick={togglePanel} aria-expanded={panel} aria-label={panel ? 'Hide activity list' : 'Show activity list'}><span aria-hidden>{panel ? '⟨' : '☰'}</span></button>
              <div className="stage-title"><h1 id="stage-title" tabIndex={-1}>{coreComplete ? <Tr en="Session completed!" /> : <Tr en="What’s next?" />}</h1></div>
            </div>
            <div className="stage-body stack">
              {coreComplete ? <div className="alert ok"><Tr en={`You completed all the required activities in “${p.lesson.title}”.`} pt={`Concluíste todas as actividades obrigatórias de «${p.lesson.title}».`} block /></div>
                : <div className="alert info"><Tr en={`${required.length - requiredDone} required activities left. Your progress is saved.`} pt={`Faltam ${required.length - requiredDone} actividades obrigatórias. O teu progresso está guardado.`} block /></div>}
              <div className="row">
                {!coreComplete ? <button className="btn orange" onClick={() => go(p.activities.findIndex((a) => a.required && !isDone(a.id)))}>Go to the next activity →</button>
                  : p.next ? <Link className="btn orange" href={`/aula/${p.next.id}`}>Next session: {p.next.title} →</Link> : <Link className="btn orange" href="/painel">Back to dashboard</Link>}
                {extras.length > 0 && coreComplete && <button className="btn ghost" onClick={() => go(p.activities.findIndex((a) => !a.required))}>Optional extension</button>}
              </div>
              <div className="hero small">
                <img src="/brand/logo-white.png" alt="Fixe Learning" width={120} height={63} />
                <p style={{ marginTop: 8 }}>See you next lesson! · <a style={{ color: '#fff' }} href={p.brand.site}>{p.brand.site.replace('https://', '')}</a> · {p.brand.email}<br />
                  Portugal: {p.brand.phones[0]} · Angola: {p.brand.phones.slice(1).join(' | ')} · <a style={{ color: '#fff' }} href={p.brand.whatsapp}>WhatsApp</a></p>
              </div>
            </div>
          </section>
        )}
      </div>
    </AudioProvider>
  );
}
