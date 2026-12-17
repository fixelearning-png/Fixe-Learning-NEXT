'use client';
// Microfone para praticar a fala (não conta para a nota).
// Nível 1: o aluno grava-se, ouve a sua gravação e logo a seguir o modelo.
// Nível 2: quando o navegador reconhece fala (Chrome, Edge, Android), as palavras do modelo ficam
// a verde (ditas) ou a vermelho (a repetir). No iPhone pode não estar disponível: fica só o nível 1.
import { useEffect, useRef, useState } from 'react';
import Sticker from '@/components/Sticker';
import { Tr } from '@/components/i18n';
import { sfx } from './sfx';
import { useAudio } from './media';

const words = (t: string) => t.replace(/[’‘´]/g, "'").toLowerCase().replace(/[^a-z0-9' –-]/g, ' ').split(/[\s–-]+/).filter(Boolean);

type Props = { model: string; onModel: () => Promise<void> | void; onStart?: () => void; onDone?: (ok: boolean | null) => void; compact?: boolean; iconOnly?: boolean };

export default function Mic({ model, onModel, onStart, onDone, compact, iconOnly }: Props) {
  const [state, setState] = useState<'idle' | 'rec' | 'play' | 'done' | 'denied'>('idle');
  const [heard, setHeard] = useState<string | null>(null);
  const { playUrl } = useAudio();
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const rec = useRef<MediaRecorder | null>(null);
  const sr = useRef<any>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); try { rec.current?.stop(); sr.current?.abort(); } catch {} }, []);
  const target = words(model);
  const got = new Set(heard ? words(heard) : []);
  const marks = heard !== null ? target.map((w) => ({ w, ok: got.has(w) || got.has(w.replace(/'.*/, '')) })) : null;
  const allOk = !!marks && marks.every((m) => m.ok);
  useEffect(() => { if (state === 'done') { if (marks) (allOk ? sfx.correct : sfx.wrong)(); onDone?.(marks ? allOk : null); } /* eslint-disable-next-line */ }, [state]);
  if (!supported) return null;

  const start = async () => {
    onStart?.();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { setState('denied'); return; }
    chunks.current = []; setHeard(null);
    const r = new MediaRecorder(stream); rec.current = r;
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!alive.current) return; // o aluno já saiu do cartão: não toca nada
      setState('play');
      const url = URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }));
      // A gravação toca no leitor da aula: pára sozinha quando o aluno muda de cartão.
      await Promise.race([playUrl(url, 'rec'), new Promise((r2) => setTimeout(r2, 9000))]);
      URL.revokeObjectURL(url);
      await new Promise((r2) => setTimeout(r2, 300));
      if (!alive.current) return;
      await onModel();
      if (alive.current) setState('done');
    };
    // Reconhecimento de fala (nível 2), se o navegador tiver.
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      try {
        const s = new SR(); sr.current = s; s.lang = 'en-GB'; s.interimResults = false; s.maxAlternatives = 3;
        s.onresult = (e: any) => { const alts = Array.from(e.results[0] ?? []).map((x: any) => x.transcript as string); setHeard(alts.join(' ')); };
        s.onerror = () => {};
        s.start();
      } catch {}
    }
    r.start(); setState('rec');
    timer.current = setTimeout(stop, 7000);
  };
  const stop = () => { if (timer.current) clearTimeout(timer.current); try { sr.current?.stop(); } catch {} if (rec.current?.state === 'recording') rec.current.stop(); };


  return (
    <div className={`mic ${compact ? 'compact' : ''} ${iconOnly ? 'icononly' : ''}`}>
      <button type="button" className={`micbtn ${state === 'rec' ? 'on' : ''}`} onClick={() => (state === 'rec' ? stop() : start())} disabled={state === 'play'}
        aria-label={state === 'rec' ? 'Stop recording' : 'Record your voice'}>
        <Sticker name="mic" size={64} tone={state === 'rec' ? 'orange' : 'navy'} />
        {!iconOnly && <span>{state === 'rec' ? 'Stop' : state === 'done' ? 'Try again' : 'Record'}</span>}
      </button>
      {state === 'rec' && !iconOnly && <span className="recdot" aria-live="polite">● REC</span>}
      {state === 'denied' && <p className="small muted"><Tr en="Microphone not allowed. You can continue without it." pt="O microfone não foi autorizado. Podes continuar sem ele." /></p>}
      {marks && state === 'done' && <p className="heard" lang="en-GB">{marks.map((m, i) => <span key={i} className={m.ok ? 'ok' : 'bad'}>{m.w} </span>)}</p>}
      {state === 'done' && !marks && <p className="small muted"><Tr en="Compare your voice with the model." pt="Compara a tua voz com o modelo." /></p>}
    </div>
  );
}
