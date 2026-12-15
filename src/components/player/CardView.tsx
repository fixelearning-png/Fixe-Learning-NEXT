'use client';
// Um cartão de cada vez: tocar na resposta → verde/vermelho → avança sozinho.
import { useEffect, useRef, useState } from 'react';
import type { MediaInfo } from '@/lib/content';
import type { Card, CheckResult } from '@/lib/cards';
import { Tr } from '@/components/i18n';
import { Img, useAudio, VideoPlayer } from './media';

export type CardDone = { given?: unknown; correct?: boolean };
type Props = {
  card: Card;
  media: Record<string, MediaInfo>;
  check: (cardId: string, answer: unknown) => Promise<CheckResult>;
  onDone: (r: CardDone) => void;
};

const norm = (s: unknown) => String(s ?? '').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?,]+$/g, '');
const aud = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`audio:${k}`] : undefined);
const img = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`img:${k}`] : undefined);
const PORTRAIT = /\/(alex|mia|nia|beatriz|mateus|teacher_carlos|joana|paulo|portrait_\w+|frame_\w+)$/;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Botão de áudio redondo (no canto da imagem ou ao lado da frase). */
function AudioFab({ m, cue, corner, autoplay }: { m?: MediaInfo; cue?: number; corner?: boolean; autoplay?: boolean }) {
  const { play, stop, playing } = useAudio();
  const key = m ? `${m.id}:${typeof cue === 'number' ? cue : 'all'}` : '';
  useEffect(() => { if (m && autoplay) play(m, cue); return () => stop(); /* eslint-disable-next-line */ }, []);
  if (!m) return null;
  const on = playing === key;
  return (
    <button type="button" className={`audiofab ${corner ? 'corner' : ''} ${on ? 'on' : ''}`} aria-label={on ? 'Stop' : 'Listen'} onClick={() => (on ? stop() : play(m, cue))}>
      <span aria-hidden>{on ? '■' : '🔊'}</span>
    </button>
  );
}

function Picture({ card, media, audioCorner }: { card: Card; media: Record<string, MediaInfo>; audioCorner?: boolean }) {
  if (!card.image) return null;
  const portrait = PORTRAIT.test(card.image) || card.image.includes('flag');
  return (
    <div className={`cardpic ${portrait ? 'portrait' : ''}`}>
      <Img m={img(media, card.image)} alt="" eager />
      {audioCorner && <AudioFab m={aud(media, card.audio)} cue={card.cue} corner autoplay={card.autoplay} />}
    </div>
  );
}

/** Falas (diálogo). `progressive`: aparecem uma a uma enquanto o áudio toca. */
function Bubbles({ list, media, progressive, onFinished }: { list: NonNullable<Card['bubbles']>; media: Record<string, MediaInfo>; progressive?: boolean; onFinished?: () => void }) {
  const { play } = useAudio();
  const withAudio = list.some((b) => b.audio);
  const [shown, setShown] = useState(progressive && withAudio ? 0 : list.length);
  const [cur, setCur] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (progressive && withAudio) {
        for (let i = 0; i < list.length && alive; i++) {
          setShown(i + 1); const b = list[i]; const m = aud(media, b.audio);
          if (m) { setCur(i); await play(m, b.cue); } else await wait(1200);
        }
        if (alive) { setCur(null); onFinished?.(); }
      } else if (list.length === 1 && list[0].audio) {
        const m = aud(media, list[0].audio); if (m) { setCur(0); await play(m, list[0].cue); if (alive) setCur(null); }
        onFinished?.();
      } else onFinished?.();
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const roles = [...new Set(list.map((b) => b.s).filter(Boolean))];
  return (
    <div className="bubbles" lang="en-GB" aria-live="polite">
      {list.slice(0, shown).map((b, i) => (
        <div key={i} className={`bubble ${roles.indexOf(b.s) === 1 ? 'right' : ''} ${cur === i ? 'playing' : ''}`}>
          {b.s && <span className="who">{b.s}</span>}<Tr en={b.t} pt={b.t_pt} block />
          {b.audio && aud(media, b.audio) && cur === null && <button className="linkbtn replay" aria-label="Listen again" onClick={() => play(aud(media, b.audio)!, b.cue)}>🔊</button>}
        </div>
      ))}
    </div>
  );
}

function Feedback({ ok, res, extra }: { ok: boolean; res?: CheckResult | null; extra?: string }) {
  return (
    <div className={`fbbar ${ok ? 'ok' : 'bad'}`} role="status" aria-live="assertive">
      <b>{ok ? '✓ Correct!' : '✗ Correct answer:'}</b>
      {!ok && res?.expected && <span className="exp" lang="en-GB"> {res.fixed ?? res.expected}</span>}
      {extra && <div className="model" lang="en-GB">{extra}</div>}
      {res?.explain && <div className="small"><Tr en={res.explain} pt={res.explain_pt} /></div>}
    </div>
  );
}

function ContinueBtn({ onClick, disabled, label = 'Continue' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return <div className="cardfoot"><button className="btn orange big" onClick={onClick} disabled={disabled} autoFocus>{label}</button></div>;
}

export default function CardView({ card, media, check, onDone }: Props) {
  const { play, stop } = useAudio();
  const [picked, setPicked] = useState<string[]>([]);
  const [res, setRes] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(!card.progressive);
  const [ticks, setTicks] = useState<boolean[]>((card.items ?? []).map(() => false));
  const [left, setLeft] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const doneRef = useRef(false);
  const finish = (r: CardDone, delay = 0) => { if (doneRef.current) return; doneRef.current = true; setTimeout(() => { stop(); onDone(r); }, delay); };
  useEffect(() => { if (left === null || left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  // Ouvir e repetir: toca, pausa para repetir e avança sozinho.
  useEffect(() => {
    if (card.kind !== 'listen') return;
    let alive = true;
    const m = aud(media, card.audio);
    (async () => {
      await wait(250);
      if (m) { const seg = typeof card.cue === 'number' ? m.cues?.[card.cue] : undefined; await play(m, card.cue); if (alive) setReveal(true); await wait(Math.max(1400, ((seg ? seg.end - seg.start : 1.5) * 1000) + 900)); }
      else await wait(1500);
      if (alive) finish({});
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = async (given: unknown) => {
    if (busy || res) return;
    setBusy(true);
    let r: CheckResult;
    try { r = await check(card.id, given); } catch { r = { correct: true, expected: '' }; }
    setRes(r); setBusy(false);
    const m = aud(media, card.after?.audio);
    if (m) await play(m, card.after?.cue); // modelo em áudio depois da resposta
    finish({ given, correct: r.correct }, r.correct ? (m ? 700 : 1300) : 2800);
  };

  const isRight = (label: string) => !!res && (card.multi ? (res.expected.split(', ').map(norm)).includes(norm(label)) : norm(res.expected) === norm(label));
  const pickedReply = card.options?.find((o) => o.label === picked[0])?.reply;

  // ---------- cartões ----------
  if (card.kind === 'video') {
    return (
      <div className="cardbody">
        <VideoPlayer m={media[`video:${card.video}`]} onEnded={() => finish({}, 400)} />
        <ContinueBtn onClick={() => finish({})} />
      </div>
    );
  }

  if (card.kind === 'listen') {
    return (
      <div className="cardbody center">
        {card.image && <Picture card={card} media={media} />}
        {card.big ? <div className="bigword" lang="en-GB"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</div>
          : card.bubbles && <div className="bubbles" lang="en-GB">{card.bubbles.map((b, i) => <div key={i} className="bubble playing">{b.s && <span className="who">{b.s}</span>}{b.t}</div>)}</div>}
        <div className={`repeatcue ${reveal ? 'on' : ''}`} aria-live="polite"><span aria-hidden>🗣</span> Repeat</div>
        <button className="linkbtn" onClick={() => { const m = aud(media, card.audio); if (m) play(m, card.cue); }}>🔊</button>
      </div>
    );
  }

  if (card.kind === 'checklist') {
    return (
      <div className="cardbody">
        <div className="grid two">
          {card.image && <Picture card={card} media={media} />}
          <div className="stack">
            {card.timer && <div className="row"><button className="btn" onClick={() => setLeft(card.timer!)} disabled={left !== null && left > 0}>⏱ {card.timer} s</button>{left !== null && <b className="timer">{left > 0 ? `${left} s` : 'Time!'}</b>}</div>}
            {card.items!.map((it, i) => (
              <button key={it} className={`opt tick ${ticks[i] ? 'right' : ''}`} aria-pressed={ticks[i]} lang="en-GB" onClick={() => setTicks(ticks.map((t, j) => (j === i ? !t : t)))}>{ticks[i] ? '✓ ' : ''}{it}</button>
            ))}
          </div>
        </div>
        <ContinueBtn onClick={() => finish({ given: ticks })} />
      </div>
    );
  }

  if (card.kind === 'info' || card.kind === 'prompt') {
    return (
      <div className="cardbody">
        {card.image && <Picture card={card} media={media} audioCorner={!card.bubbles && !!card.audio} />}
        {card.card && <RoleCard c={card.card} />}
        {card.title && <h2 className="cardtitle" lang="en-GB">{card.title}</h2>}
        {card.big && <div className="bigword" lang="en-GB"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</div>}
        {card.goals && <ul className="goals" lang="en-GB">{card.goals.map((g) => <li key={g}>{g}</li>)}</ul>}
        {card.table && <div className="tablewrap"><table className="data big" lang="en-GB"><thead><tr>{card.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{card.table.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{j === 0 ? <b>{x}</b> : x}</td>)}</tr>)}</tbody></table></div>}
        {card.rows && <div className="chips" lang="en-GB">{card.rows.map((r) => <span key={r} className="chip">{r}</span>)}</div>}
        {card.bubbles && <Bubbles list={card.bubbles} media={media} progressive={card.progressive} onFinished={() => setReady(true)} />}
        {card.text && <p><Tr en={card.text} pt={card.text_pt} block /></p>}
        {card.note && <p className="note" lang="en-GB">{card.note}</p>}
        {card.kind === 'prompt' && reveal && card.model && <div className="fbbar ok"><b>Model:</b> <span lang="en-GB">{card.model}</span></div>}
        <ContinueBtn disabled={!ready} label={card.goals ? 'Start' : 'Continue'}
          onClick={() => { if (card.kind === 'prompt' && card.model && !reveal) { setReveal(true); finish({}, 2200); } else finish({}); }} />
      </div>
    );
  }

  if (card.kind === 'type') {
    const st = res ? (res.correct ? 'right' : 'wrong') : '';
    return (
      <div className="cardbody">
        <div className="grid two">
          <div className="stack">
            {card.image && <Picture card={card} media={media} audioCorner={!card.bubbles && !!card.audio} />}
            {!card.image && !card.bubbles && card.audio && <div className="center"><AudioFab m={aud(media, card.audio)} cue={card.cue} autoplay={card.autoplay} /></div>}
            {card.card && <RoleCard c={card.card} />}
          </div>
          <div className="stack">
            {card.bubbles && <Bubbles list={card.bubbles} media={media} progressive={card.progressive} onFinished={() => setReady(true)} />}
            {card.prompt && <p className="prompt"><Tr en={card.prompt} pt={card.prompt_pt} block /></p>}
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(text); }} className="typebox">
              <label htmlFor={`in-${card.id}`}>{card.input?.label}</label>
              <div className="row nowrap">
                {card.input?.prefix && <span className="prefix" lang="en-GB">{card.input.prefix}</span>}
                <input id={`in-${card.id}`} className={`bigin ${st}`} type="text" inputMode={card.input?.kind === 'number' ? 'numeric' : 'text'} autoComplete="off" autoCapitalize="sentences" spellCheck={false}
                  lang="en-GB" placeholder={card.input?.placeholder} value={text} onChange={(e) => setText(e.target.value)} disabled={!!res} autoFocus />
              </div>
              {!res && <button className="btn orange big" disabled={!text.trim() || busy}>{busy ? <span className="loading" aria-hidden /> : 'Check'}</button>}
            </form>
            {res && (res.correct
              ? <div className="fbbar ok" role="status"><b>✓ {res.expected ? 'Good!' : 'Correct!'}</b>{res.expected && <div lang="en-GB">Model: {res.expected}</div>}</div>
              : <Feedback ok={false} res={res} />)}
          </div>
        </div>
      </div>
    );
  }

  // choice
  return (
    <div className="cardbody">
      <div className={card.image || card.card || card.passage ? 'grid two' : 'stack'}>
        {(card.image || card.card || card.passage) && (
          <div className="stack">
            <Picture card={card} media={media} audioCorner={!card.bubbles && !!card.audio} />
            {card.card && <RoleCard c={card.card} />}
            {card.passage && <div className="stack">{card.passage.map((p, i) => <div key={i} className="passage row nowrap" lang="en-GB">{p.image && <div style={{ width: 72, flex: '0 0 72px' }}><Img m={img(media, p.image)} alt="" /></div>}<div>{p.lines.map((l) => <div key={l}>{l}</div>)}</div></div>)}</div>}
          </div>
        )}
        <div className="stack">
          {!card.image && !card.bubbles && card.audio && <div className="center"><AudioFab m={aud(media, card.audio)} cue={card.cue} autoplay={card.autoplay} /></div>}
          {card.big && <div className="bigword" lang="en-GB"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</div>}
          {card.bubbles && card.bubbles.length > 0 && <Bubbles list={card.bubbles} media={media} />}
          {card.gap ? (
            <p className="prompt gapline" lang="en-GB">{card.prompt && <span className="who">{card.prompt}</span>} {card.gap.before} <span className={`slot ${res ? (res.correct ? 'right' : 'wrong') : ''}`}>{res ? (res.correct ? picked[0] : res.expected) : picked[0] ?? ' '}</span> {card.gap.after}</p>
          ) : card.prompt && <p className="prompt"><Tr en={card.prompt} pt={card.prompt_pt} block /></p>}
          <div className={`opts ${card.options!.some((o) => o.image) ? 'imgs' : card.options!.every((o) => o.label.length < 14) ? 'cols' : ''}`} role="group" aria-label={card.prompt ?? 'Options'}>
            {card.options!.map((o) => {
              const sel = picked.includes(o.label);
              const cls = res ? (isRight(o.label) ? 'right' : sel ? 'wrong' : 'dim') : sel ? 'sel' : '';
              return (
                <button key={o.label} type="button" className={`opt ${cls}`} disabled={!!res || busy} aria-pressed={sel} lang="en-GB"
                  onClick={() => { if (card.multi) setPicked(sel ? picked.filter((x) => x !== o.label) : [...picked, o.label]); else { setPicked([o.label]); answer(o.label); } }}>
                  {o.image && <span className="optimg"><Img m={img(media, o.image)} alt="" /></span>}
                  <span>{o.label}</span>
                </button>
              );
            })}
          </div>
          {card.multi && !res && <button className="btn orange big" disabled={!picked.length || busy} onClick={() => answer(picked)}>Check</button>}
          {res && <Feedback ok={res.correct} res={res} extra={pickedReply ?? card.model} />}
        </div>
      </div>
    </div>
  );
}

function RoleCard({ c }: { c: { title: string; lines: string[] } }) {
  return <div className="badgeform"><div className="hd">{c.title.toUpperCase()}</div><div className="bd" lang="en-GB">{c.lines.map((l) => <div key={l} className="badgeline">{l}</div>)}</div></div>;
}
