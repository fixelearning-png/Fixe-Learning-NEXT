'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MediaInfo, ProgressView } from '@/lib/content';
import { AudioProvider } from './media';
import { REGISTRY, type Api, type SubmitResult } from './activities';

type Act = { id: string; slug: string; type: string; title: string; stage: string; instructions_pt: string; required: boolean; scored: boolean; source_slides: string | null; content: any };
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

const STAGE: Record<string, string> = { objectives: 'Objectivos', context: 'Contexto', comprehension: 'Compreensão', model: 'Modelo', practice: 'Prática', review: 'Revisão', extension: 'Extensão opcional' };

async function post(body: object) {
  const r = await fetch('/api/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? 'Sem ligação. As alterações serão reenviadas.');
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
  const [progress, setProgress] = useState(p.progress);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(false); // fechado no telemóvel, aberto no desktop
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
    setOutlineOpen(window.matchMedia('(min-width: 980px)').matches);
    const on = () => { setOnline(true); flush(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    flush();
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    if (!act) { router.replace(`?a=__fim`, { scroll: false }); return; }
    router.replace(`?a=${act.slug}`, { scroll: false });
    post({ activityId: act.id, action: 'visit' }).catch(() => enqueue({ activityId: act.id, action: 'visit' }));
    setProgress((pr) => (pr[act.id] ? pr : { ...pr, [act.id]: { status: 'in_progress', score: null, max_score: null, attempts: 0, state: {} } }));
    document.getElementById('stage-title')?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const api: Api = useMemo(() => {
    if (!act) return {} as Api;
    return {
      save: (state) => {
        setProgress((pr) => ({ ...pr, [act.id]: { ...(pr[act.id] ?? { status: 'in_progress', score: null, max_score: null, attempts: 0 }), state: { ...(pr[act.id]?.state ?? {}), ...state } } }));
        post({ activityId: act.id, action: 'save', state }).catch(() => enqueue({ activityId: act.id, action: 'save', state }));
      },
      complete: async (state) => {
        try {
          const r = await post({ activityId: act.id, action: 'complete', state });
          setProgress((pr) => ({ ...pr, [act.id]: { ...(pr[act.id] as any), status: 'completed', state: { ...(pr[act.id]?.state ?? {}), ...(state ?? {}) } } }));
          if (r.lessonCompleted) setToast('Parabéns! Concluíste todas as actividades obrigatórias desta sessão.');
        } catch (e: any) {
          enqueue({ activityId: act.id, action: 'complete', state });
          setProgress((pr) => ({ ...pr, [act.id]: { ...(pr[act.id] as any), status: 'completed' } }));
          setToast(e.message);
        }
      },
      submit: async (answers, state) => {
        const r: SubmitResult & { lessonCompleted?: boolean } = await post({ activityId: act.id, action: 'submit', answers, state });
        setProgress((pr) => ({ ...pr, [act.id]: { status: 'completed', score: r.score, max_score: r.max, attempts: (pr[act.id]?.attempts ?? 0) + 1, state: { ...(pr[act.id]?.state ?? {}), answers } } }));
        if (r.lessonCompleted) setToast('Parabéns! Concluíste todas as actividades obrigatórias desta sessão.');
        return r;
      },
    };
  }, [act]);

  const go = useCallback((i: number | 'end') => { setIdx(i); window.scrollTo({ top: 0 }); }, []);
  const nextIdx = typeof idx === 'number' ? (idx + 1 < p.activities.length && !locked(p.activities[idx + 1]) ? idx + 1 : 'end') : null;
  const Comp = act ? REGISTRY[act.type] : null;

  const Item = ({ a, i }: { a: Act; i: number }) => {
    const pr = progress[a.id];
    return (
      <li>
        <a href={`?a=${a.slug}`} aria-current={idx === i ? 'step' : undefined} aria-disabled={locked(a)}
          onClick={(e) => { e.preventDefault(); if (!locked(a)) go(i); }} style={locked(a) ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}>
          <span className={`dot ${pr?.status === 'completed' ? 'done' : pr ? 'started' : ''}`} aria-hidden>{pr?.status === 'completed' ? '✓' : ''}</span>
          <span>
            {a.title}
            <span className="sr-only">{pr?.status === 'completed' ? ' — concluída' : pr ? ' — em curso' : ''}{locked(a) ? ' — bloqueada' : ''}</span>
            <br /><span className="small muted">{STAGE[a.stage]}{a.scored && pr?.score != null ? ` · ${pr.score}/${pr.max_score}` : ''}</span>
          </span>
        </a>
      </li>
    );
  };

  return (
    <AudioProvider lowData={p.lowData}>
      {p.preview && <div className="alert warn"><b>Pré-visualização / versão em revisão.</b> {p.lesson.review_note}</div>}
      {!online && <div className="alert warn" role="status">Sem ligação à Internet. O progresso fica guardado neste dispositivo e é enviado quando a ligação voltar.</div>}
      {toast && <div className="alert ok" role="status">{toast} <button className="linkbtn" onClick={() => setToast(null)}>Fechar</button></div>}
      <div className="player">
        <aside className="outline" aria-label="Actividades da sessão">
          <div className="small muted">{p.lesson.course_title} · {p.lesson.unit_title}</div>
          <h2 style={{ margin: '4px 0 8px' }}>{p.lesson.title}</h2>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={requiredDone} aria-label="Progresso"><span style={{ width: `${(requiredDone / Math.max(1, required.length)) * 100}%` }} /></div>
          <p className="small muted">{requiredDone} de {required.length} actividades obrigatórias</p>
          <details open={outlineOpen} onToggle={(e) => setOutlineOpen((e.target as HTMLDetailsElement).open)}>
            <summary className="small">Lista de actividades{typeof idx === 'number' ? ` · actividade ${idx + 1} de ${p.activities.length}` : ''}</summary>
            <h3>Sessão</h3>
            <ol>{p.activities.map((a, i) => (a.required ? <Item key={a.id} a={a} i={i} /> : null))}</ol>
            {extras.length > 0 && <><h3>Extensão opcional {coreComplete ? '' : '🔒'}</h3>
              {!coreComplete && <p className="small muted" style={{ margin: '0 8px' }}>Disponível depois da prática principal.</p>}
              <ol>{p.activities.map((a, i) => (!a.required ? <Item key={a.id} a={a} i={i} /> : null))}</ol></>}
          </details>
        </aside>

        {act && Comp ? (
          <section className="stage" aria-labelledby="stage-title">
            <div className="stage-head">
              <div className="row"><span className="tag">{STAGE[act.stage]}</span>{act.scored && <span className="tag orange">Exercício com correcção</span>}{!act.required && <span className="tag">Opcional</span>}</div>
              <h1 id="stage-title" tabIndex={-1} lang="en-GB">{act.title}</h1>
            </div>
            <div className="stage-body">
              <div className="instr" role="note"><b>O que fazer:</b> {act.instructions_pt}</div>
              <Comp key={act.id} content={act.content} media={p.media} progress={progress[act.id]} api={api} done={isDone(act.id)} />
            </div>
            <div className="stage-foot">
              <button className="btn ghost" disabled={idx === 0} onClick={() => typeof idx === 'number' && idx > 0 && go(idx - 1)}>← Anterior</button>
              <button className="btn" onClick={() => nextIdx !== null && go(nextIdx)}>{nextIdx === 'end' ? 'Terminar sessão' : 'Seguinte →'}</button>
            </div>
          </section>
        ) : (
          <section className="stage" aria-labelledby="stage-title">
            <div className="stage-head"><h1 id="stage-title" tabIndex={-1}>{coreComplete ? 'Thank you! Sessão concluída' : 'O que se segue?'}</h1></div>
            <div className="stage-body stack">
              {coreComplete ? <div className="alert ok">Concluíste todas as actividades obrigatórias de «{p.lesson.title}».</div>
                : <div className="alert info">Ainda faltam {required.length - requiredDone} actividades obrigatórias. O progresso está guardado: podes sair e continuar mais tarde.</div>}
              <div className="grid two">
                {extras.length > 0 && <div className="card"><h3>Extensão opcional</h3><p className="small">Mais prática de speaking. Não conta para a conclusão.</p>
                  <button className="btn" disabled={!coreComplete} onClick={() => go(p.activities.findIndex((a) => !a.required))}>Abrir extensão</button></div>}
                <div className="card"><h3>Continuar</h3>
                  {!coreComplete ? <button className="btn" onClick={() => go(p.activities.findIndex((a) => a.required && !isDone(a.id)))}>Ir para a actividade em falta</button>
                    : p.next ? <Link className="btn orange" href={`/aula/${p.next.id}`}>Próxima sessão: {p.next.title}</Link> : <Link className="btn" href="/painel">Voltar ao painel</Link>}
                </div>
              </div>
              <div className="hero small">
                <img src="/brand/logo-white.png" alt="Fixe Learning" width={120} height={63} />
                <p style={{ marginTop: 8 }}>See you next lesson! · <a style={{ color: '#fff' }} href={p.brand.site}>{p.brand.site.replace('https://', '')}</a> · {p.brand.email}<br />
                  Portugal: {p.brand.phones[0]} · Angola: {p.brand.phones.slice(1).join(' | ')} · <a style={{ color: '#fff' }} href={p.brand.whatsapp}>WhatsApp Portugal</a></p>
              </div>
            </div>
          </section>
        )}
      </div>
    </AudioProvider>
  );
}
