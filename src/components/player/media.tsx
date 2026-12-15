'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { MediaInfo } from '@/lib/content';
import { Tr } from '@/components/i18n';

type Ctx = {
  play: (m: MediaInfo, cue?: number | { start: number; end: number }) => Promise<void>;
  stop: () => void;
  /** Lê um texto em inglês britânico (voz do navegador) quando não há gravação aprovada. */
  say: (text: string, key?: string) => Promise<void>;
  playing: string | null; // `${id}:${cue}` ou `tts:${key}`
  lowData: boolean;
};
const AudioCtx = createContext<Ctx | null>(null);
export const useAudio = () => useContext(AudioCtx)!;

/** Um único elemento <audio> para toda a aula: toca o ficheiro inteiro ou só uma fala (marca de início/fim). */
export function AudioProvider({ children, lowData }: { children: React.ReactNode; lowData: boolean }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const endAt = useRef<number | null>(null);
  const done = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const finish = useCallback(() => {
    endAt.current = null;
    setPlaying(null);
    const d = done.current; done.current = null; d?.();
  }, []);

  // O elemento é criado a pedido: os cartões filhos podem pedir áudio antes de este efeito correr.
  const listeners = useRef(false);
  const el = useCallback(() => {
    if (!ref.current) { const a = new Audio(); a.preload = 'metadata'; ref.current = a; }
    const a = ref.current;
    if (!listeners.current) {
      listeners.current = true;
      a.addEventListener('timeupdate', () => { if (endAt.current !== null && a.currentTime >= endAt.current) { a.pause(); finish(); } });
      a.addEventListener('ended', finish);
      a.addEventListener('error', finish);
    }
    return a;
  }, [finish]);
  useEffect(() => () => { ref.current?.pause(); }, []);

  const stop = useCallback(() => {
    ref.current?.pause();
    try { window.speechSynthesis?.cancel(); } catch {}
    finish();
  }, [finish]);

  const say = useCallback((text: string, key?: string) => {
    ref.current?.pause(); finish();
    try { window.speechSynthesis?.cancel(); } catch {}
    const clean = text.replace(/[_…]+/g, ' ').replace(/\s+–\s+/g, ', ').trim();
    if (!clean || typeof window === 'undefined' || !window.speechSynthesis) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'en-GB'; u.rate = 0.9;
      const v = pickVoice(); if (v) u.voice = v;
      const end = () => { clearTimeout(t); setPlaying(null); done.current = null; resolve(); };
      const t = setTimeout(end, 9000); // nunca bloquear o avanço
      done.current = end;
      u.onend = end; u.onerror = end;
      setPlaying(`tts:${key ?? clean}`);
      window.speechSynthesis.speak(u);
    });
  }, [finish]);

  const play = useCallback((m: MediaInfo, cue?: number | { start: number; end: number }) => {
    const a = el();
    a.pause(); finish();
    const src = lowData && m.low ? m.low : m.url.split('?')[0];
    const seg = typeof cue === 'number' ? m.cues?.[cue] : cue;
    return new Promise<void>((resolve) => {
      done.current = resolve;
      setPlaying(`${m.id}:${typeof cue === 'number' ? cue : 'all'}`);
      const start = () => {
        if (seg) { a.currentTime = seg.start; endAt.current = seg.end; } else { a.currentTime = 0; endAt.current = null; }
        a.play().catch(() => finish());
      };
      if (!a.src.endsWith(src)) { a.src = src; a.addEventListener('loadedmetadata', start, { once: true }); a.load(); }
      else start();
    });
  }, [finish, lowData, el]);

  return <AudioCtx.Provider value={{ play, stop, say, playing, lowData }}>{children}</AudioCtx.Provider>;
}

/** Voz britânica, se o dispositivo tiver (Google UK English, Microsoft Libby/Sonia/Ryan, Daniel, Serena…). */
function pickVoice(): SpeechSynthesisVoice | null {
  try {
    const vs = window.speechSynthesis.getVoices();
    const gb = vs.filter((v) => /en[-_]GB/i.test(v.lang));
    return gb.find((v) => /Google UK English Female|Sonia|Libby|Serena|Kate/i.test(v.name)) ?? gb[0] ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
  } catch { return null; }
}

export function PlayButton({ m, cue, label = 'Listen', small, onEnd }: { m?: MediaInfo; cue?: number; label?: string; small?: boolean; onEnd?: () => void }) {
  const { play, stop, playing } = useAudio();
  if (!m) return <span className="tag warn">Audio unavailable</span>;
  const key = `${m.id}:${typeof cue === 'number' ? cue : 'all'}`;
  const on = playing === key;
  return (
    <button type="button" className={`btn ${small ? 'small' : ''} ghost`} aria-pressed={on}
      onClick={async () => { if (on) return stop(); await play(m, cue); onEnd?.(); }}>
      <span aria-hidden>{on ? '■' : '▶'}</span> {on ? 'Stop' : label}
    </button>
  );
}

/** Transcrição a pedido. Na primeira escuta fica escondida até a tarefa estar respondida (locked). */
export function Transcript({ m, locked, lockedMsg }: { m?: MediaInfo; locked?: boolean; lockedMsg?: string }) {
  const [open, setOpen] = useState(false);
  if (!m?.cues?.length) return null;
  if (locked) return <p className="small muted" style={{ marginTop: 8 }}>🔒 <Tr en={lockedMsg ?? 'The transcript is available after you answer.'} /></p>;
  return (
    <div>
      <button type="button" className="linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide transcript' : 'Show transcript'}</button>
      {open && (
        <div className="transcript" lang="en-GB">
          {m.cues.map((c, i) => {
            const [s, ...t] = c.text.split(': ');
            return <p key={i}>{t.length ? <><b>{s}:</b> {t.join(': ')}</> : c.text}</p>;
          })}
        </div>
      )}
    </div>
  );
}

/** Vídeo com retoma do último ponto (sincronizado no servidor), qualidade reduzida opcional e legendas quando existem. */
export function VideoPlayer({ m, onEnded }: { m?: MediaInfo; onEnded?: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { lowData } = useAudio();
  const [resumeAt, setResumeAt] = useState<number | null>(m?.position && m.position > 2 ? m.position : null);
  const last = useRef(0);
  const send = useCallback((event: string) => {
    const v = ref.current; if (!v || !m) return;
    fetch('/api/media-progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mediaId: m.id, position: v.currentTime, duration: v.duration || undefined, event }) }).catch(() => {});
  }, [m]);
  if (!m) return <div className="alert warn">Video unavailable.</div>;
  return (
    <div>
      <div className="media-frame">
        <video ref={ref} controls playsInline preload="metadata" poster={m.poster} style={{ width: '100%', display: 'block' }}
          src={lowData && m.low ? m.low : m.url}
          onLoadedMetadata={() => { if (resumeAt && ref.current) ref.current.currentTime = resumeAt; }}
          onPlay={() => { setResumeAt(null); send('start'); }}
          onPause={() => { if (ref.current) send('pause'); }}
          onEnded={() => { send('end'); onEnded?.(); }}
          onTimeUpdate={() => { const v = ref.current!; if (Math.abs(v.currentTime - last.current) > 5) { last.current = v.currentTime; send('progress'); } }}>
          {m.captions && <track kind="captions" src={m.captions} srcLang="en-GB" label="English" default />}
        </video>
      </div>
      {resumeAt && <p className="small muted" role="status">Resuming at {fmt(resumeAt)}. <button className="linkbtn" onClick={() => { if (ref.current) ref.current.currentTime = 0; setResumeAt(null); }}>Start from the beginning</button></p>}
    </div>
  );
}
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function Img({ m, alt, className, eager }: { m?: MediaInfo; alt: string; className?: string; eager?: boolean }) {
  const { lowData } = useAudio();
  if (!m) return null;
  return <img className={className} src={lowData && m.low ? m.low : m.url} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}
