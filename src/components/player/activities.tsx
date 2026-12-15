'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MediaInfo, ProgressView } from '@/lib/content';
import type { ActivityContent, ChoiceItem } from '@/lib/content-types';
import { Img, PlayButton, Transcript, useAudio, VideoPlayer } from './media';

export type SubmitResult = { score: number; max: number; items: { id: string; correct: boolean; expected: string | string[]; given: unknown; kind?: string }[]; content: ActivityContent };
export type Api = {
  save: (state: Record<string, unknown>) => void;
  complete: (state?: Record<string, unknown>) => Promise<void>;
  submit: (answers: Record<string, unknown>, state?: Record<string, unknown>) => Promise<SubmitResult>;
};
export type Props = { content: any; media: Record<string, MediaInfo>; progress?: ProgressView; api: Api; done: boolean };

const img = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`img:${k}`] : undefined);
const aud = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`audio:${k}`] : undefined);
const splitLine = (t: string) => { const i = t.indexOf(': '); return i > 0 ? { s: t.slice(0, i), t: t.slice(i + 2) } : { s: '', t }; };

function CompleteBar({ ready, done, onComplete, label = 'Concluir actividade', hint }: { ready: boolean; done: boolean; onComplete: () => Promise<void>; label?: string; hint?: string }) {
  const [busy, setBusy] = useState(false);
  if (done) return <div className="alert ok" role="status">✓ Actividade concluída.</div>;
  return (
    <div className="row" style={{ marginTop: 16 }}>
      <button className="btn orange" disabled={!ready || busy} onClick={async () => { setBusy(true); try { await onComplete(); } finally { setBusy(false); } }}>
        {busy ? <span className="loading" aria-hidden /> : '✓'} {label}
      </button>
      {!ready && hint && <span className="small muted">{hint}</span>}
    </div>
  );
}

function ScoreBox({ r }: { r: { score: number; max: number } }) {
  const pct = r.max ? r.score / r.max : 0;
  return (
    <div className={`alert ${pct >= 0.6 ? 'ok' : 'warn'}`} role="status" aria-live="polite">
      <b>Resultado: {r.score} / {r.max}</b>{pct === 1 ? ' — Excelente!' : pct >= 0.6 ? ' — Muito bem. Revê as respostas assinaladas.' : ' — Revê as respostas e tenta outra vez.'}
    </div>
  );
}

/* ---------------- Intro ---------------- */
export function Intro({ content: c, media, api, done }: Props) {
  return (
    <div className="stack">
      {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt={c.heading} eager /></div>}
      <p>{c.text_pt}</p>
      {c.mission_pt && <div className="alert info"><b>Missão:</b> {c.mission_pt}</div>}
      {c.objectives_en && (
        <div><h2>No fim desta sessão / By the end</h2><ul lang="en-GB">{c.objectives_en.map((o: string) => <li key={o}>{o}</li>)}</ul></div>
      )}
      <CompleteBar ready done={done} onComplete={() => api.complete()} label="Começar" />
    </div>
  );
}

/* ---------------- Reveal (Who is this? / photo practice) ---------------- */
export function Reveal({ content: c, media, api, done }: Props) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const step = c.steps[i];
  const last = i === c.steps.length - 1;
  return (
    <div>
      <p className="small muted">{i + 1} / {c.steps.length}</p>
      <div className="grid two">
        <div className={step.image?.match(/alex$|mia$|nia$|beatriz$|mateus$|teacher_carlos$/) ? 'portrait' : 'media-frame'}><Img m={img(media, step.image)} alt={shown ? step.answer : 'Fotografia'} eager /></div>
        <div className="stack" lang="en-GB">
          <div className="bubble"><span className="who">Question</span><b>{step.question}</b></div>
          {!shown ? (
            <><p className="small muted" lang="pt-PT">Responde em voz alta primeiro.</p><button className="btn" onClick={() => setShown(true)}>Mostrar resposta</button></>
          ) : (
            <>
              <div className="bubble right" aria-live="polite"><span className="who">Answer</span><b>{step.answer}</b></div>
              {step.model && <p>Repeat: <b>{step.model}</b></p>}
              {!last && <button className="btn" onClick={() => { setI(i + 1); setShown(false); }}>Seguinte →</button>}
            </>
          )}
        </div>
      </div>
      <CompleteBar ready={last && shown} done={done} onComplete={() => api.complete()} hint="Vê todas as fotos para concluir." />
    </div>
  );
}

/* ---------------- Speak (modelo + a tua vez, sem avaliação automática) ---------------- */
export function Speak({ content: c, media, api, done, progress }: Props) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [you, setYou] = useState<string>(progress?.state?.you ?? '');
  const step = c.steps[i];
  const last = i === c.steps.length - 1;
  const m = aud(media, step.audio);
  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Cena" eager /></div>}
        {c.card && (
          <div className="badgeform" aria-label={c.card.title}><div className="hd">{c.card.title.toUpperCase()}</div>
            <div className="bd" lang="en-GB">{c.card.lines.map((l: string) => <div key={l} style={{ fontSize: '1.2rem', fontWeight: 700 }}>{l}</div>)}</div></div>
        )}
      </div>
      <div className="stack">
        <p className="small muted">{i + 1} / {c.steps.length}</p>
        <div className="bubble" lang="en-GB"><span className="who">{step.speaker ?? 'Partner'}</span>{step.prompt}</div>
        {m && <PlayButton m={m} cue={step.cue} label={`Ouvir ${step.speaker ?? ''}`} />}
        {step.you && (
          <div className="field">
            <label htmlFor="you">Escreve aqui, se quiseres (opcional)</label>
            <input id="you" type="text" value={you} onChange={(e) => setYou(e.target.value)} onBlur={() => api.save({ you })} placeholder={step.you} lang="en-GB" />
          </div>
        )}
        {!shown ? (
          <><p className="small muted">Fala em voz alta. Depois compara com o modelo.</p><button className="btn" onClick={() => setShown(true)}>Já disse — ver modelo</button></>
        ) : (
          <>
            <div className="bubble right you" lang="en-GB"><span className="who">Model</span>{step.model}</div>
            {you && step.you && <p className="small">A tua frase: <b lang="en-GB">{you}</b></p>}
            <div className="row">
              <button className="btn ghost small" onClick={() => setShown(false)}>Repetir</button>
              {!last && <button className="btn" onClick={() => { setI(i + 1); setShown(false); }}>Seguinte →</button>}
            </div>
          </>
        )}
        {c.note_pt && <p className="small muted">{c.note_pt}</p>}
        <CompleteBar ready={last && shown} done={done} onComplete={() => api.complete({ you })} hint="Faz todos os passos para concluir." />
      </div>
    </div>
  );
}

/* ---------------- Escolha (com áudio por pergunta, transcrição só depois) ---------------- */
function ChoiceItems({ items, media, answers, setAnswers, result, locked }: { items: ChoiceItem[]; media: Record<string, MediaInfo>; answers: Record<string, any>; setAnswers: (a: Record<string, any>) => void; result: SubmitResult | null; locked: boolean }) {
  return (
    <>
      {items.map((it, n) => {
        const fb = result?.items.find((x) => x.id === it.id);
        const full = result?.content && ((result.content as any).items ?? (result.content as any).questions)?.find((x: any) => x.id === it.id);
        const expected = fb ? (Array.isArray(fb.expected) ? fb.expected : [fb.expected]) : [];
        const sel = answers[it.id];
        return (
          <fieldset className="item" key={it.id} style={{ border: '1px solid var(--line)' }}>
            <legend className="sr-only">Pergunta {n + 1}</legend>
            <div className="grid two" style={{ alignItems: 'center' }}>
              <div className="stack">
                <p style={{ fontWeight: 700, margin: 0 }} lang="en-GB">{it.prompt}</p>
                {it.audio && <PlayButton m={aud(media, it.audio)} cue={it.cue} label={typeof it.cue === 'number' ? 'Ouvir' : 'Ouvir o áudio'} small />}
                {it.image && <div className="media-frame" style={{ maxWidth: 320 }}><Img m={img(media, it.image)} alt={`Imagem da pergunta ${n + 1}`} /></div>}
              </div>
              <div className={`opts ${it.options.length > 2 ? '' : 'cols'}`} role={it.multi ? 'group' : 'radiogroup'} aria-label={it.prompt}>
                {it.options.map((o) => {
                  const picked = it.multi ? (sel ?? []).includes(o) : sel === o;
                  const cls = fb ? (expected.includes(o) ? 'right' : picked ? 'wrong' : '') : '';
                  return (
                    <button key={o} type="button" className={`opt ${cls}`} aria-pressed={picked} disabled={locked} lang="en-GB"
                      role={it.multi ? undefined : 'radio'} aria-checked={it.multi ? undefined : picked}
                      onClick={() => setAnswers({ ...answers, [it.id]: it.multi ? (picked ? (sel ?? []).filter((x: string) => x !== o) : [...(sel ?? []), o]) : o })}>
                      {it.multi && (picked ? '☑ ' : '☐ ')}{o}
                    </button>
                  );
                })}
              </div>
            </div>
            {fb && <div className={`fb ${fb.correct ? 'ok' : 'bad'}`}>{fb.correct ? '✓ Correcto.' : `✗ Resposta certa: ${expected.join(', ')}`}{full?.explain && <span className="muted" style={{ fontWeight: 400 }}> — {full.explain}</span>}</div>}
          </fieldset>
        );
      })}
    </>
  );
}

function useSubmit(api: Api, progress?: ProgressView) {
  const [answers, setAnswers] = useState<Record<string, any>>(progress?.state?.answers ?? {});
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    setBusy(true); setErr(null);
    try { setResult(await api.submit(answers)); } catch (e: any) { setErr(e.message ?? 'Não foi possível enviar. Verifique a ligação.'); } finally { setBusy(false); }
  };
  return { answers, setAnswers, result, setResult, busy, err, submit };
}

function SubmitBar({ s, total, onRetry }: { s: ReturnType<typeof useSubmit>; total: number; onRetry: () => void }) {
  const answered = Object.values(s.answers).filter((v) => (Array.isArray(v) ? v.length : String(v ?? '').trim())).length;
  return (
    <div className="stack" style={{ marginTop: 12 }}>
      {s.err && <div className="alert error" role="alert">{s.err}</div>}
      {s.result && <ScoreBox r={s.result} />}
      <div className="row">
        {!s.result ? (
          <button className="btn orange" disabled={s.busy || answered < total} onClick={s.submit}>{s.busy ? <span className="loading" aria-hidden /> : null} Verificar respostas</button>
        ) : (
          <button className="btn ghost" onClick={onRetry}>Tentar outra vez</button>
        )}
        {!s.result && answered < total && <span className="small muted">Responde a todas ({answered}/{total}).</span>}
      </div>
    </div>
  );
}

export function Choice({ content: c, media, api, progress, done }: Props) {
  const s = useSubmit(api, progress);
  if (c.feedbackOnly) return <ContextCheck content={c} media={media} api={api} done={done} />;
  const firstTry = !progress?.attempts && !s.result;
  return (
    <div>
      {c.image && <div className="media-frame" style={{ maxWidth: 560, marginBottom: 12 }}><Img m={img(media, c.image)} alt="Imagem da actividade" eager /></div>}
      {c.passage && <div className="grid two" style={{ marginBottom: 12 }}>{c.passage.map((p: any, i: number) => (
        <div key={i} className="card row" lang="en-GB" style={{ alignItems: 'flex-start' }}>{p.image && <div style={{ width: 90 }}><Img m={img(media, p.image)} alt="" /></div>}<div>{p.lines.map((l: string) => <div key={l}>{l}</div>)}</div></div>))}</div>}
      <ChoiceItems items={c.items} media={media} answers={s.answers} setAnswers={s.setAnswers} result={s.result} locked={!!s.result} />
      <SubmitBar s={s} total={c.items.length} onRetry={() => { s.setResult(null); s.setAnswers({}); }} />
      {c.transcriptAfter && [...new Set([c.audio, ...c.items.map((i: ChoiceItem) => i.audio)].filter(Boolean))].map((k) => (
        <div key={k as string}>{c.items.some((i: ChoiceItem) => i.audio) && <p className="small muted" style={{ margin: '8px 0 0' }}>{aud(media, k as string)?.cues?.length ? (k as string).replace(/^[A-Z0-9]+_/, '').replace(/_/g, ' ') : ''}</p>}<Transcript m={aud(media, k as string)} locked={firstTry} /></div>
      ))}
      {done && !s.result && progress?.score != null && <p className="small muted">Última tentativa: {progress.score}/{progress.max_score}.</p>}
    </div>
  );
}

/** Verificação de contexto (quem pergunta / quem escreve): feedback imediato, sem nota. */
function ContextCheck({ content: c, media, api, done }: Omit<Props, 'progress'>) {
  const [ans, setAns] = useState<Record<string, string>>({});
  const all = c.items.every((it: ChoiceItem) => ans[it.id] === it.answer);
  return (
    <div className="grid two">
      {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Cena" eager /></div>}
      <div className="stack">
        {c.items.map((it: ChoiceItem) => (
          <div className="item" key={it.id}>
            <p style={{ fontWeight: 700 }} lang="en-GB">{it.prompt}</p>
            <div className="opts" role="radiogroup" aria-label={it.prompt}>
              {it.options.map((o) => {
                const picked = ans[it.id] === o;
                return <button key={o} className={`opt ${picked ? (o === it.answer ? 'right' : 'wrong') : ''}`} role="radio" aria-checked={picked} aria-pressed={picked} onClick={() => setAns({ ...ans, [it.id]: o })} lang="en-GB">{o}</button>;
              })}
            </div>
            {ans[it.id] && <div className={`fb ${ans[it.id] === it.answer ? 'ok' : 'bad'}`} aria-live="polite">{ans[it.id] === it.answer ? '✓ Sim!' : '✗ Tenta outra vez.'}</div>}
          </div>
        ))}
        <CompleteBar ready={all} done={done} onComplete={() => api.complete()} hint="Responde certo às perguntas para continuar." />
      </div>
    </div>
  );
}

/* ---------------- Vídeo ---------------- */
export function Video({ content: c, media, api, progress, done }: Props) {
  const m = media[`video:${c.video}`];
  const s = useSubmit(api, progress);
  const [watched, setWatched] = useState<boolean>(!!progress?.state?.watched || (m?.position ?? 0) > 0);
  return (
    <div className="stack">
      <p>{c.task_pt}</p>
      <VideoPlayer m={m} onEnded={() => { setWatched(true); api.save({ watched: true }); }} />
      {c.captionsNote_pt && <p className="small muted">ℹ️ {c.captionsNote_pt}</p>}
      {c.questions.length > 0 ? (
        <>
          <ChoiceItems items={c.questions} media={media} answers={s.answers} setAnswers={s.setAnswers} result={s.result} locked={!!s.result} />
          <SubmitBar s={s} total={c.questions.length} onRetry={() => { s.setResult(null); s.setAnswers({}); }} />
        </>
      ) : (
        <CompleteBar ready={watched} done={done} onComplete={() => api.complete({ watched: true })} hint="Vê o vídeo até ao fim (ou marca como visto)." />
      )}
      {!watched && c.questions.length === 0 && <button className="linkbtn" onClick={() => setWatched(true)}>Marcar como visto</button>}
    </div>
  );
}

/* ---------------- Lacunas ---------------- */
export function GapFill({ content: c, media, api, progress }: Props) {
  const s = useSubmit(api, progress);
  return (
    <div>
      {c.bank && <p className="row" aria-label="Palavras">{c.bank.map((b: string) => <span key={b} className="tag orange" lang="en-GB">{b}</span>)}</p>}
      {c.items.map((it: any, n: number) => {
        const fb = s.result?.items.find((x) => x.id === it.id);
        return (
          <div className="item row" key={it.id} style={{ alignItems: 'center' }}>
            <b>{n + 1}</b>
            {it.image && <div style={{ width: 64 }}><Img m={img(media, it.image)} alt={it.speaker ?? 'Imagem'} /></div>}
            <span lang="en-GB">
              {it.speaker && <span className="tag">{it.speaker}</span>} {it.before}
              <span className="gap">
                {it.options ? (
                  <select aria-label={`Resposta ${n + 1}`} value={s.answers[it.id] ?? ''} disabled={!!s.result} onChange={(e) => s.setAnswers({ ...s.answers, [it.id]: e.target.value })}>
                    <option value="">—</option>{it.options.map((o: string) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input type="text" aria-label={`Resposta ${n + 1}`} autoCapitalize="off" autoComplete="off" spellCheck={false} value={s.answers[it.id] ?? ''} disabled={!!s.result} onChange={(e) => s.setAnswers({ ...s.answers, [it.id]: e.target.value })} />
                )}
              </span>
              {it.after}
            </span>
            {fb && <span className={`fb ${fb.correct ? 'ok' : 'bad'}`} style={{ marginTop: 0 }}>{fb.correct ? '✓' : `✗ ${fb.expected}`}</span>}
          </div>
        );
      })}
      {c.note && <p className="small muted" lang="en-GB">{c.note}</p>}
      <SubmitBar s={s} total={c.items.length} onRetry={() => { s.setResult(null); s.setAnswers({}); }} />
    </div>
  );
}

/* ---------------- Escrita curta / ditado ---------------- */
export function Typed({ content: c, media, api, progress }: Props) {
  const s = useSubmit(api, progress);
  const m = aud(media, c.audio);
  const firstTry = !progress?.attempts && !s.result;
  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Imagem da actividade" eager /></div>}
        {m && !c.items.some((i: any) => typeof i.cue === 'number') && <PlayButton m={m} label="Ouvir o áudio" />}
        {m && c.transcriptAfter !== false && <Transcript m={m} locked={firstTry} />}
      </div>
      <div>
        {c.items.map((it: any) => {
          const fb = s.result?.items.find((x) => x.id === it.id);
          return (
            <div className="item" key={it.id}>
              <label htmlFor={`t-${it.id}`} lang="en-GB">{it.prompt}</label>
              <div className="row">
                {typeof it.cue === 'number' && <PlayButton m={aud(media, it.audio)} cue={it.cue} small />}
                <input id={`t-${it.id}`} type="text" inputMode={it.kind === 'number' ? 'numeric' : 'text'} autoCapitalize="off" autoComplete="off" spellCheck={false}
                  style={{ maxWidth: it.kind === 'number' ? 120 : undefined, flex: 1 }} placeholder={it.placeholder} lang="en-GB"
                  value={s.answers[it.id] ?? ''} disabled={!!s.result} onChange={(e) => s.setAnswers({ ...s.answers, [it.id]: e.target.value })} />
              </div>
              {fb && <div className={`fb ${fb.correct ? 'ok' : 'bad'}`}>{fb.correct ? '✓ Correcto.' : `✗ Resposta: ${fb.expected}`}</div>}
            </div>
          );
        })}
        <SubmitBar s={s} total={c.items.length} onRetry={() => { s.setResult(null); s.setAnswers({}); }} />
      </div>
    </div>
  );
}

/* ---------------- Ouvir e repetir / grelha de palavras ---------------- */
export function ListenRepeat({ content: c, media, api, done }: Props) {
  const m = aud(media, c.audio);
  const { play, stop } = useAudio();
  const [heard, setHeard] = useState<Set<number>>(new Set());
  const [cur, setCur] = useState<number | null>(null);
  const cues = m?.cues ?? [];
  const mark = (i: number) => setHeard((h) => new Set(h).add(i));
  const guided = async () => {
    for (let i = 0; i < cues.length; i++) {
      setCur(i); await play(m!, i); mark(i);
      await new Promise((r) => setTimeout(r, Math.max(1500, (cues[i].end - cues[i].start) * 1000 + 800))); // pausa para repetir
    }
    setCur(null);
  };
  const ready = cues.length > 0 && heard.size >= cues.length;
  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Cena" eager /></div>}
        {c.tip_pt && <div className="alert info small">{c.tip_pt}</div>}
      </div>
      <div className="stack">
        <div className="row">
          <button className="btn" onClick={guided} disabled={cur !== null}>▶ Ouvir e repetir (com pausas)</button>
          {cur !== null && <button className="btn ghost small" onClick={() => { stop(); setCur(null); }}>Parar</button>}
        </div>
        {c.words ? (
          <div className="wordgrid" lang="en-GB">
            {c.words.map((w: any) => (
              <button key={w.cue} className={cur === w.cue ? 'bubble playing' : ''} onClick={async () => { setCur(w.cue); await play(m!, w.cue); mark(w.cue); setCur(null); }} aria-label={`Ouvir ${w.sub ?? w.label}`}>
                <b>{w.label}</b>{w.sub && <span>{w.sub}</span>} {heard.has(w.cue) && <span aria-hidden>✓</span>}
              </button>
            ))}
          </div>
        ) : (
          <div lang="en-GB">
            {cues.map((q, i) => {
              const l = splitLine(q.text);
              return (
                <button key={i} className={`bubble ${i % 2 ? 'right' : ''} ${cur === i ? 'playing' : ''}`} style={{ display: 'block', width: '92%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                  onClick={async () => { setCur(i); await play(m!, i); mark(i); setCur(null); }}>
                  <span className="who">{l.s}</span>{l.t} {heard.has(i) && <span aria-label="ouvido">✓</span>}
                </button>
              );
            })}
          </div>
        )}
        <p className="small muted">Repete cada frase em voz alta durante a pausa. Toca numa frase para a ouvir outra vez.</p>
        <CompleteBar ready={ready} done={done} onComplete={() => api.complete()} hint={`Ouve todas as frases (${heard.size}/${cues.length}).`} />
      </div>
    </div>
  );
}

/* ---------------- Diálogo: modelo + role-play nos dois papéis ---------------- */
export function Dialogue({ content: c, media, api, done, progress }: Props) {
  const m = aud(media, c.audio);
  const { play, stop } = useAudio();
  const lines: { s: string; t: string }[] = useMemo(() => (m?.cues ? m.cues.map((q) => splitLine(q.text)) : c.lines ?? []), [m, c.lines]);
  const roles: string[] = c.roles ?? [...new Set(lines.map((l) => l.s))].slice(0, 2);
  const [checkAns, setCheckAns] = useState<string | null>(progress?.state?.check ?? null);
  const [shown, setShown] = useState(0);
  const [mode, setMode] = useState<'model' | 'role'>('model');
  const [role, setRole] = useState<string | null>(null);
  const [rpStep, setRpStep] = useState(0);
  const [rpRevealed, setRpRevealed] = useState(false);
  const [rolesDone, setRolesDone] = useState<string[]>(progress?.state?.rolesDone ?? []);
  const [cur, setCur] = useState<number | null>(null);
  const needCheck = !!c.check && !checkAns;

  const playAll = async () => {
    if (!m) return;
    for (let i = 0; i < lines.length; i++) { setCur(i); setShown((s) => Math.max(s, i + 1)); await play(m, i); }
    setCur(null);
  };
  // Role-play: a aplicação diz as falas do outro papel e pára nas do estudante.
  const runTo = async (from: number) => {
    let i = from;
    while (i < lines.length && lines[i].s !== role) {
      setRpStep(i + 1);
      if (m) { setCur(i); await play(m, i); setCur(null); } else await new Promise((r) => setTimeout(r, 900));
      i++;
    }
    setRpStep(i); setRpRevealed(false);
    if (i >= lines.length) finishRole();
  };
  const finishRole = () => {
    if (!role) return;
    const next = [...new Set([...rolesDone, role])];
    setRolesDone(next); api.save({ rolesDone: next });
  };
  useEffect(() => { if (mode === 'role' && role) { setRpStep(0); runTo(0); } /* eslint-disable-next-line */ }, [role, mode]);
  const needRoles = c.roleplay ? roles.every((r) => rolesDone.includes(r)) : shown >= lines.length;

  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Cena do diálogo" eager /></div>}
        {c.check && (
          <div className="item">
            <p style={{ fontWeight: 700 }} lang="en-GB">{c.check.prompt}</p>
            {m && <PlayButton m={m} label="Ouvir a cena" />}
            <div className="opts" style={{ marginTop: 8 }} role="radiogroup" aria-label={c.check.prompt}>
              {c.check.options.map((o: string) => (
                <button key={o} className={`opt ${checkAns === o ? (o === c.check.answer ? 'right' : 'wrong') : ''}`} role="radio" aria-checked={checkAns === o} aria-pressed={checkAns === o} lang="en-GB"
                  onClick={() => { setCheckAns(o); if (o === c.check.answer) api.save({ check: o }); }}>{o}</button>
              ))}
            </div>
            {checkAns && <div className={`fb ${checkAns === c.check.answer ? 'ok' : 'bad'}`}>{checkAns === c.check.answer ? '✓ Sim! Agora lê o diálogo.' : '✗ Ouve outra vez.'}</div>}
          </div>
        )}
        {!c.audio && <p className="small muted">ℹ️ Este diálogo não tem áudio aprovado: lê as falas.</p>}
        <Transcript m={m} locked={needCheck} lockedMsg="Responde à pergunta para ver as falas." />
      </div>
      <div className="stack">
        {!needCheck && (
          <>
            {c.roleplay && (
              <div className="row" role="tablist" aria-label="Modo">
                <button role="tab" aria-selected={mode === 'model'} className={`btn small ${mode === 'model' ? '' : 'ghost'}`} onClick={() => { stop(); setMode('model'); setRole(null); }}>1 · Modelo</button>
                <button role="tab" aria-selected={mode === 'role'} className={`btn small ${mode === 'role' ? '' : 'ghost'}`} onClick={() => { stop(); setMode('role'); }}>2 · Role-play</button>
              </div>
            )}
            {mode === 'model' ? (
              <>
                <div className="row">
                  {m && <button className="btn" onClick={playAll}>▶ Ouvir o diálogo</button>}
                  <button className="btn ghost" onClick={() => setShown(Math.min(lines.length, shown + 1))} disabled={shown >= lines.length}>Mostrar fala seguinte</button>
                </div>
                <div lang="en-GB" aria-live="polite">
                  {lines.slice(0, shown).map((l, i) => (
                    <div key={i} className={`bubble ${l.s === roles[1] ? 'right' : ''} ${cur === i ? 'playing' : ''}`}>
                      <span className="who">{l.s}</span>{l.t}
                      {m && <button className="linkbtn small" aria-label={`Ouvir: ${l.t}`} onClick={() => play(m, i)}>🔊</button>}
                    </div>
                  ))}
                </div>
                {c.roleplay && shown >= lines.length && <button className="btn orange" onClick={() => setMode('role')}>Fazer o role-play →</button>}
              </>
            ) : (
              <>
                <p>Escolhe o teu papel. A aplicação diz as outras falas e pára quando é a tua vez. Fala em voz alta e depois compara com o modelo.</p>
                <div className="row">
                  {roles.map((r) => (
                    <button key={r} className={`btn small ${role === r ? 'orange' : 'ghost'}`} onClick={() => { stop(); setRpStep(0); setRpRevealed(false); setRole(r); }}>
                      Sou {r} {rolesDone.includes(r) && '✓'}
                    </button>
                  ))}
                </div>
                {role && (
                  <div lang="en-GB" aria-live="polite">
                    {lines.slice(0, rpStep).map((l, i) => (
                      <div key={i} className={`bubble ${l.s === role ? 'right you' : ''} ${cur === i ? 'playing' : ''}`}><span className="who">{l.s === role ? `${l.s} (you)` : l.s}</span>{l.t}</div>
                    ))}
                    {rpStep < lines.length && lines[rpStep].s === role && (
                      <div className="bubble right you">
                        <span className="who">{role} (you) — a tua vez</span>
                        {!rpRevealed ? (
                          <><span lang="pt-PT">Diz a tua fala em voz alta…</span><div className="row" style={{ marginTop: 8 }}><button className="btn small" onClick={() => setRpRevealed(true)}>Já disse — ver modelo</button></div></>
                        ) : (
                          <>
                            <b>{lines[rpStep].t}</b>
                            <div className="row" style={{ marginTop: 8 }}>
                              {m && <button className="btn small ghost" onClick={() => play(m, rpStep)}>🔊 Ouvir modelo</button>}
                              <button className="btn small" onClick={() => runTo(rpStep + 1)}>Continuar</button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    {rpStep >= lines.length && rolesDone.includes(role) && <div className="alert ok">Papel «{role}» concluído. {roles.filter((r) => !rolesDone.includes(r)).length ? 'Agora troca de papel.' : 'Fizeste os dois papéis!'}</div>}
                  </div>
                )}
              </>
            )}
          </>
        )}
        <CompleteBar ready={!needCheck && needRoles} done={done} onComplete={() => api.complete({ rolesDone })}
          hint={c.roleplay ? `Faz o role-play nos dois papéis (${rolesDone.length}/${roles.length}).` : 'Vê o diálogo todo.'} />
      </div>
    </div>
  );
}

/* ---------------- Gramática ---------------- */
export function Grammar({ content: c, api, done }: Props) {
  const total = (c.panels?.length ?? 0) + (c.table ? 1 : 0) + (c.example ? 1 : 0);
  const [n, setN] = useState(1);
  let k = 0;
  const vis = () => ++k <= n;
  return (
    <div className="stack" lang="en-GB">
      {c.table && vis() && (
        <div className="tablewrap"><table className="data"><thead><tr>{c.table.head.map((h: string) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{c.table.rows.map((r: string[], i: number) => <tr key={i}>{r.map((x, j) => <td key={j}>{j === 0 ? <b>{x}</b> : x}</td>)}</tr>)}</tbody></table></div>
      )}
      {c.panels?.map((p: any) => vis() && (
        <div className="card" key={p.title}><h3 style={{ color: 'var(--orange-text)' }}>{p.title}</h3>{p.rows.map((r: string) => <p key={r} style={{ fontSize: '1.15rem', margin: '4px 0' }}>{r}</p>)}{p.note && <p className="small muted">{p.note}</p>}</div>
      ))}
      {c.example && vis() && <div>{c.example.map((l: any, i: number) => <div key={i} className={`bubble ${i % 2 ? 'right' : ''}`}><span className="who">{l.s}</span>{l.t}</div>)}</div>}
      {c.rule && n >= total && <div className="alert info">{c.rule}</div>}
      {n < total ? <button className="btn" onClick={() => setN(n + 1)} lang="pt-PT">Seguinte ({n}/{total})</button> : null}
      <CompleteBar ready={n >= total} done={done} onComplete={() => api.complete()} hint="Vê todos os exemplos." />
    </div>
  );
}

/* ---------------- Cartões (país / nacionalidade) ---------------- */
export function Flashcards({ content: c, media, api, done }: Props) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [seen, setSeen] = useState(1);
  const card = c.cards[i];
  const m = aud(media, c.audio);
  return (
    <div className="stack">
      <p className="small muted">{i + 1} / {c.cards.length}{card.label ? ` · ${card.label}` : ''}</p>
      <div className="media-frame"><Img m={img(media, card.image)} alt={card.label ?? 'Paisagem'} eager /></div>
      <div className="flash"><div className="face row" style={{ justifyContent: 'center' }}>
        {card.flag && <div style={{ width: 90 }}><Img m={img(media, card.flag)} alt={`Bandeira: ${card.front}`} /></div>}
        <div><div className="big" lang="en-GB">{card.front}</div><div className="small muted">country</div></div>
        {flip && <div><div className="big" lang="en-GB" style={{ color: 'var(--orange-text)' }}>{card.back}</div><div className="small muted">nationality</div></div>}
      </div></div>
      <div className="row">
        {!flip ? <button className="btn" onClick={() => setFlip(true)}>Virar: nacionalidade</button> : (typeof card.cue === 'number' && m && <PlayButton m={m} cue={card.cue} label="Ouvir" />)}
        {i < c.cards.length - 1 && <button className="btn ghost" onClick={() => { setI(i + 1); setFlip(false); setSeen(Math.max(seen, i + 2)); }}>Seguinte →</button>}
        {i > 0 && <button className="linkbtn" onClick={() => { setI(i - 1); setFlip(false); }}>← Anterior</button>}
      </div>
      <CompleteBar ready={seen >= c.cards.length && flip} done={done} onComplete={() => api.complete()} hint={`Vê todos os cartões (${seen}/${c.cards.length}).`} />
    </div>
  );
}

/* ---------------- Ficha de inscrição / crachá (+ troca de papel) ---------------- */
export function Form({ content: c, media, api, progress, done }: Props) {
  const s = useSubmit(api, progress);
  const { play } = useAudio();
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<'host' | 'swap'>(progress?.attempts ? 'swap' : 'host');
  const [swapI, setSwapI] = useState(0);
  const [swapShown, setSwapShown] = useState(false);
  const fields = c.steps.filter((x: any) => x.field);
  const st = c.steps[step];
  const say = async (l: any) => { const m = aud(media, l.audio); if (m && typeof l.cue === 'number') await play(m, l.cue); };
  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame"><Img m={img(media, c.image)} alt={`${c.host} e ${c.guest}`} eager /></div>}
        {phase === 'host' && (
          <div lang="en-GB" aria-live="polite">
            {c.steps.slice(0, step + 1).map((x: any, i: number) => (
              <div key={i}>
                <div className="bubble"><span className="who">{x.ask.s}</span>{x.ask.t}</div>
                {(i < step || s.result) && <div className="bubble right"><span className="who">{x.reply.s}</span>{x.reply.t}</div>}
              </div>
            ))}
            {!s.result && (
              <div className="row">
                {(st.ask.audio || st.reply.audio) && <button className="btn small" onClick={async () => { await say(st.ask); await say(st.reply); }}>▶ Ouvir pergunta e resposta</button>}
                {step < c.steps.length - 1 && <button className="btn small ghost" onClick={() => setStep(step + 1)}>Pergunta seguinte →</button>}
              </div>
            )}
            {!st.reply.audio && !s.result && <p className="small muted">Lê a resposta: <b lang="en-GB">{st.reply.t}</b></p>}
          </div>
        )}
      </div>
      <div className="stack">
        {phase === 'host' ? (
          <>
            <div className="badgeform"><div className="hd">{c.title}</div><div className="bd">
              {fields.map((x: any) => {
                const f = x.field; const fb = s.result?.items.find((i) => i.id === f.key);
                return (
                  <div className="field" key={f.key}>
                    <label htmlFor={`f-${f.key}`}>{f.label} {f.kind === 'spelling' && <span className="tag">soletração</span>}</label>
                    <input id={`f-${f.key}`} type="text" autoCapitalize="words" autoComplete="off" spellCheck={false} lang="en-GB" value={s.answers[f.key] ?? ''} disabled={!!s.result}
                      onChange={(e) => s.setAnswers({ ...s.answers, [f.key]: e.target.value })} aria-invalid={fb ? !fb.correct : undefined} />
                    {fb && <div className={`fb ${fb.correct ? 'ok' : 'bad'}`}>{fb.correct ? '✓ Correcto' : `✗ Correcção: ${fb.expected}`}</div>}
                  </div>
                );
              })}
            </div></div>
            <p className="small muted">Escreve enquanto ouves. A correcção aparece só depois de submeteres.</p>
            <SubmitBar s={s} total={fields.length} onRetry={() => { s.setResult(null); s.setAnswers({}); setStep(0); }} />
            {s.result && c.swap && <button className="btn orange" onClick={() => setPhase('swap')}>Trocar de papel →</button>}
          </>
        ) : (
          <>
            <h2>Trocar de papel: agora és o convidado</h2>
            {c.swap.card.first ? (
              <div className="guestcard"><Img m={media[`img:${c.swap.card.image}`]} alt={`Cartão: ${c.swap.card.first} ${c.swap.card.surname}, ${c.swap.card.country}`} /></div>
            ) : c.swap.card.image ? <div className="media-frame" style={{ maxWidth: 360 }}><Img m={img(media, c.swap.card.image)} alt="Crachá em branco" /></div> : null}
            {(() => {
              const qn = c.swap.questions[swapI];
              const last = swapI === c.swap.questions.length - 1;
              return (
                <div lang="en-GB">
                  <div className="bubble"><span className="who">{c.host}</span>{qn.t}</div>
                  {qn.audio && <PlayButton m={aud(media, qn.audio)} cue={qn.cue} label="Ouvir" small />}
                  {!swapShown ? <div className="row" style={{ marginTop: 8 }}><span lang="pt-PT" className="small muted">Responde em voz alta com os dados do cartão.</span><button className="btn small" onClick={() => setSwapShown(true)}>Já disse — ver modelo</button></div>
                    : <><div className="bubble right you"><span className="who">Model</span>{qn.model}</div>{!last && <button className="btn small" onClick={() => { setSwapI(swapI + 1); setSwapShown(false); }}>Seguinte →</button>}</>}
                  {last && swapShown && <div className="alert ok" lang="pt-PT">Fizeste os dois papéis.</div>}
                </div>
              );
            })()}
            <button className="linkbtn" onClick={() => setPhase('host')}>← Voltar à ficha</button>
          </>
        )}
        {done && <div className="alert ok">✓ Actividade concluída{progress?.score != null ? ` (${progress.score}/${progress.max_score})` : ''}.</div>}
      </div>
    </div>
  );
}

/* ---------------- Soletrar com cartões privados ---------------- */
export function SpellCards({ content: c, media, api, progress, done }: Props) {
  const [phase, setPhase] = useState<'model' | 'guest' | 'host'>('model');
  const [ci, setCi] = useState(0);
  const [sub, setSub] = useState(0); // 0 pergunta, 1 repetir, 2 confirmar
  const [shown, setShown] = useState(false);
  const [cardsDone, setCardsDone] = useState(0);
  const s = useSubmit(api, progress);
  const ask = aud(media, c.askAudio?.audio);
  const card = c.cards[ci];
  const spelled = card ? card.surname.split('').join(' – ') : '';
  const allDone = cardsDone >= c.cards.length || (ci === c.cards.length - 1 && sub === 2 && shown);
  const prompts = ['How do you spell your surname?', 'Can you say that again, please?', `${spelled}. Is that right?`];
  return (
    <div className="stack">
      <div className="row" role="tablist">
        {(['model', 'guest', ...(c.hostTask ? ['host'] : [])] as const).map((p, i) => (
          <button key={p} role="tab" aria-selected={phase === p} className={`btn small ${phase === p ? '' : 'ghost'}`} onClick={() => setPhase(p as any)}>
            {i + 1} · {p === 'model' ? 'Modelo' : p === 'guest' ? 'És o convidado' : 'És o anfitrião'}
          </button>
        ))}
      </div>
      {phase === 'model' && (
        <div lang="en-GB">
          {c.model.map((l: any, i: number) => <div key={i} className={`bubble ${l.s === 'B' ? 'right' : ''}`}><span className="who">Student {l.s}</span>{l.t}</div>)}
          <button className="btn" onClick={() => setPhase('guest')}>Praticar →</button>
        </div>
      )}
      {phase === 'guest' && card && (
        <div className="grid two">
          <div className="stack">
            <p className="small muted">Cartão {ci + 1} / {c.cards.length} — privado: só tu o vês.</p>
            <div className="guestcard"><Img m={media[`img:${card.image}`]} alt={`Cartão de convidado: ${card.first} ${card.surname}, ${card.country}`} /></div>
          </div>
          <div className="stack" lang="en-GB">
            <div className="bubble"><span className="who">Host</span>{prompts[sub]}</div>
            {ask && sub < 2 && <PlayButton m={ask} cue={c.askAudio.cues[sub]} label="Ouvir a pergunta" small />}
            {!shown ? (
              <div className="row"><span className="small muted" lang="pt-PT">{sub < 2 ? 'Soletra o apelido em voz alta.' : 'Confirma em voz alta.'}</span><button className="btn small" onClick={() => setShown(true)}>Já disse — ver modelo</button></div>
            ) : (
              <>
                <div className="bubble right you"><span className="who">You (model)</span>{sub < 2 ? `${spelled}.` : 'Yes, that’s right.'}</div>
                {sub < 2 ? <button className="btn small" onClick={() => { setSub(sub + 1); setShown(false); }}>Continuar</button>
                  : ci < c.cards.length - 1 ? <button className="btn small" onClick={() => { setCi(ci + 1); setSub(0); setShown(false); setCardsDone(Math.max(cardsDone, ci + 1)); }}>Novo cartão →</button>
                  : <div className="alert ok" lang="pt-PT">Todos os cartões feitos. {c.hostTask ? 'Agora és o anfitrião.' : ''}</div>}
              </>
            )}
          </div>
        </div>
      )}
      {phase === 'host' && c.hostTask && (
        <div className="item">
          <p>{c.hostTask.prompt}</p>
          <div className="row">
            <PlayButton m={aud(media, c.hostTask.audio)} cue={c.hostTask.cue} label="Ouvir o Alex" />
            <input type="text" aria-label="Apelido" autoCapitalize="characters" autoComplete="off" spellCheck={false} style={{ maxWidth: 220 }} value={s.answers.host ?? ''} disabled={!!s.result}
              onChange={(e) => s.setAnswers({ host: e.target.value })} lang="en-GB" />
          </div>
          {s.result && <div className={`fb ${s.result.items[0].correct ? 'ok' : 'bad'}`}>{s.result.items[0].correct ? '✓ Correcto: L – I – M – A. “Is that right?” — “Yes, that’s right.”' : `✗ É ${s.result.items[0].expected}.`}</div>}
          <SubmitBar s={s} total={1} onRetry={() => { s.setResult(null); s.setAnswers({}); }} />
        </div>
      )}
      {!c.hostTask && <CompleteBar ready={allDone} done={done} onComplete={() => api.complete()} hint={`Soletra todos os cartões (${cardsDone}/${c.cards.length}).`} />}
      {c.hostTask && done && <div className="alert ok">✓ Actividade concluída.</div>}
    </div>
  );
}

/* ---------------- Cartões de conversa (extensão; speaking sem avaliação automática) ---------------- */
export function SpeakingCards({ content: c, api, done, progress }: Props) {
  const [ci, setCi] = useState(0);
  const [qi, setQi] = useState(0);
  const [shown, setShown] = useState(false);
  const [rec, setRec] = useState<{ url: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const [micErr, setMicErr] = useState<string | null>(null);
  const mr = useRef<MediaRecorder | null>(null);
  const [answered, setAnswered] = useState<number>(progress?.state?.answered ?? 0);
  const card = c.cards[ci];
  const startRec = async () => {
    setMicErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream); mr.current = r;
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRec({ url: URL.createObjectURL(new Blob(chunks, { type: r.mimeType })) }); setRecording(false); };
      r.start(); setRecording(true);
    } catch { setMicErr('Microfone indisponível. Podes continuar sem gravar: responde em voz alta.'); }
  };
  const next = () => {
    setShown(false); setRec(null);
    const n = answered + 1; setAnswered(n); api.save({ answered: n });
    if (qi < card.questions.length - 1) setQi(qi + 1);
    else if (ci < c.cards.length - 1) { setCi(ci + 1); setQi(0); }
  };
  return (
    <div className="stack">
      <div className="row" role="tablist" aria-label="Cartões">
        {c.cards.map((k: any, i: number) => <button key={i} role="tab" aria-selected={i === ci} className={`btn small ${i === ci ? '' : 'ghost'}`} onClick={() => { setCi(i); setQi(0); setShown(false); setRec(null); }}>{k.student.replace('Student ', '')}</button>)}
      </div>
      <p className="small muted">{card.heading} · {card.student} · pergunta {qi + 1} de {card.questions.length}</p>
      <div className="qcard" lang="en-GB"><div className="q">{card.questions[qi]}</div></div>
      <p className="small">Responde em voz alta sobre a tua vida. Podes saltar perguntas que não se aplicam.</p>
      <div className="row">
        {typeof MediaRecorder !== 'undefined' && (recording
          ? <button className="btn small danger" onClick={() => mr.current?.stop()}>■ Parar gravação</button>
          : <button className="btn small ghost" onClick={startRec}>● Gravar (opcional)</button>)}
        {rec && <audio controls src={rec.url} aria-label="A tua gravação" />}
      </div>
      {micErr && <p className="small muted">{micErr}</p>}
      <p className="small muted">A gravação fica só neste dispositivo e não é avaliada.</p>
      {!shown ? <button className="btn" onClick={() => setShown(true)}>Ver modelo de estrutura</button>
        : <div className="bubble right you" lang="en-GB"><span className="who">Model structure</span>{card.models[qi]}</div>}
      <div className="row"><button className="btn ghost" onClick={next}>Seguinte pergunta / saltar →</button></div>
      {c.pairNote_pt && <p className="small muted">{c.pairNote_pt}</p>}
      <CompleteBar ready={answered >= 8} done={done} onComplete={() => api.complete({ answered })} hint={`Responde a pelo menos 8 perguntas (${Math.min(answered, 8)}/8).`} />
    </div>
  );
}

/* ---------------- I can… / desafio final ---------------- */
export function Checklist({ content: c, media, api, progress, done }: Props) {
  const [ticks, setTicks] = useState<boolean[]>(progress?.state?.ticks ?? c.items.map(() => false));
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => { if (left === null || left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return (
    <div className="grid two">
      <div className="stack">
        {c.image && <div className="media-frame" style={{ maxWidth: 420 }}><Img m={img(media, c.image)} alt="Imagem da actividade" eager /></div>}
        {c.timer_s && (
          <div className="row">
            <button className="btn" onClick={() => setLeft(c.timer_s)} disabled={left !== null && left > 0}>⏱ Começar ({c.timer_s} s)</button>
            {left !== null && <b aria-live="polite" style={{ fontSize: '1.4rem' }}>{left > 0 ? `${left} s` : 'Tempo!'}</b>}
          </div>
        )}
      </div>
      <div className="stack">
        {c.items.map((it: string, i: number) => (
          <label key={it} className="check card" style={{ padding: 12 }} lang="en-GB">
            <input type="checkbox" checked={ticks[i]} onChange={(e) => { const t = [...ticks]; t[i] = e.target.checked; setTicks(t); api.save({ ticks: t }); }} />
            <span>{it}</span>
          </label>
        ))}
        <p className="small muted">Auto-avaliação: não conta para a nota.</p>
        <CompleteBar ready={ticks.some(Boolean)} done={done} onComplete={() => api.complete({ ticks })} hint="Marca pelo menos um item." />
      </div>
    </div>
  );
}

/* ---------------- Revisão ---------------- */
export function Review({ content: c, api, done }: Props) {
  return (
    <div className="stack">
      <div className="grid two">{c.groups.map((g: any) => (
        <div className="card" key={g.title}><h3>{g.title}</h3><ul lang="en-GB" style={{ fontSize: '1.1rem' }}>{g.items.map((x: string) => <li key={x}>{x}</li>)}</ul></div>
      ))}</div>
      <CompleteBar ready done={done} onComplete={() => api.complete()} label="Revi tudo" />
    </div>
  );
}

/* ---------------- Adivinha a nacionalidade ---------------- */
export function Guess({ content: c, media, api, done }: Props) {
  const [tries, setTries] = useState<string[]>([]);
  const found = tries.includes(c.secret);
  const sec = c.options.find((o: any) => o.label === c.secret);
  return (
    <div className="grid two">
      <div className="stack">
        <div className="portrait"><Img m={img(media, c.image)} alt={c.character} eager /></div>
        <p className="small">{c.question_pt}</p>
      </div>
      <div className="stack">
        <div className="opts cols">
          {c.options.map((o: any) => (
            <button key={o.label} className={`opt ${tries.includes(o.label) ? (o.label === c.secret ? 'right' : 'wrong') : ''}`} disabled={found} onClick={() => setTries([...tries, o.label])} lang="en-GB">
              <div style={{ width: 60 }}><Img m={img(media, o.image)} alt="" /></div>Are you {o.label}?
            </button>
          ))}
        </div>
        <div lang="en-GB" aria-live="polite">
          {tries.map((t) => <div key={t}><div className="bubble right you"><span className="who">You</span>Are you {t}?</div>
            <div className="bubble"><span className="who">{c.character}</span>{t === c.secret ? 'Yes, I am.' : `No, I’m not. I’m from ${sec.country}.`}</div></div>)}
        </div>
        {found && <div className="alert ok">Descobriste: {c.character} is {c.secret}!</div>}
        <CompleteBar ready={found} done={done} onComplete={() => api.complete({ tries })} hint="Descobre a nacionalidade secreta." />
      </div>
    </div>
  );
}

/* ---------------- Escrita livre (sem nota automática) ---------------- */
export function Write({ content: c, media, api, progress, done }: Props) {
  const [vals, setVals] = useState<string[]>(progress?.state?.vals ?? c.fields.map(() => ''));
  const [shown, setShown] = useState(false);
  return (
    <div className="grid two">
      <div className="stack">{c.image && <div className="media-frame"><Img m={img(media, c.image)} alt="Imagem da actividade" eager /></div>}{c.note_pt && <p className="small muted">{c.note_pt}</p>}</div>
      <div className="stack">
        {c.fields.map((f: any, i: number) => (
          <div className="field" key={f.label}>
            <label htmlFor={`w-${i}`}>{f.label}</label>
            <div className="row" lang="en-GB">{f.prefix && <span>{f.prefix}</span>}
              <input id={`w-${i}`} type="text" style={{ flex: 1 }} placeholder={f.placeholder} value={vals[i]} onChange={(e) => { const v = [...vals]; v[i] = e.target.value; setVals(v); }} onBlur={() => api.save({ vals })} />
            </div>
          </div>
        ))}
        {vals.some((v) => v.trim()) && <div className="card" lang="en-GB"><b>O teu texto:</b> {c.fields.map((f: any, i: number) => vals[i] ? `${f.prefix} ${vals[i]}`.trim() + '. ' : '').join('')}</div>}
        {!shown ? <button className="btn ghost" onClick={() => setShown(true)}>Comparar com o modelo</button>
          : <div className="bubble right you" lang="en-GB"><span className="who">Model</span>{c.model.map((m: string) => <div key={m}>{m}</div>)}</div>}
        <p className="small muted">Diz o teu texto em voz alta sem ler.</p>
        <CompleteBar ready={vals.some((v) => v.trim())} done={done} onComplete={() => api.complete({ vals })} hint="Escreve pelo menos uma linha." />
      </div>
    </div>
  );
}

export const REGISTRY: Record<string, (p: Props) => React.ReactNode> = {
  intro: Intro, reveal: Reveal, speak: Speak, video: Video, choice: Choice, gapfill: GapFill, typed: Typed, listen_repeat: ListenRepeat,
  dialogue: Dialogue, grammar: Grammar, flashcards: Flashcards, form: Form, spell_cards: SpellCards, speaking_cards: SpeakingCards,
  checklist: Checklist, review: Review, guess: Guess, write: Write,
};
