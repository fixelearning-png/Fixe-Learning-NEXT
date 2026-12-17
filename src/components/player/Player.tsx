'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MediaInfo, ProgressView } from '@/lib/content';
import type { Card, CheckResult } from '@/lib/cards';
import { Tr } from '@/components/i18n';
import { AudioProvider } from './media';
import CardView, { type CardDone } from './CardView';
import Toolbar, { type GrammarNote } from './Toolbar';
import Sticker, { TASKS } from '@/components/Sticker';
import { sfx } from './sfx';

type Act = { id: string; slug: string; type: string; title: string; stage: string; instructions_pt: string; instructions_en: string; required: boolean; scored: boolean; block: string | null; cards: Card[] };
type Props = {
  lesson: { id: string; code: string; title: string; kind: string; status: string; course_title: string; unit_title: string; review_note: string | null };
  activities: Act[];
  media: Record<string, MediaInfo>;
  grammar: GrammarNote[];
  practice?: boolean;
  progress: Record<string, ProgressView>;
  startSlug: string | null;
  lowData: boolean;
  preview: boolean;
  next: { id: string; title: string } | null;
  brand: { site: string; email: string; phones: string[]; whatsapp: string };
};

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
  const [progress, setProgress] = useState(p.progress);
  const progressRef = useRef(p.progress);
  progressRef.current = progress;
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const required = p.activities.filter((a) => a.required);
  const extras = p.activities.filter((a) => !a.required);
  const isDone = (id: string) => progress[id]?.status === 'completed';
  const requiredDone = required.filter((a) => isDone(a.id)).length;
  const coreComplete = requiredDone === required.length;
  const initial = Math.max(0, p.activities.findIndex((a) => a.slug === p.startSlug));
  const [idx, setIdx] = useState<number | 'end'>(p.startSlug === '__fim' ? 'end' : initial);
  const act = typeof idx === 'number' ? p.activities[idx] : null;
  const locked = (a: Act) => !a.required && !coreComplete;
  // posição dentro da actividade (cartão) e respostas das actividades pontuadas
  const startCard = (a: Act | null) => { if (!a || p.practice) return 0; const pr = progress[a.id]; const n = Number(pr?.state?.card ?? 0); return pr?.status === 'completed' || n >= a.cards.length ? 0 : n; };
  const [ci, setCi] = useState(() => startCard(act));
  useEffect(() => () => { if (advance.current) clearTimeout(advance.current); }, []);
  const answers = useRef<Record<string, unknown>>({});
  const [celebrate, setCelebrate] = useState<{ pct: number | null; block: string; next: string | null } | null>(null);
  const [stepDone, setStepDone] = useState(false);
  // Passo de repetir: a barra de cima passa a «Repeat» (ícone e instrução), em vez de um ícone ao lado da frase.
  const [repeating, setRepeating] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setRepeating(!!(e as CustomEvent).detail?.on);
    window.addEventListener('fl-repeat', on);
    return () => window.removeEventListener('fl-repeat', on);
  }, []);
  // Transição de cada cartão, decidida uma vez: com a mesma fotografia do anterior, a foto fica e só entram os balões.
  const fx = useRef<{ key: string; cls: string; img?: string }>({ key: '', cls: 'fresh' });
  const [tick, setTick] = useState(0);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    let saved: string | null = null;
    try { saved = localStorage.getItem('fl-panel'); } catch {}
    setPanel(false); // no computador a lista abre ao passar o rato; no telemóvel, com o botão ☰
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
    answers.current = { ...(progress[act.id]?.state?.answers ?? {}) };
    post({ activityId: act.id, action: 'visit' }).catch(() => enqueue({ activityId: act.id, action: 'visit' }));
    setProgress((pr) => (pr[act.id] ? pr : { ...pr, [act.id]: { status: 'in_progress', score: null, max_score: null, attempts: 0, state: {} } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const go = (i: number | 'end') => {
    setIdx(i);
    setCi(typeof i === 'number' ? startCard(p.activities[i]) : 0);
    window.scrollTo({ top: 0 });
    if (!window.matchMedia('(min-width: 980px)').matches) setPanel(false);
  };
  const nextIdx = typeof idx === 'number' ? (idx + 1 < p.activities.length && !locked(p.activities[idx + 1]) ? idx + 1 : 'end') : null;

  const check = useCallback(async (cardId: string, answer: unknown): Promise<CheckResult> => {
    if (!act) return { correct: true, expected: '' };
    const r: CheckResult = await post({ activityId: act.id, action: 'check', cardId, answer, practice: p.practice || undefined });
    const kind = act.cards.find((c) => c.id === cardId)?.kind;
    // Mesma regra do servidor: só não conta a escrita livre (e a fala, que tem a sua própria contagem).
    const free = r.graded === false;
    // Regista a resposta já (e não só no próximo render): a percentagem do bloco é calculada logo a seguir à última resposta.
    const pr = progressRef.current;
    const cur = pr[act.id] ?? { status: 'in_progress', score: null, max_score: null, attempts: 0, state: {} };
    const f = p.practice ? 'retry' : 'results';
    const n = { ...pr, [act.id]: { ...cur, state: { ...(cur.state ?? {}), [f]: { ...((cur.state as any)?.[f] ?? {}), [cardId]: kind === 'speak' ? { c: null, o: r.oral ?? null } : { c: free ? null : r.correct, g: answer } } } } };
    progressRef.current = n;
    setProgress(n);
    return r;
  }, [act]);

  /** Fim de uma actividade: regista (submissão das respostas ou conclusão) e passa sozinho à seguinte. */
  const finishActivity = async (a: Act) => {
    // Parabéns só no fim de cada bloco (objectivo); dentro do bloco, só um ✓ discreto e passa sozinho.
    const i = p.activities.findIndex((x) => x.id === a.id);
    const nxt = typeof nextIdx === 'number' ? p.activities[nextIdx] : null;
    const endBlock = !a.block || !nxt || nxt.block !== a.block;
    if (endBlock) { setCelebrate({ pct: blockPct(a.block, i), block: a.block ?? a.title, next: nxt?.block ?? nxt?.title ?? null }); sfx.done(); }
    else sfx.correct(); // sem ecrã ✓ entre actividades: passa logo à seguinte, com transição suave
    const sessionDone = 'Well done! You have completed this session.';
    try {
      if (a.scored) {
        const r = await post({ activityId: a.id, action: 'submit', answers: answers.current, state: { card: 0 } });
        setProgress((pr) => ({ ...pr, [a.id]: { status: 'completed', score: r.score, max_score: r.max, attempts: (pr[a.id]?.attempts ?? 0) + 1, state: { ...((pr[a.id]?.state as any) ?? {}), answers: answers.current } } }));
        if (r.lessonCompleted) setToast(sessionDone);
      } else {
        setProgress((pr) => ({ ...pr, [a.id]: { ...(pr[a.id] as any), status: 'completed', state: { ...((pr[a.id]?.state as any) ?? {}), card: 0 } } }));
        const r = await post({ activityId: a.id, action: 'complete', state: { card: 0 } });
        if (r.lessonCompleted) setToast(sessionDone);
      }
    } catch {
      enqueue(a.scored ? { activityId: a.id, action: 'submit', answers: answers.current } : { activityId: a.id, action: 'complete' });
      setProgress((pr) => ({ ...pr, [a.id]: { ...(pr[a.id] as any), status: 'completed' } }));
    }
    setTick((t) => t + 1);
    if (!endBlock) advance.current = setTimeout(next, 120);
  };
  const fxFor = (key: string, image?: string) => {
    if (fx.current.key !== key) fx.current = { key, cls: image && image === fx.current.img ? 'same' : 'fresh', img: image };
    return fx.current.cls;
  };
  const next = () => { if (advance.current) clearTimeout(advance.current); advance.current = null; setCelebrate(null); setStepDone(false); if (nextIdx !== null) go(nextIdx); };
  /** Percentagem do bloco: média das respostas certas das actividades do mesmo bloco. */
  function blockPct(block: string | null, i: number) {
    const acts = block ? p.activities.filter((x) => x.block === block) : [p.activities[i]];
    let c = 0, t = 0;
    for (const a of acts) { const res = progressRef.current[a.id]?.state?.results ?? {}; for (const k of a.cards) { const v: any = (res as any)[k.id]; if (v && v.c != null) { t++; if (v.c) c++; } } }
    return t ? Math.round((c / t) * 100) : null; // bloco sem perguntas com correcção: não mostra percentagem
  }
  /** Percentagem de um exercício: respostas certas / perguntas com correcção (100% quando não há perguntas). */
  function pctOf(a: Act) {
    const res = progressRef.current[a.id]?.state?.results ?? {};
    const ids = new Set(a.cards.map((c) => c.id));
    const vals = Object.entries(res).filter(([k, v]: any) => ids.has(k) && v && v.c !== null && v.c !== undefined).map(([, v]: any) => v.c);
    return vals.length ? Math.round((vals.filter(Boolean).length / vals.length) * 100) : 100;
  }
  /** Nota para desbloquear: conta as correcções feitas em «Practise my mistakes». */
  const unlockPct = (() => {
    let c = 0, t = 0;
    for (const a of required) { const st: any = progress[a.id]?.state ?? {}; for (const [k, v] of Object.entries(st.results ?? {}) as any) { if (a.cards.some((x) => x.id === k) && v?.c != null) { t++; if (v.c || st.retry?.[k]?.c) c++; } } }
    return t ? Math.round((c / t) * 100) : null;
  })();
  const PASS = 70;
  // Fala: frases ditas (percebidas ou gravadas) / frases da aula; tarefa final gravada.
  const said = (v: any) => v?.o === true || v?.o === 'rec';
  const speakStat = (() => {
    let t = 0, d = 0, finalTotal = 0, finalDone = 0; let finalSlug: string | null = null;
    for (const a of required) for (const c of a.cards) {
      if (c.kind !== 'speak') continue;
      const st: any = progress[a.id]?.state ?? {};
      const ok = said(st.results?.[c.id]) || said(st.retry?.[c.id]);
      if (c.step === 'final') { finalTotal++; if (ok) finalDone++; else finalSlug = a.slug; continue; }
      t++; if (ok) d++;
    }
    return { t, d, finalTotal, finalDone, finalSlug };
  })();
  const finalMissing = speakStat.finalTotal > speakStat.finalDone;
  const lessonPct = (() => {
    let c = 0, t = 0;
    for (const a of required) for (const [k, v] of Object.entries(progress[a.id]?.state?.results ?? {}) as any) { if (a.cards.some((x) => x.id === k) && v?.c != null) { t++; if (v.c) c++; } }
    return t ? Math.round((c / t) * 100) : null;
  })();

  const onCardDone = (r: CardDone) => {
    if (!act) return;
    const c = act.cards[ci];
    if (c?.key && r.given !== undefined) answers.current[c.key] = r.given;
    const n = ci + 1;
    if (p.practice) { // treino dos erros: sem submissões; no fim volta ao ecrã final com a nota actualizada
      if (n < act.cards.length) { setCi(n); return; }
      if (typeof idx === 'number' && idx + 1 < p.activities.length) { go(idx + 1); return; }
      window.location.href = `${window.location.pathname}?a=__fim`; return;
    }
    if (n >= act.cards.length) { finishActivity(act); return; }
    setCi(n);
    post({ activityId: act.id, action: 'save', state: { card: n, answers: answers.current } }).catch(() => {});
  };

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
  const card = act?.cards[ci];
  // Só o cartão que está no ecrã pode avançar a aula (um cartão antigo nunca faz saltar o seguinte).
  const curKey = useRef('');
  curKey.current = act && card ? `${act.id}:${card.id}` : '';
  // ---- Ecrã inteiro: a aula ocupa o monitor/TV inteiro (sem abas, barra de endereço nem menu do site) ----
  const [fs, setFs] = useState(false);
  const [fsOk, setFsOk] = useState(true); // iPhone (Safari) não tem ecrã inteiro para sites
  const [ios, setIos] = useState(false);
  const [started, setStarted] = useState(false);
  const [prefFs, setPrefFs] = useState(false);
  const [dock, setDock] = useState({ open: false, mistakes: 0 });
  useEffect(() => {
    const d = document as any;
    setFsOk(!!(document.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen));
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone;
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) && !standalone);
    try { setPrefFs(localStorage.getItem('fl-fs') === '1'); } catch {}
    const on = () => { const f = !!(document.fullscreenElement || d.webkitFullscreenElement); setFs(f); document.documentElement.classList.toggle('fl-fs', f); };
    document.addEventListener('fullscreenchange', on); document.addEventListener('webkitfullscreenchange', on);
    const ds = (e: any) => setDock(e.detail);
    window.addEventListener('fl-dock-state', ds);
    return () => { document.removeEventListener('fullscreenchange', on); document.removeEventListener('webkitfullscreenchange', on); window.removeEventListener('fl-dock-state', ds); document.documentElement.classList.remove('fl-fs'); };
  }, []);
  const enterFs = async () => {
    const el: any = document.documentElement;
    try { await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.()); } catch {}
  };
  const toggleFs = async () => {
    const d: any = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) { try { await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.()); } catch {} try { localStorage.setItem('fl-fs', '0'); } catch {} }
    else { await enterFs(); try { localStorage.setItem('fl-fs', '1'); } catch {} }
  };
  const start = async (full: boolean) => {
    try { localStorage.setItem('fl-fs', full ? '1' : '0'); } catch {}
    if (full) await enterFs();
    setStarted(true);
  };
  const headTools = (
    <>
      <button className="paneltoggle docktoggle" onClick={() => window.dispatchEvent(new Event('fl-dock-toggle'))} aria-expanded={dock.open} aria-label={dock.open ? 'Close study tools' : 'Open study tools'}>
        <Sticker name={dock.open ? 'cross' : 'book'} size={30} tone={dock.open ? 'orange' : 'navy'} />{dock.mistakes > 0 && !dock.open && <b className="lbadge">{dock.mistakes}</b>}
      </button>
    </>);
  const fsBtn = fsOk && (
    <button className="paneltoggle fsbtn" onClick={toggleFs} aria-pressed={fs} aria-label={fs ? 'Exit full screen' : 'Full screen'} title={fs ? 'Exit full screen' : 'Full screen'}>
      <Sticker name={fs ? 'shrink' : 'expand'} size={28} tone="navy" />
    </button>);

  return (
    <AudioProvider lowData={p.lowData}>
      {!online && <div className="alert warn" role="status"><Tr en="You are offline. Your progress is saved on this device and sent when you reconnect." block /></div>}
      {toast && <div className="alert ok toast" role="status"><Tr en={toast} block /> <button className="linkbtn" onClick={() => setToast(null)}>Close</button></div>}
      <div className="player no-panel">
        {panel && <div className="scrim" onClick={togglePanel} aria-hidden />}
        <aside className={`outline drawer ${panel ? 'open' : ''}`} aria-label="Session activities" hidden={p.practice}>
          <div className="drawer-tab" aria-hidden><Sticker name="menu" size={36} tone="light" /><span className="drawer-pct">{Math.round((requiredDone / Math.max(1, required.length)) * 100)}%</span></div>
          <div className="outline-head">
            <button className="closepanel" onClick={togglePanel} aria-label="Hide activity list">✕</button>
            <div className="small muted">{p.lesson.course_title} · {p.lesson.unit_title}</div>
            <h2 lang="en-GB">{p.lesson.title}</h2>
            {coreComplete && <span className="tag ok">✓ <Tr en="Session completed" /></span>}
            {p.preview && <span className="tag warn" title={p.lesson.review_note ?? undefined}><Tr en="Test version" /></span>}
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={requiredDone} aria-label="Progress"><span style={{ width: `${(requiredDone / Math.max(1, required.length)) * 100}%` }} /></div>
            <p className="small muted">{requiredDone} / {required.length}</p>
          </div>
          {(() => {
            const groups: { block: string | null; items: { a: Act; i: number }[] }[] = [];
            p.activities.forEach((a, i) => { if (!a.required) return; const g = groups[groups.length - 1]; if (g && g.block === a.block) g.items.push({ a, i }); else groups.push({ block: a.block, items: [{ a, i }] }); });
            return groups.map((g, k) => <div key={k}>{g.block && <h3 lang="en-GB">{g.block}</h3>}<ol>{g.items.map(({ a, i }) => <Item key={a.id} a={a} i={i} />)}</ol></div>);
          })()}
          {extras.length > 0 && <><h3><Tr en="Optional extension" /> {coreComplete ? '' : '🔒'}</h3>
            <ol>{p.activities.map((a, i) => (!a.required ? <Item key={a.id} a={a} i={i} /> : null))}</ol></>}
        </aside>

        {act && card ? (
          <section className="stage" aria-labelledby="stage-title" data-act={act.slug}>
            <div className="stage-head">
              <button className="paneltoggle" onClick={togglePanel} aria-expanded={panel} aria-label={panel ? 'Hide activity list' : 'Show activity list'}><span aria-hidden>{panel ? '⟨' : '☰'}</span></button>
              {headTools}
              <div className="stage-title">
                {repeating && started && !celebrate ? <p className="headtask" aria-live="polite"><Sticker name="mistakes" size={36} /><Tr en="Repeat." pt="Repete." /></p>
                  : card.task && started && !celebrate && !stepDone && <p className="headtask" aria-live="polite"><Sticker name={TASKS[card.task].icon} size={36} /><Tr en={TASKS[card.task].en} pt={TASKS[card.task].pt} /></p>}
                <h1 id="stage-title" tabIndex={-1} lang="en-GB">{p.practice && <span className="tag orange">Practise my mistakes</span>} {repeating ? 'Repeat' : act.title} {isDone(act.id) && <span className="tag ok">✓</span>}</h1>
                {act.instructions_en && act.instructions_en.replace(/[.?!]$/, '') !== act.title.replace(/[.?!]$/, '') && <p className="instr"><Tr en={act.instructions_en} pt={act.instructions_pt} block /></p>}
              </div>
              {fsBtn}
            </div>
            {act.cards.length > 1 && <div className="cardsteps" role="progressbar" aria-valuemin={1} aria-valuemax={act.cards.length} aria-valuenow={ci + 1}>{act.cards.map((c, i) => <span key={c.id} className={i < ci ? 'done' : i === ci ? 'cur' : ''} />)}</div>}
            <div className="stage-body">
              {!started ? (
                <div className="cardbody startgate" lang="en-GB">
                  <div className="sg-title">{p.lesson.title}</div>
                  <div className="row center-row">
                    <button className={`btn ${prefFs && fsOk ? 'ghost' : 'orange'} contbtn`} onClick={() => start(false)}><Sticker name="next" size={24} tone={prefFs && fsOk ? 'navy' : 'orange'} /> Start</button>
                    {fsOk && <button className={`btn ${prefFs ? 'orange' : 'ghost'} contbtn`} onClick={() => start(true)} autoFocus={prefFs}><Sticker name="expand" size={24} tone={prefFs ? 'orange' : 'navy'} /> Start in full screen</button>}
                  </div>
                  {ios && <p className="small muted sg-tip"><Tr en="Full screen on iPhone: tap Share, then “Add to Home Screen”, and open Fixe Learning from there." pt="Ecrã inteiro no iPhone: toca em Partilhar e depois em «Adicionar ao ecrã principal», e abre a Fixe Learning a partir daí." block /></p>}
                </div>)
              : celebrate ? (
                <div className="celebrate" role="status">
                  <div className="confetti" aria-hidden>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.08}s` }} />)}</div>
                  <div className="cel-block" lang="en-GB"><Sticker name="check" size={40} tone="ok" /> {celebrate.block}</div>
                  <div className="cel-title">{celebrate.pct === null || celebrate.pct >= 80 ? 'Well done!' : celebrate.pct >= 50 ? 'Good job!' : 'Keep practising!'}</div>
                  {celebrate.pct !== null && <div className={`cel-pct ${celebrate.pct >= 80 ? 'hi' : celebrate.pct >= 50 ? 'mid' : 'lo'}`} data-pct={celebrate.pct}>{celebrate.pct}%</div>}
                  {celebrate.next && <div className="cel-next" lang="en-GB">Next: <b>{celebrate.next}</b></div>}
                  <button className="btn orange big" onClick={next} autoFocus>Continue</button>
                </div>)
                : stepDone ? <div className="stepdone" role="status"><Sticker name="check" size={88} tone="ok" /></div>
                : <div key={`${act.id}:${card.id}`} className={`cardfx ${fxFor(`${act.id}:${card.id}`, card.image)}`}><CardView card={card} activityId={act.id} media={p.media} check={check} onDone={(r) => { if (curKey.current === `${act.id}:${card.id}`) onCardDone(r); }} /></div>}
            </div>
          </section>
        ) : (
          <section className="stage" aria-labelledby="stage-title">
            <div className="stage-head">
              <button className="paneltoggle" onClick={togglePanel} aria-expanded={panel} aria-label={panel ? 'Hide activity list' : 'Show activity list'}><span aria-hidden>{panel ? '⟨' : '☰'}</span></button>
              {headTools}
              <div className="stage-title"><h1 id="stage-title" tabIndex={-1}>{coreComplete ? <Tr en="Session completed!" /> : <Tr en="What’s next?" />}</h1></div>
              {fsBtn}
            </div>
            <div className="stage-body stack">
              {coreComplete ? <div className="celebrate end">
                  <div className="confetti" aria-hidden>{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 29) % 100}%`, animationDelay: `${(i % 8) * 0.07}s` }} />)}</div>
                  <div className="cel-title">Session completed!</div>
                  {unlockPct !== null && <div className={`cel-pct ${unlockPct >= 80 ? 'hi' : unlockPct >= PASS ? 'mid' : 'lo'}`} data-pct={unlockPct}>{unlockPct}%</div>}
                  {unlockPct !== null && unlockPct < PASS && <p className="passmsg" lang="en-GB"><Tr en={`You need ${PASS}% to unlock the next lesson. Practise your mistakes!`} pt={`Precisas de ${PASS}% para desbloquear a aula seguinte. Pratica os teus erros!`} block /></p>}
                  {speakStat.t > 0 && <div className="speakstat" lang="en-GB"><Sticker name="mic" size={34} tone="orange" /> <b>Speaking:</b> {speakStat.d} / {speakStat.t} <Tr en="sentences" pt="frases" /></div>}
                  {speakStat.t > speakStat.d && <p className="passmsg"><Tr en={`You have ${speakStat.t - speakStat.d} sentences to say. Practise now?`} pt={`Tens ${speakStat.t - speakStat.d} frases por dizer. Queres praticar agora?`} block /></p>}
                  {finalMissing && <p className="passmsg"><Tr en="Record your final speaking task to unlock the next lesson." pt="Grava a tarefa final falada para desbloquear a aula seguinte." block /></p>}
                  <div className="row center-row">
                    {finalMissing && speakStat.finalSlug && <button className="btn orange big" onClick={() => go(p.activities.findIndex((a) => a.slug === speakStat.finalSlug))}><Sticker name="mic" size={30} tone="orange" /> Record my final task</button>}
                    {((unlockPct !== null && unlockPct < PASS) || speakStat.t > speakStat.d) && <a className="btn orange big" href={`?practice=1`}><Sticker name="mistakes" size={30} tone="orange" /> {unlockPct !== null && unlockPct < PASS ? 'Practise my mistakes' : 'Say my sentences'}</a>}
                    <a className="btn ghost big" href={`/api/aula/${p.lesson.id}/relatorio`} download><Sticker name="pdf" size={30} /> My lesson report (PDF)</a>
                  </div>
                </div>
                : <div className="alert info"><Tr en={`${required.length - requiredDone} activities left.`} pt={`Faltam ${required.length - requiredDone} actividades.`} block /></div>}
              <div className="row">
                {!coreComplete ? <button className="btn orange big" onClick={() => go(p.activities.findIndex((a) => a.required && !isDone(a.id)))}>Continue →</button>
                  : (unlockPct !== null && unlockPct < PASS) || finalMissing ? null : p.next ? <Link className="btn orange big" href={`/aula/${p.next.id}`}>Next lesson: {p.next.title}</Link> : <Link className="btn orange big" href="/painel">Back to dashboard</Link>}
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
      <Toolbar lessonId={p.lesson.id} refreshKey={tick} grammar={p.grammar} />
    </AudioProvider>
  );
}
