'use client';
// Um cartão de cada vez, estilo Duolingo, para um beginner que estuda sozinho.
// Regras: uma só tarefa por cartão (instrução-padrão com sticker) · a pergunta é sempre maior do que os botões ·
// tocar responde logo · feedback só com cor, ✓/✗ e som (sem caixas «Correct»/«Wrong») · no erro, a opção certa fica
// verde ao mesmo tempo · ouve-se sempre a frase completa e certa, nunca a opção errada · barra de tempo fina na base.
import { useEffect, useRef, useState } from 'react';
import type { MediaInfo } from '@/lib/content';
import type { Card, CheckResult } from '@/lib/cards';
import { Tr } from '@/components/i18n';
import Sticker from '@/components/Sticker';
import { hasPhrase, voiceFor } from '@/lib/phrases';
import { avatarFor, CARD_INFO } from '@/lib/people';

// Último cartão apresentado sozinho: o mesmo cartão em degraus seguidos não volta a ser apresentado.
let introduced: string | undefined;
import { Img, useAudio, VideoPlayer } from './media';
import { sfx } from './sfx';
import Mic from './Mic';

export type CardDone = { given?: unknown; correct?: boolean };
type Props = {
  card: Card;
  activityId?: string;
  media: Record<string, MediaInfo>;
  check: (cardId: string, answer: unknown) => Promise<CheckResult>;
  onDone: (r: CardDone) => void;
};

const norm = (s: unknown) => String(s ?? '').replace(/[’‘´]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?,]+$/g, '');
const aud = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`audio:${k}`] : undefined);
const img = (media: Record<string, MediaInfo>, k?: string) => (k ? media[`img:${k}`] : undefined);
const PORTRAIT = /\/(alex|mia|nia|beatriz|mateus|teacher_carlos|joana|paulo|portrait_\w+|frame_\w+)$/;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const capped = (p: Promise<void>, ms: number) => Promise.race([p, wait(ms)]);
const RIGHT_MS = 1600;
const WRONG_MS = 4200; // tempo para ver a resposta certa

/** Texto que se ouve ao tocar (gravação da aula ou frase gravada). Sem gravação, é texto normal. */
function Say({ text, audio, cue, media, className, children }: { text: string; audio?: string; cue?: number; media: Record<string, MediaInfo>; className?: string; children?: React.ReactNode }) {
  const { play, say, playing } = useAudio();
  const m = aud(media, audio);
  if (!m && !hasPhrase(text)) return <span className={className}>{children ?? text}</span>;
  const on = m ? playing === `${m.id}:${typeof cue === 'number' ? cue : 'all'}` : playing === `tts:${text}`;
  const go = () => (m ? play(m, cue) : say(text, text));
  return (
    <span role="button" tabIndex={0} className={`say ${on ? 'on' : ''} ${className ?? ''}`} lang="en-GB" title="Listen"
      onClick={(e) => { e.stopPropagation(); go(); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}>
      {children ?? text}
    </span>
  );
}

/** Botão de áudio (sticker) no canto da imagem. */
function AudioFab({ m, cue, corner, autoplay }: { m?: MediaInfo; cue?: number; corner?: boolean; autoplay?: boolean }) {
  const { play, stop, playing } = useAudio();
  const key = m ? `${m.id}:${typeof cue === 'number' ? cue : 'all'}` : '';
  useEffect(() => { if (m && autoplay) play(m, cue); return () => stop(); /* eslint-disable-next-line */ }, []);
  if (!m) return null;
  const on = playing === key;
  return (
    <button type="button" className={`audiofab ${corner ? 'corner' : ''} ${on ? 'on' : ''}`} aria-label={on ? 'Stop' : 'Listen again'} onClick={() => (on ? stop() : play(m, cue))}>
      <Sticker name="audio" size={60} tone={on ? 'orange' : 'navy'} />
    </button>
  );
}

function Picture({ card, media, audioCorner }: { card: Card; media: Record<string, MediaInfo>; audioCorner?: boolean }) {
  if (!card.image) return null;
  const portrait = PORTRAIT.test(card.image) || card.image.includes('flag');
  const idcard = /\/g?card_/.test(card.image); // cartão Fixe Learning (nome, país…): mostra-se inteiro
  return (
    <div className={`cardpic ${idcard ? 'idcard' : portrait ? 'portrait' : 'wide'} ${/badge/.test(card.image) ? 'badgepic' : ''}`}>
      <Img m={img(media, card.image)} alt="" eager />
      {audioCorner && <AudioFab m={aud(media, card.audio)} cue={card.cue} corner autoplay={card.autoplay ?? true} />}
    </div>
  );
}

/** Falas: tocar numa fala toca o áudio dessa fala. `progressive`: aparecem enquanto o áudio toca. */
function Bubbles({ list, media, progressive, onFinished }: { list: NonNullable<Card['bubbles']>; media: Record<string, MediaInfo>; progressive?: boolean; onFinished?: () => void }) {
  const { play, say, playing } = useAudio();
  const withAudio = list.some((b) => b.audio || hasPhrase(b.t));
  const [shown, setShown] = useState(progressive && withAudio ? 0 : list.length);
  const [cur, setCur] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      if (progressive && withAudio) {
        for (let i = 0; i < list.length && alive; i++) {
          setShown(i + 1); const b = list[i]; const m = aud(media, b.audio);
          setCur(i);
          if (m) await play(m, b.cue); else await capped(say(b.t, b.t, voiceFor(b.s)), 7000);
        }
        if (alive) { setCur(null); onFinished?.(); }
      } else if (list.length === 1) {
        const b = list[0]; const m = aud(media, b.audio);
        setCur(0);
        if (m) await play(m, b.cue); else await capped(say(b.t, b.t, voiceFor(b.s)), 7000);
        if (alive) setCur(null);
        onFinished?.();
      } else onFinished?.();
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const roles = [...new Set(list.map((b) => b.s).filter(Boolean))];
  return (
    <div className="bubbles" lang="en-GB" aria-live="polite">
      {list.slice(0, shown).map((b, i) => {
        const m = aud(media, b.audio);
        const on = cur === i || (m ? playing === `${m.id}:${b.cue ?? 'all'}` : playing === `tts:${b.t}`);
        return (
          <button type="button" key={i} className={`bubble tap ${roles.indexOf(b.s) === 1 ? 'right' : ''} ${on ? 'playing' : ''}`}
            onClick={() => (m ? play(m, b.cue) : say(b.t, b.t, voiceFor(b.s)))} aria-label={`Listen: ${b.t}`}>
            {b.s && <span className="who">{b.s}</span>}<Tr en={b.t} pt={b.t_pt} block />
          </button>
        );
      })}
    </div>
  );
}

function ContinueBtn({ onClick, disabled, label = 'Continue' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return <div className="cardfoot"><button className="btn orange contbtn" onClick={onClick} disabled={disabled} autoFocus>{label}</button></div>;
}

/** Linha fina na base do cartão: vai esvaziando até passar ao seguinte. */
const Timeline = ({ ms, ok }: { ms: number; ok: boolean }) => <span className={`timeline ${ok ? 'ok' : 'bad'}`} style={{ animationDuration: `${ms}ms` }} aria-hidden />;

export default function CardView(props: Props) {
  return props.card.kind === 'speak' ? <SpeakCard {...props} /> : props.card.rollup ? <RollupCard {...props} /> : props.card.tiles ? <TilesCard {...props} /> : <CardInner {...props} />;
}

/** Grelha de palavras (ex.: números 0–10): cada cartão diz só a sua palavra; «Listen to all» toca todas de seguida. */
function TilesCard({ card, media, onDone }: Props) {
  const { play, stop } = useAudio();
  const tiles = card.tiles ?? [];
  const m = aud(media, card.audio);
  const [cur, setCur] = useState<number | null>(null);
  const [heard, setHeard] = useState<Set<number>>(new Set());
  const run = useRef(0);
  useEffect(() => () => { run.current++; stop(); }, [stop]);
  const one = async (i: number) => {
    const my = ++run.current; stop(); setCur(i); setHeard((h) => new Set(h).add(i));
    if (m) await play(m, tiles[i].cue);
    if (run.current === my) setCur(null);
  };
  const all = async () => {
    const my = ++run.current; stop();
    for (let i = 0; i < tiles.length && run.current === my; i++) {
      setCur(i); setHeard((h) => new Set(h).add(i));
      if (m) await play(m, tiles[i].cue); else await wait(800);
      await wait(250);
    }
    if (run.current === my) setCur(null);
  };
  return (
    <div className="cardbody tilescard" lang="en-GB">
      <div className="tilegrid">
        {tiles.map((t, i) => (
          <button key={i} type="button" className={`tile ${cur === i ? 'on' : ''} ${heard.has(i) ? 'heard' : ''}`} onClick={() => one(i)} aria-label={t.sub ?? t.label}>
            <span className="tbig">{t.label}</span>{t.sub && <span className="tsub">{t.sub}</span>}
          </button>
        ))}
      </div>
      <div className="chatbar">
        <button type="button" className="btn ghost listenall" onClick={all}><Sticker name="audio" size={24} tone="line" /> Listen to all</button>
        <span className="grow" />
        <ContinueBtn onClick={() => { run.current++; stop(); onDone({}); }} />
      </div>
    </div>
  );
}

/** Guião da conversa completa ao lado da foto: cada fala acende enquanto toca e o texto sobe devagar. */
function RollupCard({ card, media, onDone }: Props) {
  const { play, stop } = useAudio();
  const lines = card.bubbles ?? [];
  const [cur, setCur] = useState(-1);
  const [run, setRun] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; stop(); }, [stop]);
  useEffect(() => {
    let off = false;
    (async () => {
      await wait(400);
      for (let i = 0; i < lines.length && !off && alive.current; i++) {
        setCur(i);
        const m = aud(media, lines[i].audio);
        if (m) await play(m, lines[i].cue); else await wait(1800);
        await wait(250);
      }
      if (!off && alive.current) setCur(lines.length);
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${Math.min(cur, lines.length - 1)}"]`);
    if (el && box.current) box.current.scrollTo({ top: Math.max(0, el.offsetTop - box.current.clientHeight / 3), behavior: 'smooth' });
  }, [cur, lines.length]);
  return (
    <div className="cardbody rollup" lang="en-GB">
      <div className={card.image ? 'split' : 'solo'}>
        {card.image && <div className="media"><Picture card={card} media={media} /></div>}
        <div className="rollbox" ref={box}>
          {lines.map((l, i) => (
            <p key={i} data-i={i} className={`rollline ${i === cur ? 'on' : i < cur ? 'past' : ''}`}>{l.s && <b>{l.s}</b>}<span>{l.t}</span></p>
          ))}
        </div>
      </div>
      <div className="chatbar">
        <button type="button" className="iconbtn" onClick={() => { stop(); setCur(-1); setRun((n) => n + 1); }} aria-label="Listen again" title="Listen again · Ouvir outra vez"><Sticker name="mistakes" size={28} tone="line" /></button>
        <span className="grow" />
        <ContinueBtn onClick={() => { stop(); onDone({}); }} />
      </div>
    </div>
  );
}

function CardInner({ card, media, check, onDone }: Props) {
  const { play, say, stop } = useAudio();
  const [picked, setPicked] = useState<string[]>([]);
  const [res, setRes] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(!card.progressive);
  const [ticks, setTicks] = useState<boolean[]>((card.items ?? []).map(() => false));
  const [left, setLeft] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const [hold, setHold] = useState(0);
  const [step, setStep] = useState(!card.rows?.some((r) => r.includes(' → ')));
  const doneRef = useRef(false);
  const micUsed = useRef(false);
  const doneArgs = useRef<CardDone>({});
  const [repeat, setRepeat] = useState<{ line: string; hear: () => Promise<void> } | null>(null);
  const [micOn, setMicOn] = useState(false);
  // Quando o aluno sai do cartão (avança, muda de actividade pelo menu, vai ao painel), tudo o que estava pendente pára:
  // o som deixa de tocar e as sequências (frase certa, «Repeat», diálogo) não continuam no ecrã seguinte nem o fazem avançar.
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop(); window.dispatchEvent(new CustomEvent('fl-repeat', { detail: { on: false } })); }; /* eslint-disable-next-line */ }, []);
  const finish = (r: CardDone, delay = 0) => { if (doneRef.current || !alive.current) return; doneRef.current = true; setTimeout(() => { if (!alive.current) return; stop(); onDone(r); }, delay); };
  useEffect(() => { if (left === null || left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);

  // Ao abrir, ouve-se o conteúdo principal (a palavra grande ou a pergunta), nunca a instrução.
  useEffect(() => {
    if ((card.kind !== 'choice' && card.kind !== 'type') || card.audio || card.bubbles?.length) return;
    const t = setTimeout(() => { if (card.big) say(card.big, card.big); else if (card.prompt && (!card.gap || /\?$/.test(card.prompt))) say(card.prompt, card.prompt); }, 350); // num espaço por completar só se lê a pergunta (a frase daria a resposta)
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gramática: lê cada frase; nas frases em dois passos (The car → It) mostra o segundo passo depois.
  useEffect(() => {
    if (card.kind !== 'info' || !card.rows?.length) return;
    let alive = true;
    (async () => {
      await wait(400);
      for (const r of card.rows!) { const [a, b] = r.split(' → '); if (!alive) return; await capped(say(a, a), 6000); if (b) { await wait(500); if (!alive) return; setStep(true); await capped(say(b, b), 6000); } }
      if (alive) setStep(true);
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ouvir e repetir: toca, pausa para repetir e avança sozinho.
  useEffect(() => {
    if (card.kind !== 'listen') return;
    let alive = true;
    const m = aud(media, card.audio);
    (async () => {
      await wait(250);
      if (m) { const seg = typeof card.cue === 'number' ? m.cues?.[card.cue] : undefined; await play(m, card.cue); if (alive) setReveal(true); const ms = Math.max(2600, ((seg ? seg.end - seg.start : 1.5) * 1000) + 1800); if (alive) setHold(ms); await wait(ms); }
      else { setReveal(true); await wait(1500); }
      if (alive && !micUsed.current) finish({});
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = async (given: unknown) => {
    if (busy || res) return;
    setBusy(true);
    let r: CheckResult;
    try { r = await check(card.id, given); } catch { r = { correct: true, expected: '' }; }
    if (!alive.current) return;
    const free = card.kind === 'type' && r.correct && !!r.expected; // escrita livre: sem certo/errado
    if (!free) (r.correct ? sfx.correct : sfx.wrong)();
    const ms = r.correct ? RIGHT_MS : WRONG_MS;
    setHold(ms); setRes(r); setBusy(false);
    const t0 = Date.now();
    // Ouvir a frase completa e certa: gravação da aula, senão a frase gravada.
    await wait(r.correct ? 250 : 700);
    if (!alive.current) return;
    const m = aud(media, card.after?.audio);
    const hear = async () => { if (!alive.current) return; if (m) await capped(play(m, card.after?.cue), 7000); else if (r.say) await capped(say(r.say, r.say, card.voice), 7000); };
    if (!alive.current) return;
    await hear();
    if (!alive.current) return;
    // Passo de repetição: a frase certa volta a aparecer sozinha, ouve-se outra vez e o aluno repete (pode gravar-se).
    const line = r.say ?? '';
    if (!card.multi && line.trim().split(/\s+/).length >= 2 && (m || hasPhrase(line)) && !(card.kind === 'type' && r.correct && r.expected)) {
      await wait(Math.max(r.correct ? 500 : 1200, ms - (Date.now() - t0)));
      if (!alive.current) return;
      doneArgs.current = { given, correct: r.correct };
      setRepeat({ line, hear }); setHold(0); window.dispatchEvent(new CustomEvent('fl-repeat', { detail: { on: true } }));
      await wait(350); if (!alive.current) return; await hear();
      if (!alive.current) return;
      const REPEAT_MS = 3800;
      setHold(REPEAT_MS); await wait(REPEAT_MS);
      if (!micUsed.current) finish(doneArgs.current);
      return;
    }
    finish({ given, correct: r.correct }, Math.max(r.correct ? 500 : 1200, ms - (Date.now() - t0)));
  };

  const isRight = (label: string) => !!res && (card.multi ? res.expected.split(', ').map(norm).includes(norm(label)) : norm(res.expected) === norm(label));
  const pickedReply = card.options?.find((o) => o.label === picked[0])?.reply;
  const prompt = card.prompt && !card.gap ? <h2 className="prompt"><Say text={card.prompt} media={media}><Tr en={card.prompt} pt={card.prompt_pt} block /></Say></h2> : null;

  // ---------- vídeo ----------
  if (card.kind === 'video') {
    return (
      <div className="cardbody solo">
        <div className="videowrap"><VideoPlayer m={media[`video:${card.video}`]} onEnded={() => finish({}, 400)} /></div>
        <ContinueBtn onClick={() => finish({})} />
      </div>
    );
  }

  // ---------- ouvir e repetir ----------
  if (card.kind === 'listen') {
    return (
      <div className="cardbody solo">
        {card.image && <Picture card={card} media={media} />}
        {card.big ? <button type="button" className="bigword tap" lang="en-GB" onClick={() => { const m = aud(media, card.audio); if (m) play(m, card.cue); }}><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</button>
          : card.bubbles && <div className="bubbles" lang="en-GB">{card.bubbles.map((b, i) => <button type="button" key={i} className="bubble tap playing" onClick={() => { const m = aud(media, card.audio); if (m) play(m, card.cue); }}>{b.s && <span className="who">{b.s}</span>}{b.t}</button>)}</div>}
        <div className={`repeatcue ${reveal ? 'on' : ''}`} aria-live="polite">Repeat</div>
        {reveal && <Mic model={card.big ?? card.bubbles?.[0]?.t ?? ''} onStart={() => { micUsed.current = true; setMicOn(true); }}
          onModel={async () => { const m = aud(media, card.audio); if (m) await capped(play(m, card.cue), 7000); }} compact />}
        {micOn ? <ContinueBtn onClick={() => finish({})} /> : reveal && hold > 0 && <Timeline ms={hold} ok />}
      </div>
    );
  }

  // ---------- lista para marcar (I can…) ----------
  if (card.kind === 'checklist') {
    return (
      <div className="cardbody">
        <div className={card.image ? 'split' : 'solo'}>
          {card.image && <div className="media"><Picture card={card} media={media} /></div>}
          <div className="qa">
            {card.timer && <div className="row"><button className="btn ghost" onClick={() => setLeft(card.timer!)} disabled={left !== null && left > 0}>⏱ {card.timer} s</button>{left !== null && <b className="timer">{left > 0 ? `${left} s` : 'Time!'}</b>}</div>}
            <div className="opts">
              {card.items!.map((it, i) => (
                <button key={it} className={`opt tick ${ticks[i] ? 'right' : ''}`} aria-pressed={ticks[i]} lang="en-GB" onClick={() => { setTicks(ticks.map((t, j) => (j === i ? !t : t))); if (!ticks[i]) say(it, it); }}>
                  <span className={`mark ${ticks[i] ? 'on' : ''}`} aria-hidden>{ticks[i] && <Sticker name="tick" size={22} tone="line" />}</span>{it}
                </button>
              ))}
            </div>
          </div>
        </div>
        <ContinueBtn onClick={() => finish({ given: ticks })} />
      </div>
    );
  }

  // ---------- apresentação (informação, gramática, modelo) ----------
  if (card.kind === 'info' || card.kind === 'prompt') {
    const side = !!(card.image || card.card) && !!(card.bubbles || card.rows || card.goals || card.title || card.big);
    return (
      <div className="cardbody">
        <div className={side ? 'split' : 'solo'}>
          {(card.image || card.card) && <div className="media">
            <Picture card={card} media={media} audioCorner={!card.bubbles && !!card.audio} />
            {card.card && <RoleCard c={card.card} />}
          </div>}
          <div className="qa">
            {card.title && <h2 className="cardtitle" lang="en-GB">{card.title}</h2>}
            {card.big && <Say text={card.big} media={media} className="bigword"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</Say>}
            {card.goals && <ul className="goals" lang="en-GB">{card.goals.map((g) => <li key={g}><Sticker name="check" size={30} /><Say text={g} media={media} /></li>)}</ul>}
            {card.table && (card.table.rows.some((r) => r.some(Array.isArray))
              ? <div className="ggrid" lang="en-GB" style={{ ['--cols' as string]: card.table.head.length - 1 }}>
                  {card.table.head.map((h, j) => <div key={`h${j}`} className={`gh ${j === 0 ? 'gcorner' : ''}`}>{h}</div>)}
                  {card.table.rows.map((r, i) => r.map((x, j) => j === 0
                    ? <div key={`${i}-${j}`} className="gsubj">{x as string}</div>
                    : <div key={`${i}-${j}`} className="gcell" data-col={card.table!.head[j]}>
                        {(Array.isArray(x) ? x : [x]).map((t) => <Say key={t} text={t} media={media} className="gex"><Hl t={t} /></Say>)}
                      </div>))}
                </div>
              : <div className="tablewrap"><table className="data big" lang="en-GB"><thead><tr>{card.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{card.table.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}><Say text={x as string} media={media}>{j === 0 ? <b>{x as string}</b> : <Hl t={x as string} />}</Say></td>)}</tr>)}</tbody></table></div>)}
            {card.rows && <div className="rule" lang="en-GB">{card.rows.map((r) => {
              const [a, b] = r.split(' → ');
              return <div key={r} className="rulepair">
                <Say text={a} media={media} className="ruleline"><Hl t={a} /></Say>
                {b && <div className={`rulestep ${step ? 'on' : ''}`} aria-hidden={!step}><span className="arrow" aria-hidden>↓</span><Say text={b} media={media} className="ruleline"><Hl t={b} /></Say></div>}
              </div>;
            })}</div>}
            {card.pics && <div className="pics">{card.pics.map((k) => <span key={k} className="pic"><Img m={img(media, k)} alt="" /><b lang="en-GB">it</b></span>)}</div>}
            {card.bubbles && <Bubbles list={card.bubbles} media={media} progressive={card.progressive} onFinished={() => setReady(true)} />}
            {card.text && <p className="lead"><Tr en={card.text} pt={card.text_pt} block /></p>}
            {card.note && <InfoTip en={card.note} pt={card.note_pt} />}
            {card.kind === 'prompt' && card.model && !reveal && <Mic model={card.model} onStart={() => setMicOn(true)} onModel={async () => { await capped(say(card.model!, card.model), 7000); }} />}
            {card.kind === 'prompt' && reveal && card.model && <p className="answerline ok" lang="en-GB"><Say text={card.model} media={media} /></p>}
          </div>
        </div>
        <ContinueBtn disabled={!ready || !step} label={card.goals ? 'Start' : card.kind === 'prompt' && card.model && !micOn && !reveal ? 'I can’t speak now' : 'Continue'}
          onClick={() => { if (card.kind === 'prompt' && card.model && !reveal) { setReveal(true); say(card.model, card.model); finish({}, 3200); } else finish({}); }} />
      </div>
    );
  }

  const side = !!(card.image || card.card || card.passage || card.video);
  const media_ = side && (
    <div className="media">
      {card.video && !card.image ? <div className="videowrap"><VideoPlayer m={media[`video:${card.video}`]} /></div> : <Picture card={card} media={media} audioCorner={!card.bubbles && !!card.audio} />}
      {card.gap && card.prompt && card.image && <p className="piccap">{card.prompt}</p>}
      {card.card && <RoleCard c={card.card} />}
      {card.passage && <div className="stack">{card.passage.map((p, i) => <div key={i} className="passage row nowrap" lang="en-GB">{p.image && <div style={{ width: 72, flex: '0 0 72px' }}><Img m={img(media, p.image)} alt="" /></div>}<div>{p.lines.map((l) => <div key={l}><Say text={l} media={media} /></div>)}</div></div>)}</div>}
    </div>
  );
  const listenOnly = !card.image && !card.bubbles && card.audio && <div className="center"><AudioFab m={aud(media, card.audio)} cue={card.cue} autoplay={card.autoplay ?? true} /></div>;

  // ---------- repetir a frase certa ----------
  if (repeat) {
    return (
      <div className="cardbody">
        <div className={side ? 'split' : 'solo'}>
          {media_}
          <div className="qa">
            <div className="repeatrow">
              <Mic model={repeat.line} onStart={() => { micUsed.current = true; setMicOn(true); }} onModel={repeat.hear} compact iconOnly />
              <h2 className="msg me repeatline" lang="en-GB"><Say text={repeat.line} media={media} /></h2>
            </div>
            {micOn && <ContinueBtn onClick={() => finish(doneArgs.current)} />}
          </div>
        </div>
      </div>
    );
  }

  // ---------- escrever ----------
  if (card.kind === 'type') {
    const st = res ? (res.correct ? 'right' : 'wrong') : '';
    const free = !!res && res.correct && !!res.expected;
    return (
      <div className="cardbody">
        <div className={side ? 'split' : 'solo'}>
          {media_}
          <div className="qa">
              {listenOnly}
            {card.bubbles && <Bubbles list={card.bubbles} media={media} progressive={card.progressive} onFinished={() => setReady(true)} />}
            {prompt}
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(text); }} className="typebox">
              {card.input?.label && <label htmlFor={`in-${card.id}`}>{card.input.label}</label>}
              <div className={`inrow ${st}`}>
                {card.input?.prefix && <span className="prefix" lang="en-GB">{card.input.prefix}</span>}
                <input id={`in-${card.id}`} className={`bigin ${st}`} type="text" inputMode={card.input?.kind === 'number' ? 'numeric' : 'text'} autoComplete="off" autoCapitalize="sentences" spellCheck={false}
                  lang="en-GB" placeholder={card.input?.placeholder} value={text} onChange={(e) => setText(e.target.value)} disabled={!!res} autoFocus />
                {res && !free && <span className={`mark in ${res.correct ? 'ok' : 'bad'}`} aria-label={res.correct ? 'Correct' : 'Wrong'}><Sticker name={res.correct ? 'tick' : 'cross'} size={26} tone={res.correct ? 'ok' : 'bad'} /></span>}
              </div>
              {!res && <button className="btn orange big" disabled={!text.trim() || busy}>{busy ? <span className="loading" aria-hidden /> : 'Check'}</button>}
            </form>
            {res && (res.correct ? (free && res.expected && <p className="answerline ok" lang="en-GB"><Say text={res.expected} media={media} /></p>)
              : <p className="answerline ok" lang="en-GB"><Sticker name="tick" size={26} tone="ok" /><Say text={res.fixed ?? res.expected} media={media} /></p>)}
          </div>
        </div>
        {res && <Timeline ms={hold} ok={res.correct} />}
      </div>
    );
  }

  // ---------- escolher (tocar responde logo; várias respostas → Check) ----------
  const many = card.options!.length;
  const optsCls = card.options!.some((o) => o.image) ? 'imgs' : card.options!.every((o) => o.label.length <= (many <= 2 ? 14 : 9)) && many <= 4 ? 'cols' : 'rows';
  return (
    <div className="cardbody">
      <div className={side ? 'split' : 'solo'}>
        {media_}
        <div className="qa">
          {listenOnly}
          {card.big && <Say text={card.big} media={media} className="bigword"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</Say>}
          {card.bubbles && card.bubbles.length > 0 && <Bubbles list={card.bubbles} media={media} />}
          {card.gap ? (
            <h2 className="prompt gapline" lang="en-GB">{card.prompt && !card.image && <span className="who">{card.prompt}</span>}
              {card.gap.before} <span className={`slot ${res ? 'right' : picked[0] ? 'filled' : ''}`}>{res ? res.expected : picked[0] ?? ' '}</span> {card.gap.after}</h2>
          ) : prompt}
          <div className={`opts ${optsCls}`} role="group" aria-label={card.prompt ?? 'Options'} style={optsCls === 'cols' && many <= 3 ? { gridTemplateColumns: `repeat(${many}, minmax(0, 1fr))` } : optsCls === 'cols' && many === 4 ? { gridTemplateColumns: 'repeat(2, 1fr)' } : undefined}>
            {card.options!.map((o) => {
              const sel = picked.includes(o.label);
              const right = res && isRight(o.label);
              const cls = res ? (right ? 'right' : sel ? 'wrong' : 'dim') : sel ? 'sel' : '';
              return (
                <button key={o.label} type="button" className={`opt ${cls}`} disabled={!!res || busy} aria-pressed={sel} lang="en-GB"
                  onClick={() => { if (card.multi) { setPicked(sel ? picked.filter((x) => x !== o.label) : [...picked, o.label]); if (!sel) say(o.label, o.label); } else { setPicked([o.label]); answer(o.label); } }}>
                  {o.image && <span className="optimg"><Img m={img(media, o.image)} alt="" /></span>}
                  <span>{o.label}</span>
                  {res && (right || sel) && <span className={`mark ${right ? 'ok' : 'bad'}`} aria-label={right ? 'Correct' : 'Wrong'}><Sticker name={right ? 'tick' : 'cross'} size={24} tone={right ? 'ok' : 'bad'} /></span>}
                </button>
              );
            })}
          </div>
          {card.multi && !res && <div className="cardfoot"><button className="btn orange big" disabled={!picked.length || busy} onClick={() => answer(picked)}>Check</button></div>}
          {res && pickedReply && <p className="answerline ok" lang="en-GB"><Say text={pickedReply} media={media} /></p>}
        </div>
      </div>
      {res && <Timeline ms={hold} ok={res.correct} />}
    </div>
  );
}

/** Destaca o sujeito (a azul) e o verbo (a laranja): «The car is…» → «It’s…» mostra o padrão sem explicação. */
/** Explicação de gramática escondida: um «i» discreto abre-a em inglês, com um botão para a ver em português. */
function InfoTip({ en, pt }: { en: string; pt?: string }) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'pt'>('en');
  return (
    <div className={`infotip ${open ? 'open' : ''}`}>
      <button type="button" className="infobtn" aria-expanded={open} aria-label="Grammar help · Ajuda de gramática" title="Grammar help · Ajuda de gramática" onClick={() => setOpen(!open)}>i</button>
      {open && (
        <div className="infopanel" role="dialog" aria-label="Grammar help">
          <p lang={lang === 'en' ? 'en-GB' : 'pt-PT'}>{lang === 'en' || !pt ? en : pt}</p>
          <div className="infoactions">
            {pt && <button type="button" className="infolang" onClick={() => setLang(lang === 'en' ? 'pt' : 'en')}>{lang === 'en' ? 'PT · Ver em português' : 'EN · See in English'}</button>}
            <button type="button" className="infoclose" onClick={() => setOpen(false)} aria-label="Close">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Hl({ t }: { t: string }) {
  const re = /(\b(?:am|are|is|isn’t|aren’t|isn't|aren't)\b|’m not|’m|’re|’s|'m|'re|'s)/i; // também «Am / Are / Is» no início das perguntas
  const m = re.exec(t);
  if (!m) return <>{t}</>;
  const subj = t.slice(0, m.index).trim();
  const rest = t.slice(m.index);
  const parts = rest.split(new RegExp(re.source, 'gi'));
  const lead = t.slice(0, m.index).match(/^\s*/)?.[0] ?? '';
  return <>{lead}{subj && <mark className="subj">{subj}</mark>}{t.slice(0, m.index).endsWith(' ') ? ' ' : ''}{parts.map((p, i) => (i % 2 ? <mark key={i} className="verb">{p}</mark> : <span key={i}>{p}</span>))}</>;
}

function RoleCard({ c }: { c: { title: string; lines: string[] } }) {
  return <div className="badgeform"><div className="hd">{c.title.toUpperCase()}</div><div className="bd" lang="en-GB">{c.lines.map((l) => <div key={l} className="badgeline">{l}</div>)}</div></div>;
}

// ======================= FALA (escada da fala para beginner) =======================
// Repetir → trocar uma palavra → responder → perguntar → diálogo falado → falar de si → tarefa final gravada.
// Regras: ouvir sempre antes de falar; correcção generosa (palavras-chave, não pronúncia perfeita); sem cruz vermelha;
// 2 tentativas; sem barra de tempo; «I can’t speak now» fica registado como «por falar».

type RecState = 'idle' | 'rec' | 'denied';
function useRecorder(maxSeconds: number, continuous: boolean) {
  const [state, setState] = useState<RecState>('idle');
  const rec = useRef<MediaRecorder | null>(null);
  const sr = useRef<any>(null);
  const chunks = useRef<Blob[]>([]);
  const alts = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t0 = useRef(0);
  const resolver = useRef<((r: { blob: Blob | null; alts: string[]; recognised: boolean; seconds: number }) => void) | null>(null);
  // Só se sabe no navegador (no servidor não há microfone): decide-se depois de montar, para não haver diferenças na hidratação.
  const [supported, setSupported] = useState(true);
  const srOk = useRef(false);
  const getSR = () => (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
  useEffect(() => { setSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'); srOk.current = !!getSR(); }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); try { sr.current?.abort(); } catch {} try { if (rec.current?.state === 'recording') rec.current.stop(); } catch {} }, []);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    try { sr.current?.stop(); } catch {}
    if (rec.current?.state === 'recording') rec.current.stop();
  };
  const start = () => new Promise<{ blob: Blob | null; alts: string[]; recognised: boolean; seconds: number }>(async (resolve) => {
    resolver.current = resolve;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { setState('denied'); resolve({ blob: null, alts: [], recognised: false, seconds: 0 }); return; }
    chunks.current = []; alts.current = [];
    const r = new MediaRecorder(stream); rec.current = r;
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setState('idle');
      // Espera um instante pelo resultado do reconhecimento, que chega depois de parar.
      setTimeout(() => resolver.current?.({ blob: new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }), alts: alts.current, recognised: srOk.current, seconds: (Date.now() - t0.current) / 1000 }), 450);
    };
    const SR = getSR();
    if (SR) {
      try {
        const s = new SR(); sr.current = s; s.lang = 'en-GB'; s.interimResults = false; s.maxAlternatives = 4; s.continuous = continuous;
        s.onresult = (e: any) => {
          const res = Array.from(e.results) as any[];
          // várias frases (tarefa final): junta as melhores; frase única: guarda as alternativas
          alts.current = continuous ? [res.map((x) => x[0]?.transcript ?? '').join(' ')] : Array.from(res[res.length - 1] ?? []).map((x: any) => x.transcript as string);
        };
        s.onerror = (ev: any) => { if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed' || ev?.error === 'network') srOk.current = false; };
        // A frase acabou e foi reconhecida: pára sozinho. Se o reconhecimento falhar (sem rede, iPhone), continua a gravar até o aluno tocar.
        s.onend = () => { if (!continuous && alts.current.length && rec.current?.state === 'recording') setTimeout(stop, 250); };
        s.start();
      } catch { srOk.current = false; }
    }
    t0.current = Date.now();
    r.start(); setState('rec');
    timer.current = setTimeout(stop, maxSeconds * 1000);
  });
  return { state, start, stop, supported };
}

function SpeakCard({ card, media, check, onDone, activityId }: Props) {
  const { play, say, stop: stopAudio, playUrl } = useAudio();
  const final = card.step === 'final';
  const recd = useRecorder(card.seconds ?? (final ? 45 : 8), final);
  const [phase, setPhase] = useState<'ready' | 'rec' | 'wait' | 'ok' | 'again' | 'show' | 'heard' | 'sent'>('ready');
  const [res, setRes] = useState<CheckResult | null>(null);
  const [tries, setTries] = useState(0);
  const [mine, setMine] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [heardText, setHeardText] = useState<string | null>(null);
  const alive = useRef(true);
  const doneRef = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopAudio(); if (mine) URL.revokeObjectURL(mine); }; /* eslint-disable-next-line */ }, []);
  const m = aud(media, card.audio);
  const after = aud(media, card.after?.audio);
  const visible = card.say; // frase visível só em «repeat» e «role»
  // Cartão Fixe Learning novo: primeiro aparece só o cartão (lê-se sozinho; tocar volta a ler), depois a conversa ao lado.
  const info = card.image ? CARD_INFO[card.image] : undefined;
  const [intro, setIntro] = useState(() => !!info && introduced !== card.image);
  useEffect(() => {
    if (!intro || !info) return;
    introduced = card.image;
    let off = false;
    const t = setTimeout(async () => { await capped(say(info, info, 'F'), 6000); await wait(500); if (!off && alive.current) setIntro(false); }, 300);
    return () => { off = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Ouvir o modelo: gravação da aula; senão a frase gravada.
  const hearModel = async (text?: string) => {
    if (!alive.current) return;
    if (after) await capped(play(after, card.after?.cue), 8000);
    else if (m && card.step === 'repeat') await capped(play(m, card.cue), 8000);
    else if (text) await capped(say(text, text, card.voice), 8000);
  };
  // Ao abrir: no degrau «repetir» ouve-se primeiro o modelo (as perguntas dos outros degraus tocam nas falas).
  useEffect(() => {
    if (card.step !== 'repeat' || card.bubbles?.length) return; // com balão de quem fala, é o balão que toca
    const t = setTimeout(() => { if (m) play(m, card.cue); else if (card.say) say(card.say, card.say, card.voice); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const finish = () => { if (doneRef.current || !alive.current) return; doneRef.current = true; stopAudio(); onDone({ correct: res?.correct }); };

  const talk = async () => {
    if (phase === 'rec') { recd.stop(); return; }
    stopAudio(); setErr(null); setPhase('rec');
    const out = await recd.start();
    if (!alive.current) return;
    if (!out.blob) { setPhase('ready'); return; } // microfone recusado
    if (mine) URL.revokeObjectURL(mine);
    const url = URL.createObjectURL(out.blob); setMine(url);
    setPhase('wait');
    if (final) {
      // A gravação vai para o professor.
      const fd = new FormData();
      fd.append('activityId', activityId ?? ''); fd.append('cardId', card.id); fd.append('seconds', String(Math.round(out.seconds)));
      fd.append('transcript', out.alts[0] ?? ''); fd.append('file', out.blob, 'speech.webm');
      try {
        const r = await fetch('/api/oral', { method: 'POST', body: fd });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Upload failed');
        const cr = await check(card.id, { alts: out.alts });
        if (!alive.current) return;
        setRes(cr); setPhase('sent'); sfx.correct();
      } catch (e: any) { if (alive.current) { setErr(e?.message ?? 'Upload failed'); setPhase('ready'); } }
      return;
    }
    const given = out.recognised && out.alts.length ? { alts: out.alts } : 'norec';
    let r: CheckResult;
    try { r = await check(card.id, given); } catch { r = { correct: true, expected: card.say ?? '', oral: 'rec' }; }
    if (!alive.current) return;
    setRes(r); const n = tries + 1; setTries(n);
    if (r.oral === 'rec') { // sem reconhecimento (ex.: iPhone): ouve-se a gravação do aluno e logo o modelo, para comparar
      setPhase('heard');
      await capped(playUrl(url, 'mine'), 9000); if (!alive.current) return;
      await wait(300); await hearModel(r.say);
      return;
    }
    if (r.correct) {
      sfx.correct(); setPhase('ok');
      if (card.step === 'me') { setHeardText(out.alts[0] ?? null); return; } // resposta pessoal: o modelo (Alex) não se ouve
      await wait(400); await hearModel(r.say); return;
    }
    setPhase(n >= 2 ? 'show' : 'again');
    await wait(300); await hearModel(r.say);
  };
  const skip = async () => {
    stopAudio();
    let r: CheckResult; try { r = await check(card.id, 'skip'); } catch { r = { correct: false, expected: card.say ?? '', oral: 'skip' }; }
    if (!alive.current) return;
    setRes(r); setPhase('show');
    if (!final) { await wait(250); await hearModel(r.say); }
  };

  // Conversa em mensagens: os outros falam em balões azuis à esquerda; o aluno fala sempre no balão laranja à direita.
  // Sem instruções escritas no cartão: o balão laranja e o microfone já dizem que é a vez do aluno.
  const side = !!(card.image || card.card);
  const after_ = phase === 'ok' || phase === 'again' || phase === 'show' || phase === 'heard';
  const marked = (txt: string) => res?.marks && phase !== 'ok'
    ? res.marks.map((k, i) => <span key={i} className={k.ok ? 'w-ok' : 'w-miss'}>{k.w} </span>)
    : <Say text={txt} audio={card.step === 'repeat' ? card.audio : card.after?.audio} cue={card.step === 'repeat' ? card.cue : card.after?.cue} media={media} />;
  let mine_: React.ReactNode;
  if (final) mine_ = <ul className="speak-hints">{card.hints?.map((h) => <li key={h}>{h}</li>)}</ul>;
  else if (card.big) mine_ = <span className="bigmsg"><b>{card.big}</b>{card.sub && <span>{card.sub}</span>}</span>;
  else if (visible) mine_ = marked(visible);
  else if (phase === 'ok' && card.step === 'me' && heardText) mine_ = <span className="w-ok">{heardText}</span>;
  else if (after_ && res?.say && card.step !== 'me') mine_ = marked(res.say);
  else if (after_ && res?.say && card.step === 'me') mine_ = <><span className="frame">{frameOf(card.frame)}</span><span className="eg"><Say text={res.say} media={media} /></span></>;
  else mine_ = <span className="frame">{frameOf(card.frame)}</span>;
  const recording = phase === 'rec';
  // O microfone está colado ao balão do aluno (o balão aponta para ele): toca-se no microfone e diz-se aquela frase.
  // Depois de responder continua lá, para tentar outra vez (menos na tarefa final já enviada).
  const canTalk = phase !== 'wait' && phase !== 'sent';
  const done = phase === 'ok' || phase === 'sent';
  const idcard = !!card.image && /\/g?card_/.test(card.image);
  const convo = (
    <div className={`convo ${card.bubbles?.length ? '' : 'alone'}`}>
      {card.bubbles?.map((b, i) => <Them key={i} b={b} media={media} />)}
      <div className="answerrow">
        {recd.supported && canTalk ? (
          <button type="button" className={`micround ${recording ? 'on' : ''}`} onClick={talk} aria-label={recording ? 'Stop' : 'Speak'} title={recording ? 'Stop' : 'Speak'}>
            <Sticker name="mic" size={34} tone={recording ? 'orange' : 'light'} />
          </button>)
          : phase === 'wait' ? <span className="micround waiting" aria-hidden><span className="loading" /></span>
          : <span className="micround still" aria-hidden><Sticker name="mic" size={34} tone="line" /></span>}
        <div className={`msg me ${done ? 'done' : ''} ${recording ? 'live' : ''}`}>
          {mine_}{done && <Sticker name="tick" size={22} tone="ok" />}
          {mine && !recording && phase !== 'wait' && <button type="button" className="mevoice" onClick={() => playUrl(mine, 'mine')} aria-label="Hear my voice" title="Hear my voice"><Sticker name="audio" size={22} tone="line" /></button>}
        </div>
      </div>
    </div>);
  if (intro && info) return (
    <div className="cardbody speakcard speakintro" lang="en-GB">
      <button type="button" className="introcard" onClick={() => say(info, info, 'F')} aria-label={info}><Picture card={card} media={media} /></button>
    </div>
  );
  return (
    <div className="cardbody speakcard" lang="en-GB">
      {idcard ? <div className="speakgrid"><div className="media"><Picture card={card} media={media} /></div>{convo}</div>
        : <>{side && <div className="media scene"><Picture card={card} media={media} />{card.card && <RoleCard c={card.card} />}</div>}{convo}</>}
      <div className="chatbar">
        {(phase === 'ready' || phase === 'again' || !recd.supported) && <button type="button" className="iconbtn skipbtn" onClick={skip}
          aria-label={final ? 'I can’t record now' : 'I can’t speak now'} title={final ? 'I can’t record now · Agora não posso gravar' : 'I can’t speak now · Agora não posso falar'}>
          <Sticker name="mic" size={24} tone="line" /><span aria-hidden className="slash" /></button>}
        <span className="grow" />
        {(phase === 'ok' || phase === 'show' || phase === 'heard' || phase === 'sent') && <button className="btn orange contbtn" onClick={finish} autoFocus>Continue</button>}
      </div>
      {err && <p className="small" style={{ color: 'var(--bad)', margin: 0 }}>{err}</p>}
      {recd.state === 'denied' && <p className="small muted" style={{ margin: 0 }}><Tr en="Allow the microphone in your browser." pt="Autoriza o microfone no navegador." /></p>}
    </div>
  );
}

/** Espaços do modelo («I’m ___.») como traços para completar. */
function frameOf(f?: string) {
  if (!f) return null;
  return f.split(/(_+)/).map((x, i) => (/_+/.test(x) ? <span key={i} className="slot">&nbsp;</span> : <span key={i}>{x}</span>));
}

/** Balão de quem fala com o aluno: aponta para a fotografia pequena de quem fala; toca ao abrir e de novo ao tocar. */
function Them({ b, media }: { b: NonNullable<Card['bubbles']>[number]; media: Record<string, MediaInfo> }) {
  const { play, say, playing } = useAudio();
  const m = aud(media, b.audio);
  const av = img(media, avatarFor(b.s));
  useEffect(() => { const t = setTimeout(() => { if (m) play(m, b.cue); else say(b.t, b.t, voiceFor(b.s)); }, 250); return () => clearTimeout(t); /* eslint-disable-next-line */ }, []);
  const on = m ? playing === `${m.id}:${b.cue ?? 'all'}` : playing === `tts:${b.t}`;
  return (
    <div className="askrow">
      <button type="button" className={`msg them ${on ? 'playing' : ''}`} onClick={() => (m ? play(m, b.cue) : say(b.t, b.t, voiceFor(b.s)))} aria-label={`Listen: ${b.t}`}>
        {b.s && <span className="who">{b.s}</span>}{b.t}
      </button>
      <span className="avatar">{av ? <Img m={av} alt={b.s ?? ''} /> : <img src="/brand/logo-white.png" alt="" />}</span>
    </div>
  );
}
