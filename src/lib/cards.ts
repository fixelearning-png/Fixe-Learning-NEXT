// Motor de «cartões»: cada actividade é dividida em ecrãs curtos, um de cada vez (estilo Duolingo).
// Puro e determinístico: o servidor compila os cartões, retira as respostas antes de os enviar ao navegador
// e volta a compilá-los para verificar cada resposta (as respostas nunca saem do servidor antes da tentativa).
import type { ActivityContent, Line } from './content-types';
import { norm, normSpelling , choiceMatch } from './grading';
import type { TaskName } from '@/components/Sticker';
import { oralCheck, type OralMark } from './oral';
import { voiceFor } from './phrases';

/** Degraus da fala (beginner): repetir → trocar uma palavra → responder → perguntar → diálogo falado → falar de si → tarefa final. */
export type OralStep = 'repeat' | 'swap' | 'answer' | 'ask' | 'role' | 'me' | 'final';

type MediaLike = Record<string, { cues?: { start: number; end: number; text: string }[] } | undefined>;

export type Bubble = { s?: string; t: string; t_pt?: string; audio?: string; cue?: number; you?: boolean };
export type Option = { label: string; image?: string; reply?: string };
export type Card = {
  id: string;
  kind: 'info' | 'choice' | 'type' | 'listen' | 'video' | 'prompt' | 'checklist' | 'speak';
  task?: TaskName; // instrução-padrão com sticker (Listen and tap, Look and tap…)
  key?: string; // chave da resposta nas actividades pontuadas (para a submissão final)
  title?: string;
  text?: string; text_pt?: string;
  image?: string;
  card?: { title: string; lines: string[] };
  goals?: string[];
  rows?: string[]; note?: string; note_pt?: string; pics?: string[]; table?: { head: string[]; rows: (string | string[])[][] };
  passage?: { image?: string; lines: string[] }[];
  bubbles?: Bubble[]; // contexto (falas) mostrado por cima da pergunta
  progressive?: boolean; // diálogo: as falas aparecem enquanto o áudio toca
  tiles?: { label: string; sub?: string; cue: number }[]; // grelha de palavras que se ouvem (ex.: números 0–10)
  rollup?: boolean; // fim de diálogo completo: guião inteiro ao lado da foto, a subir devagar com o áudio
  prompt?: string; prompt_pt?: string;
  gap?: { before: string; after: string };
  big?: string; sub?: string; // palavra grande (números, países)
  audio?: string; cue?: number; autoplay?: boolean;
  video?: string;
  options?: Option[]; multi?: boolean;
  input?: { label: string; placeholder?: string; prefix?: string; kind?: 'number' | 'spelling' | 'text' };
  items?: string[]; timer?: number;
  model?: string; // forma-modelo mostrada depois (cartões de produção / prompt)
  after?: { audio?: string; cue?: number }; // áudio do modelo depois de responder
  // --- fala (kind 'speak') ---
  step?: OralStep;
  say?: string; // frase que o aluno diz (visível em «repeat» e «role»; nos outros só aparece depois)
  frame?: string; // ajuda: «My name’s ___. I’m in Class ___.»
  hints?: string[]; // tarefa final: tópicos
  seconds?: number; // tempo máximo de gravação
  record?: boolean; // tarefa final: a gravação vai para o professor
  keys?: string[]; // palavras obrigatórias (só no servidor)
  voice?: 'M' | 'F'; // voz da frase certa (personagem que a diz)
  // --- só no servidor (retirado antes de enviar) ---
  answer?: string | string[];
  accept?: string[]; spelling?: boolean; pattern?: string; fix?: string; free?: boolean;
  explain?: string; explain_pt?: string;
};
/** say: frase completa e certa que se ouve depois de responder (nunca a opção errada). */
export type CheckResult = { correct: boolean; expected: string; explain?: string; explain_pt?: string; fixed?: string; say?: string;
  /** fala: true (percebido), false (tentou, não percebido), 'rec' (gravado sem reconhecimento), 'skip' (não falou) */
  oral?: boolean | 'rec' | 'skip'; marks?: OralMark[];
  /** conta para a nota (falso: escrita livre e fala) — vem do servidor */
  graded?: boolean };

const NAMES = ['Alex', 'Mia', 'Teacher Carlos', 'Nia', 'Beatriz', 'Mateus'];
const hash = (s: string) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
/** Baralha de forma estável (igual no servidor e no cliente). */
export function shuffle<T>(arr: T[], seed: string): T[] {
  const a = [...arr]; let h = hash(seed);
  for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const uniq = (a: string[]) => [...new Set(a)];
function pickDistractors(answer: string, pool: string[], n: number, seed: string) {
  return shuffle(uniq(pool.filter((p) => norm(p) !== norm(answer))), seed).slice(0, n);
}
const opts = (answer: string, distractors: string[], seed: string): Option[] => shuffle([answer, ...distractors], seed).map((label) => ({ label }));
const splitLine = (t: string): Line => { const i = t.indexOf(': '); return i > 0 ? { s: t.slice(0, i), t: t.slice(i + 2) } : { s: '', t }; };

/** Soletração errada plausível: troca duas letras ou uma vogal. */
function misspell(word: string, k: number): string {
  const w = word.toUpperCase().split('');
  if (k === 0 && w.length > 2) { const i = 1 + (hash(word) % (w.length - 2)); [w[i], w[i + 1]] = [w[i + 1], w[i]]; }
  else { const V = 'AEIOU'; const i = w.findIndex((c, j) => j > 0 && V.includes(c)); if (i > 0) w[i] = V[(V.indexOf(w[i]) + 1 + k) % 5]; else w.push(w[w.length - 1]); }
  return w.join(' – ');
}
const spelled = (word: string) => word.toUpperCase().split('').join(' – ');

/** Converte o modelo «Hi! I’m ___.» numa expressão que aceita qualquer nome, com «I am» = «I’m». */
function templatePattern(tpl: string) {
  const core = norm(tpl).replace(/[!.?,]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(hi|hello) /, '');
  const esc = core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/_+/g, '([a-zà-ÿ\'-]+( [a-zà-ÿ\'-]+)?)').replace(/i'm/g, "(i'm|i am|im)").replace(/ /g, '[ ,]*');
  const greet = '((hi|hello|good morning)[ ,]*)?';
  return `^${greet}${esc}( and you)?$`;
}
const cap = (s: string) => s.replace(/(^|\s)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());

export function buildCards(act: { slug: string; content: ActivityContent; title?: string }, media: MediaLike): Card[] {
  const c = act.content as any;
  const id = (x: string | number) => `${act.slug}:${x}`;
  const cues = (a?: string) => (a ? media[`audio:${a}`]?.cues ?? [] : []);
  const out: Card[] = [];
  switch (c.type) {
    case 'intro':
      out.push({ id: id('intro'), kind: 'info', image: c.image, title: c.heading, goals: c.objectives_en });
      break;
    case 'reveal':
      c.steps.forEach((s: any, i: number) => {
        const names = c.steps.every((x: any) => NAMES.includes(x.answer));
        const pool = uniq([...c.steps.map((x: any) => x.answer), ...(names ? NAMES : [])]);
        out.push({ id: id(i), kind: 'choice', task: s.task, image: s.image, prompt: s.question, options: opts(s.answer, pickDistractors(s.answer, pool, 2, id(i)), id(i) + 'o'), answer: s.answer, model: s.model, audio: s.audio, cue: s.cue });
      });
      break;
    case 'speak':
      c.steps.forEach((s: any, i: number) => {
        const bubble: Bubble = { s: s.speaker, t: s.prompt, t_pt: s.prompt_pt, audio: s.audio, cue: s.cue };
        const ctx = s.speaker === 'You' || s.speaker === 'Report' ? [] : [bubble];
        const base = { id: id(i), image: i === 0 ? c.image : c.image, card: c.card };
        if (s.info) out.push({ ...base, kind: 'info', bubbles: [bubble] });
        else if (s.options) out.push({ ...base, kind: 'choice', bubbles: ctx, prompt: ctx.length ? undefined : s.prompt, prompt_pt: s.prompt_pt, options: shuffle(s.options as string[], id(i)).map((label) => ({ label })), answer: s.options[0], audio: ctx.length ? undefined : s.audio });
        else if (s.you) out.push({ ...base, kind: 'type', bubbles: ctx, input: { label: s.label ?? 'Your name', placeholder: s.you.replace(/_+\.?/g, '…') }, pattern: templatePattern(s.you), fix: s.you, model: s.model });
        else out.push({ ...base, kind: 'prompt', bubbles: [bubble], model: s.model });
      });
      break;
    case 'video':
      out.push({ id: id('video'), kind: 'video', video: c.video });
      c.questions.forEach((q: any) => {
        // As perguntas aparecem com o vídeo ao lado (sem imagem própria), para o aluno poder rever.
        const o = (q.options as (string | { label: string; image?: string })[]).map((x) => (typeof x === 'string' ? { label: x } : x));
        out.push({ id: id(q.id), key: q.id, kind: 'choice', multi: !!q.multi, task: q.task, prompt: q.prompt, prompt_pt: q.prompt_pt, image: q.image, video: q.image ? undefined : c.video,
          options: o, answer: q.answer, model: q.model, explain: q.explain, explain_pt: q.explain_pt });
      });
      break;
    case 'choice':
      c.items.forEach((it: any, i: number) => out.push({
        id: id(it.id), key: c.feedbackOnly ? undefined : it.id, kind: 'choice', multi: it.multi, prompt: it.prompt, prompt_pt: it.prompt_pt,
        image: it.image ?? (i === 0 || c.feedbackOnly ? c.image : undefined) ?? c.image, audio: it.audio ?? c.audio, cue: it.cue,
        passage: c.passage,
        options: it.options.map((label: string) => ({ label, image: it.optionImages?.[label] })), answer: it.answer, model: it.model, task: it.task, explain: it.explain, explain_pt: it.explain_pt,
        after: it.after, // depois de responder: o áudio da resposta (ex.: «Ten cars. Ten cars.»)
      }));
      break;
    case 'gapfill':
      c.items.forEach((it: any) => {
        const pool: string[] = it.options ?? c.bank ?? [];
        out.push({ id: id(it.id), key: it.id, kind: pool.length ? 'choice' : 'type', image: it.image, bubbles: it.speaker ? undefined : undefined, prompt: it.speaker,
          gap: { before: it.before, after: it.after }, options: pool.length ? shuffle(pool, id(it.id)).map((label) => ({ label })) : undefined,
          input: pool.length ? undefined : { label: 'Answer' }, answer: it.answer[0], accept: it.answer });
      });
      break;
    case 'typed':
      c.items.forEach((it: any, i: number) => out.push({
        id: id(it.id), key: it.id, kind: 'type', card: it.card, image: it.image ?? c.image, prompt: !it.prompt || /^[a-e]\.$/.test(it.prompt) ? undefined : it.prompt,
        audio: it.audio ?? (i === 0 ? c.audio : undefined), cue: it.cue, autoplay: !!it.audio || typeof it.cue === 'number',
        input: { label: it.kind === 'number' ? 'Number' : it.kind === 'spelling' ? 'Spelling' : 'Answer', placeholder: it.placeholder, kind: it.kind === 'number' ? 'number' : 'text' },
        answer: it.answer[0], accept: it.answer, spelling: it.kind === 'spelling',
      }));
      break;
    case 'listen_repeat': {
      const q = cues(c.audio);
      // Grelha: todas as palavras num só ecrã; tocar numa diz só essa, e há um botão para ouvir todas (revisão).
      if (c.grid && c.words) { out.push({ id: id('grid'), kind: 'info', tiles: c.words, audio: c.audio, task: 'listen' }); break; }
      if (c.speak && (c.words || q.length)) {
        // Piloto da fala: ouvir o modelo e dizer (microfone é a tarefa principal, com correcção).
        if (c.words) c.words.forEach((w: any) => out.push({ id: id(`w${w.cue}`), kind: 'speak', step: 'repeat', big: w.label, sub: w.sub, say: w.sub ?? w.label, audio: c.audio, cue: w.cue, autoplay: true }));
        else q.forEach((x, i) => {
          // A fala é de outra pessoa (Teacher, Mia…): aparece no balão azul dela e o aluno repete no seu próprio balão.
          const l = splitLine(x.text); const who = l.s && !/^narrator$/i.test(l.s) ? l.s : undefined;
          out.push({ id: id(i), kind: 'speak', step: 'repeat', image: c.image, sub: who ? undefined : l.s || undefined, say: l.t, audio: c.audio, cue: i, autoplay: true,
            bubbles: who ? [{ s: who, t: l.t, audio: c.audio, cue: i }] : undefined });
        });
        break;
      }
      if (c.words) c.words.forEach((w: any) => out.push({ id: id(`w${w.cue}`), kind: 'listen', big: w.label, sub: w.sub, audio: c.audio, cue: w.cue, autoplay: true }));
      else if (q.length) q.forEach((x, i) => { const l = splitLine(x.text); out.push({ id: id(i), kind: 'listen', image: c.image, bubbles: [{ s: l.s, t: l.t, audio: c.audio, cue: i }], audio: c.audio, cue: i, autoplay: true }); });
      else out.push({ id: id('l'), kind: 'info', image: c.image, audio: c.audio, text: c.tip_en, text_pt: c.tip_pt });
      break;
    }
    case 'dialogue': {
      const q = cues(c.audio);
      const lines: Bubble[] = q.length ? q.map((x, i) => ({ ...splitLine(x.text), audio: c.audio, cue: i })) : (c.lines ?? []).map((l: Line) => ({ ...l }));
      if (c.check) out.push({ id: id('check'), kind: 'choice', task: c.check.task, image: c.image, audio: c.audio, autoplay: true, prompt: c.check.prompt, options: c.check.options.map((label: string) => ({ label })), answer: c.check.answer });
      out.push({ id: id('listen'), kind: 'info', image: c.image, bubbles: lines, progressive: true, audio: c.audio });
      if (c.speakAs) {
        // Diálogo falado: as falas da outra personagem ouvem-se; as da personagem do aluno são ditas pelo aluno.
        lines.forEach((l, i) => {
          if (l.s !== c.speakAs) return;
          const prev = i > 0 && lines[i - 1].s !== c.speakAs ? [lines[i - 1]] : [];
          out.push({ id: id(`s${i}`), kind: 'speak', step: 'role', image: c.image, bubbles: prev, prompt: `You are ${c.speakAs}.`, say: l.t, after: { audio: l.audio, cue: l.cue }, voice: voiceFor(c.speakAs) });
        });
      } else if (c.roleplay) {
        const texts = lines.map((l) => l.t);
        lines.forEach((l, i) => {
          if (!l.s) return;
          const prev = i > 0 ? [lines[i - 1]] : [];
          out.push({ id: id(`r${i}`), kind: 'choice', image: c.image, bubbles: prev, prompt: `${l.s}:`, options: opts(l.t, pickDistractors(l.t, texts, 2, id(`r${i}`)), id(`r${i}o`)), answer: l.t, after: { audio: l.audio, cue: l.cue }, voice: voiceFor(l.s) });
        });
      }
      // No fim da prática, a conversa completa em guião (só diálogos completos com áudio).
      if (q.length >= 3) out.push({ id: id('rollup'), kind: 'info', rollup: true, image: c.image, bubbles: lines, audio: c.audio, task: 'listen' });
      break;
    }
    case 'grammar':
      if (c.table) out.push({ id: id('table'), kind: 'info', table: c.table });
      (c.panels ?? []).forEach((p: any, i: number) => out.push({ id: id(`p${i}`), kind: 'info', title: p.title, rows: p.rows, note: p.note, note_pt: p.note_pt, image: p.image, pics: p.pics }));
      if (c.example) out.push({ id: id('ex'), kind: 'info', bubbles: c.example, note: c.rule, note_pt: c.rule_pt });
      else if (c.rule && out.length) { const l = out[out.length - 1]; l.note = [l.note, c.rule].filter(Boolean).join(' · '); l.note_pt = [l.note_pt, c.rule_pt].filter(Boolean).join(' · ') || undefined; }
      break;
    case 'flashcards': {
      const backs = c.cards.map((k: any) => k.back);
      c.cards.forEach((k: any, i: number) => out.push({ id: id(i), kind: 'choice', image: k.image, big: k.front, sub: k.label, task: 'nationality', options: opts(k.back, pickDistractors(k.back, backs, 2, id(i)), id(`${i}o`)), answer: k.back, after: { audio: c.audio, cue: k.cue } }));
      break;
    }
    case 'form': {
      let pending: Bubble[] = [];
      c.steps.forEach((s: any, i: number) => {
        const b: Bubble[] = [...pending, { ...s.ask }, { ...s.reply }];
        if (!s.field) { pending = b; return; }
        pending = [];
        out.push({ id: id(s.field.key), key: s.field.key, kind: 'type', image: i === 0 ? c.image : undefined, bubbles: b, progressive: true,
          input: { label: cap(s.field.label.toLowerCase()), kind: s.field.kind === 'spelling' ? 'spelling' : 'text' }, card: undefined,
          answer: s.field.answer[0], accept: s.field.answer, spelling: s.field.kind === 'spelling' });
      });
      if (c.swap && c.swap.questions.length > 1) {
        const models = c.swap.questions.map((x: any) => x.model);
        c.swap.questions.forEach((x: any, i: number) => out.push({ id: id(`swap${i}`), kind: 'choice', image: i === 0 ? c.swap.card.image : undefined,
          card: i === 0 ? undefined : undefined, bubbles: [{ s: c.host, t: x.t, audio: x.audio, cue: x.cue }], prompt: 'You:',
          options: opts(x.model, pickDistractors(x.model, models, 2, id(`swap${i}`)), id(`swap${i}o`)), answer: x.model }));
      }
      break;
    }
    case 'spell_cards':
      out.push({ id: id('model'), kind: 'info', bubbles: c.model.map((l: Line) => ({ s: `Student ${l.s}`, t: l.t })) });
      c.cards.forEach((k: any, i: number) => {
        const right = spelled(k.surname);
        out.push({ id: id(`c${i}`), kind: 'choice', image: k.image, bubbles: [{ s: 'Host', t: 'How do you spell your surname?', audio: c.askAudio?.audio, cue: c.askAudio?.cues?.[0] }],
          prompt: 'You:', options: opts(right, [misspell(k.surname, 0), misspell(k.surname, 1)], id(`c${i}o`)), answer: right });
      });
      if (c.hostTask) out.push({ id: id('host'), key: 'host', kind: 'type', prompt: c.hostTask.prompt, prompt_pt: c.hostTask.prompt_pt, audio: c.hostTask.audio, cue: c.hostTask.cue, autoplay: true,
        input: { label: 'Surname', kind: 'spelling' }, answer: c.hostTask.answer[0], accept: c.hostTask.answer, spelling: true });
      break;
    case 'speaking_cards':
      c.cards.forEach((k: any, i: number) => k.questions.forEach((qq: string, j: number) => out.push({ id: id(`${i}-${j}`), kind: 'prompt', big: qq, sub: `${k.heading} · ${k.student}`, model: k.models[j] })));
      break;
    case 'oral':
      c.steps.forEach((st: any, i: number) => out.push({
        id: id(i), kind: 'speak', step: st.step, image: st.image ?? (i === 0 ? c.image : undefined), card: st.card,
        bubbles: st.ask ? [{ s: st.speaker, t: st.ask, audio: st.audio, cue: st.cue }] : undefined,
        prompt: st.instruction, prompt_pt: st.instruction_pt, say: st.say, frame: st.frame, hints: st.hints, seconds: st.seconds, record: st.step === 'final',
        keys: st.keys, pattern: st.step === 'me' ? st.frame : undefined, after: st.sayAudio ? { audio: st.sayAudio, cue: st.sayCue } : undefined,
        audio: st.step === 'repeat' ? st.sayAudio : undefined, cue: st.step === 'repeat' ? st.sayCue : undefined,
        accept: st.accept, voice: voiceFor(st.as),
      }));
      break;
    case 'checklist':
      out.push({ id: id('check'), kind: 'checklist', image: c.image, items: c.items, timer: c.timer_s });
      break;
    case 'review':
      c.groups.forEach((g: any, i: number) => out.push({ id: id(i), kind: 'info', title: g.title, rows: g.items }));
      break;
    case 'guess':
      out.push({ id: id('guess'), kind: 'choice', image: c.image, prompt: `Ask ${c.character}: Are you …?`, prompt_pt: c.question_pt,
        options: c.options.map((o: any) => ({ label: `Are you ${o.label}?`, image: o.image, reply: o.label === c.secret ? 'Yes, I am.' : `No, I’m not. I’m from ${c.options.find((x: any) => x.label === c.secret)?.country}.` })),
        answer: `Are you ${c.secret}?` });
      break;
    case 'write':
      c.fields.forEach((f: any, i: number) => out.push({ id: id(i), kind: 'type', image: i === 0 ? c.image : undefined, input: { label: f.label, placeholder: f.placeholder, prefix: f.prefix },
        free: true, model: i === c.fields.length - 1 ? c.model.join(' ') : undefined }));
      break;
  }
  // Escolhas sobre diálogos completos (ex.: Diálogos B e A): no fim, o guião de cada conversa.
  if (c.type === 'choice' && c.transcriptAfter) {
    const seen = new Set<string>();
    for (const it of c.items ?? []) {
      const a: string | undefined = it.audio; if (!a || seen.has(a)) continue; seen.add(a);
      const q = cues(a); if (q.length < 3) continue;
      const img = (c.items as any[]).find((x) => x.audio === a && x.image)?.image ?? c.image;
      out.push({ id: id(`rollup-${a}`), kind: 'info', rollup: true, image: img, bubbles: q.map((x, i) => ({ ...splitLine(x.text), audio: a, cue: i })), audio: a, task: 'listen' });
    }
  }
  for (const k of out) if (!k.task) k.task = defaultTask(k, c.type);
  // Na mesma conversa a fotografia fica: um degrau sem imagem mantém a do degrau anterior (só mudam os balões).
  let lastImg: string | undefined;
  for (const k of out) {
    if (k.kind !== 'speak' || k.big) continue;
    if (k.image) lastImg = k.image;
    else if (lastImg && k.step !== 'final' && k.step !== 'me') k.image = lastImg;
  }
  return out;
}

function defaultTask(k: Card, type: string): TaskName | undefined {
  if (k.kind === 'video') return 'watch';
  if (k.kind === 'listen') return 'repeat';
  if (k.kind === 'speak') return ({ repeat: 'say', swap: 'speak', answer: 'answer', ask: 'ask', role: 'role', me: 'aboutme', final: 'final' } as const)[k.step ?? 'repeat'];
  if (k.kind === 'type') return k.free ? 'write' : (k.audio && !k.image ? 'listen' : 'write');
  if (k.kind === 'choice') {
    if (k.multi) return type === 'video' ? 'watchtick' : 'tap';
    if (k.gap) return 'complete';
    if (type === 'video') return k.image ? 'look' : 'watchtap';
    if ((k.audio || k.bubbles?.length) && !k.big) return 'listen';
    if (k.image) return 'look';
    return 'tap';
  }
  return undefined;
}

const PRIVATE: (keyof Card)[] = ['answer', 'accept', 'spelling', 'pattern', 'fix', 'free', 'explain', 'explain_pt', 'keys'];
/** Cartão sem respostas, para o navegador. */
export function publicCard(card: Card): Card {
  const c = { ...card };
  for (const k of PRIVATE) delete c[k];
  if (c.kind === 'choice' || c.kind === 'type') delete c.model; // o modelo revela a resposta: só vem depois, em CheckResult.say
  if (c.kind === 'speak' && c.step !== 'repeat' && c.step !== 'role') delete c.say; // nos degraus de produção a frase só aparece depois
  return c;
}

/** Frase completa e certa para ouvir depois de responder. */
function fullSentence(card: Card, expected: string): string {
  if (card.gap) return `${card.gap.before ?? ''} ${expected} ${card.gap.after ?? ''}`.replace(/\s+([’'])/g, '$1').replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').trim();
  return card.model ?? expected;
}

export function checkCard(card: Card, given: unknown): CheckResult {
  if (card.kind === 'speak') return checkSpeak(card, given);
  const r = checkInner(card, given);
  if (card.kind === 'choice' && !card.multi) r.say = fullSentence(card, String(Array.isArray(card.answer) ? card.answer[0] : card.answer ?? ''));
  else if (card.kind === 'type') r.say = card.pattern ? (r.correct ? undefined : r.fixed) : (card.free ? card.model : fullSentence(card, String(card.answer ?? card.model ?? '')));
  return r;
}

function checkInner(card: Card, given: unknown): CheckResult {
  const exp = Array.isArray(card.answer) ? card.answer.join(', ') : card.answer ?? card.model ?? '';
  const base = { explain: card.explain, explain_pt: card.explain_pt };
  if (card.kind === 'choice') {
    if (card.multi) {
      const a = (Array.isArray(card.answer) ? card.answer : [card.answer]).map(norm).sort();
      const g = (Array.isArray(given) ? given : []).map(norm).sort();
      return { correct: JSON.stringify(a) === JSON.stringify(g), expected: exp, ...base };
    }
    return { correct: choiceMatch(given, card.answer, card.options), expected: exp, ...base };
  }
  if (card.kind === 'type') {
    const g = String(given ?? '').trim();
    if (card.free) return { correct: g.length > 0, expected: card.model ?? '' };
    if (card.pattern) {
      const n = norm(g).replace(/[!.?,]/g, ' ').replace(/\s+/g, ' ').trim();
      if (new RegExp(card.pattern).test(n)) return { correct: true, expected: '' };
      // Correcção automática: usa a palavra que o aluno escreveu (o nome) no modelo certo.
      const words = g.replace(/[!.?,]/g, ' ').trim().split(/\s+/);
      const k = words.findIndex((w) => /^(am|i['’]m|im|is|from)$/i.test(w));
      const name = cap(words.slice(k >= 0 ? k + 1 : Math.max(0, words.length - 2)).filter((w) => !/^(hi|hello|my|name|i)$/i.test(w)).join(' ').toLowerCase()) || '…';
      return { correct: false, expected: (card.fix ?? '').replace(/_+/g, name), fixed: (card.fix ?? '').replace(/_+/g, name) };
    }
    const acc = card.accept ?? [String(card.answer ?? '')];
    const ok = card.spelling ? acc.some((a) => normSpelling(a) === normSpelling(g)) : acc.some((a) => norm(a).replace(/[.!?,]/g, '') === norm(g).replace(/[.!?,]/g, ''));
    return { correct: ok, expected: String(card.answer ?? ''), ...base };
  }
  return { correct: true, expected: '' };
}

/** Fala: given = { alts: [...] } (o que o navegador ouviu), 'norec' (gravou sem reconhecimento) ou 'skip' (não falou). */
function checkSpeak(card: Card, given: unknown): CheckResult {
  const model = card.say ?? '';
  const base = { expected: model, say: model || undefined };
  if (given === 'skip') return { correct: false, oral: 'skip', ...base };
  if (card.step === 'final') return { correct: true, oral: 'rec', ...base };
  const alts = (given && typeof given === 'object' && Array.isArray((given as any).alts) ? (given as any).alts : []).map(String).slice(0, 5);
  if (!alts.length) return { correct: true, oral: 'rec', ...base };
  // Várias respostas certas (ex.: «Yes, I am.» / «No, I’m not.»): vale a que estiver mais perto.
  const models = card.accept?.length ? card.accept : [model];
  let best = oralCheck(alts, models[0], { keys: card.keys, pattern: card.pattern }); let said = models[0];
  for (const mo of models.slice(1)) { const r = oralCheck(alts, mo, { keys: card.keys }); if ((r.ok && !best.ok) || (r.ok === best.ok && r.score > best.score)) { best = r; said = mo; } }
  return { correct: best.ok, oral: best.ok, marks: best.marks.length ? best.marks : undefined, expected: said, say: said || undefined };
}
