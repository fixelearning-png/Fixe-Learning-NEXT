// Stickers da Fixe Learning: quadrado arredondado azul-marinho com desenho branco de traço arredondado.
// Redesenhados em SVG a partir dos stickers aprovados (book, microphone, next, pair-work, reveal, transcript,
// video, whiteboard, word-bank, write, audio, back) e completados com os que faltavam, no mesmo estilo.
import React, { type CSSProperties } from 'react';

export type StickerName =
  | 'book' | 'mic' | 'next' | 'back' | 'pair' | 'eye' | 'transcript' | 'video' | 'board' | 'words' | 'write' | 'audio'
  | 'slow' | 'lock' | 'check' | 'mistakes' | 'phrases' | 'grammar' | 'help' | 'pdf' | 'translate' | 'tick' | 'cross' | 'menu' | 'expand' | 'shrink';

const P: Record<StickerName, React.ReactElement> = {
  book: <><path d="M32 22c-6-4-12-5-18-4v26c6-1 12 0 18 4 6-4 12-5 18-4V18c-6-1-12 0-18 4z" /><path d="M32 22v26" /></>,
  mic: <><rect x="25" y="12" width="14" height="24" rx="7" /><path d="M19 31c0 8 6 13 13 13s13-5 13-13" /><path d="M32 44v7M25 51h14" /></>,
  next: <><path d="M17 32h28" /><path d="M36 22l10 10-10 10" /></>,
  back: <><path d="M47 32H19" /><path d="M28 22L18 32l10 10" /></>,
  pair: <><circle cx="25" cy="25" r="6" /><path d="M14 47v-3c0-7 5-11 11-11s11 4 11 11v3" /><circle cx="41" cy="27" r="5" /><path d="M40 35c6 0 10 4 10 10v2" /></>,
  eye: <><path d="M11 32c5-8 12-13 21-13s16 5 21 13c-5 8-12 13-21 13s-16-5-21-13z" /><circle cx="32" cy="32" r="5" /></>,
  transcript: <><path d="M21 13h15l8 8v30H21z" /><path d="M36 13v8h8" /><path d="M26 31h13M26 37h13M26 43h9" /></>,
  video: <><rect x="13" y="18" width="38" height="28" rx="7" /><path d="M29 26l9 6-9 6z" /></>,
  board: <><rect x="14" y="14" width="36" height="26" rx="5" /><path d="M26 30h12M24 40l-4 9M40 40l4 9" /></>,
  words: <><rect x="12" y="20" width="18" height="24" rx="4" /><rect x="34" y="20" width="18" height="24" rx="4" /><path d="M17 38l4-12 4 12M18.5 34h5" /><circle cx="42" cy="34" r="4.5" /><path d="M46.5 29v9" /></>,
  write: <><path d="M17 45l2-8 19-19 6 6-19 19z" /><path d="M34 22l6 6" /><path d="M33 49h14" /></>,
  audio: <><path d="M14 27h7l10-8v26l-10-8h-7z" /><path d="M38 26c3 3 3 9 0 12M43 21c6 6 6 16 0 22" /></>,
  slow: <><path d="M14 42h30a10 10 0 00-30 0z" /><path d="M44 42c4 0 7-2 8-6l-4-2" /><circle cx="50" cy="31" r="2.5" /><path d="M18 42l-2 5M38 42l2 5" /></>,
  lock: <><rect x="17" y="29" width="30" height="21" rx="5" /><path d="M23 29v-5a9 9 0 0118 0v5" /><path d="M32 37v5" /></>,
  check: <><circle cx="32" cy="32" r="18" /><path d="M24 32l6 6 11-12" /></>,
  mistakes: <><path d="M45 25a14 14 0 00-25-3" /><path d="M19 15v8h8" /><path d="M19 39a14 14 0 0025 3" /><path d="M45 49v-8h-8" /></>,
  phrases: <><path d="M13 17h26a4 4 0 014 4v12a4 4 0 01-4 4H24l-7 6v-6h-4a4 4 0 01-4-4V21a4 4 0 014-4z" /><path d="M47 27h2a4 4 0 014 4v11a4 4 0 01-4 4h-2v5l-6-5H31" /></>,
  grammar: <><rect x="13" y="15" width="38" height="34" rx="5" /><path d="M13 26h38M26 15v34" /><path d="M31 33h14M31 40h10" /></>,
  help: <><circle cx="32" cy="32" r="18" /><path d="M26 27a6 6 0 1110 4c-2 2-4 3-4 6" /><path d="M32 43v1" /></>,
  pdf: <><path d="M21 13h15l8 8v30H21z" /><path d="M36 13v8h8" /><path d="M32 29v14M26 37l6 6 6-6" /></>,
  translate: <><path d="M12 17h20M22 13v4M16 17c2 8 7 14 14 17M28 17c-2 8-7 14-14 17" /><path d="M33 50l8-20 8 20M36 44h10" /></>,
  tick: <><path d="M18 33l9 9 19-20" /></>,
  cross: <><path d="M21 21l22 22M43 21L21 43" /></>,
  menu: <><path d="M17 21h30M17 32h30M17 43h30" /></>,
  expand: <><path d="M15 26V15h11M38 15h11v11M49 38v11H38M26 49H15V38" /></>,
  shrink: <><path d="M26 15v11H15M49 26H38V15M38 49V38h11M15 38h11v11" /></>,
};

type Props = { name: StickerName; size?: number; tone?: 'navy' | 'orange' | 'light' | 'line' | 'ok' | 'bad'; title?: string; className?: string; style?: CSSProperties };

/** tone: navy (por omissão) · orange (acção) · light (sobre a barra escura) · line (só o desenho, cor do texto) · ok / bad (certo / errado). */
export default function Sticker({ name, size = 40, tone = 'navy', title, className, style }: Props) {
  const bg = { navy: '#0a1a36', orange: '#ff6800', light: 'rgba(255,255,255,.12)', line: 'none', ok: '#17803d', bad: '#b42318' }[tone];
  const fg = tone === 'line' ? 'currentColor' : '#fff';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`sticker ${className ?? ''}`} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {bg !== 'none' && <rect x="1" y="1" width="62" height="62" rx="16" fill={bg} />}
      <g fill="none" stroke={fg} strokeWidth={tone === 'line' ? 4.5 : 4} strokeLinecap="round" strokeLinejoin="round">{P[name]}</g>
    </svg>
  );
}

/** Instruções-padrão, sempre as mesmas, com o sticker correspondente. */
export const TASKS = {
  listen: { icon: 'audio', en: 'Listen and tap.', pt: 'Ouve e toca.' },
  look: { icon: 'eye', en: 'Look and tap.', pt: 'Observa e toca.' },
  repeat: { icon: 'mic', en: 'Listen and repeat.', pt: 'Ouve e repete.' },
  write: { icon: 'write', en: 'Write.', pt: 'Escreve.' },
  watch: { icon: 'video', en: 'Watch.', pt: 'Vê.' },
  watchtick: { icon: 'video', en: 'Watch and tick.', pt: 'Vê e marca.' },
  watchtap: { icon: 'video', en: 'Watch and tap.', pt: 'Vê e toca.' },
  tap: { icon: 'next', en: 'Tap.', pt: 'Toca.' },
  read: { icon: 'book', en: 'Read.', pt: 'Lê.' },
  speak: { icon: 'mic', en: 'Say it.', pt: 'Diz em voz alta.' },
  say: { icon: 'mic', en: 'Listen and say.', pt: 'Ouve e diz.' },
  answer: { icon: 'mic', en: 'Answer.', pt: 'Responde em voz alta.' },
  ask: { icon: 'mic', en: 'Ask.', pt: 'Pergunta em voz alta.' },
  role: { icon: 'mic', en: 'Say your line.', pt: 'Diz a tua fala.' },
  aboutme: { icon: 'mic', en: 'Talk about you.', pt: 'Fala de ti.' },
  final: { icon: 'mic', en: 'Speak and record.', pt: 'Fala e grava.' },
  complete: { icon: 'write', en: 'Complete.', pt: 'Completa.' },
  nationality: { icon: 'words', en: 'Tap the nationality.', pt: 'Toca na nacionalidade.' },
} as const satisfies Record<string, { icon: StickerName; en: string; pt: string }>;
export type TaskName = keyof typeof TASKS;
