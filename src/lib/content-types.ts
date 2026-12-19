import type { TaskName } from '@/components/Sticker';
// Tipos do conteúdo das actividades (guardado em activities.content, JSONB).
// Referências de media: imagem "L01/alex" (→ img:L01/alex), áudio "L01_Dialogue_B", vídeo "L01_Video_Silent".

export type Stage =
  | 'objectives' // objectivos
  | 'context' // contexto visual
  | 'comprehension' // tarefa de compreensão
  | 'model' // modelos
  | 'practice' // prática aplicada
  | 'review' // revisão
  | 'extension'; // extensão opcional

export type Line = { s: string; t: string };

export type ChoiceItem = {
  id: string;
  prompt?: string;
  image?: string;
  audio?: string;
  cue?: number; // reproduzir só esta fala do áudio
  after?: { audio: string; cue?: number }; // áudio da resposta certa, ouvido depois de responder
  options: string[];
  task?: TaskName; // instrução-padrão com sticker
  optionImages?: Record<string, string>; // imagem (ex.: bandeira) ao lado de cada opção
  model?: string; // frase completa que se ouve depois de responder
  answer: string | string[]; // removido antes de enviar ao cliente
  multi?: boolean;
  explain?: string; // explicação mostrada depois da resposta (EN)
  explain_pt?: string;
  prompt_pt?: string;
};

export type GapItem = {
  id: string;
  image?: string;
  speaker?: string;
  before: string;
  after: string;
  answer: string[]; // variantes aceites
  options?: string[];
};

export type TypedItem = {
  card?: { title: string; lines: string[] };
  id: string;
  prompt?: string;
  image?: string;
  audio?: string;
  cue?: number;
  answer: string[];
  kind?: 'comprehension' | 'spelling' | 'number';
  placeholder?: string;
};

export type FormStep = {
  ask: Line & { audio?: string; cue?: number };
  reply: Line & { audio?: string; cue?: number };
  field?: { key: string; label: string; answer: string[]; kind: 'comprehension' | 'spelling' | 'free' };
};

export type GuestCard = { key: string; image: string; first: string; surname: string; country: string };

/** Um degrau da fala. ask/speaker/audio: pergunta que se ouve; say: frase-modelo; frame: ajuda com espaços. */
export type OralStepSeed = {
  step: 'repeat' | 'swap' | 'answer' | 'ask' | 'role' | 'me' | 'final';
  image?: string; card?: { title: string; lines: string[] };
  speaker?: string; ask?: string; audio?: string; cue?: number;
  instruction?: string; instruction_pt?: string;
  say?: string; sayAudio?: string; sayCue?: number;
  frame?: string; keys?: string[]; hints?: string[]; seconds?: number;
  accept?: string[]; // várias respostas certas
  as?: string; // personagem que o aluno faz (voz do modelo)
};

/** block: bloco/objectivo da aula (os parabéns aparecem no fim de cada bloco). */
export type ActivityContent = { block?: string } & (
  | { type: 'intro'; image?: string; heading: string; text_en: string; text_pt: string; objectives_en?: string[]; mission_en?: string; mission_pt?: string }
  | { type: 'reveal'; steps: { image?: string; question: string; answer: string; model?: string; audio?: string; cue?: number }[] }
  | {
      type: 'speak';
      image?: string;
      card?: { title: string; lines: string[]; image?: string };
      steps: { prompt: string; prompt_pt?: string; options?: string[]; info?: boolean; label?: string; speaker?: string; audio?: string; cue?: number; model: string; you?: string }[];
      note_en?: string; note_pt?: string;
    }
  | { type: 'video'; video: string; task_en: string; task_pt: string; questions: ChoiceItem[]; captionsNote_en?: string; captionsNote_pt?: string }
  | {
      type: 'choice';
      image?: string;
      audio?: string;
      transcriptAfter?: boolean;
      passage?: { image?: string; lines: string[] }[]; // texto de leitura
      items: ChoiceItem[];
      feedbackOnly?: boolean; // verificação de contexto: dá feedback, não pontua
    }
  | { type: 'gapfill'; bank?: string[]; items: GapItem[]; note?: string }
  | { type: 'typed'; image?: string; audio?: string; transcriptAfter?: boolean; items: TypedItem[] }
  | { type: 'listen_repeat'; audio: string; image?: string; words?: { label: string; sub?: string; cue: number }[]; tip_en?: string; tip_pt?: string; speak?: boolean; grid?: boolean }
  | { type: 'oral'; image?: string; steps: OralStepSeed[] }
  | {
      type: 'dialogue';
      audio?: string; // falas vêm das marcas (cues) do áudio
      image?: string;
      lines?: Line[]; // usado quando não existe áudio aprovado
      check?: ChoiceItem; // pergunta curta de compreensão antes do modelo (não pontuada)
      roleplay?: boolean;
      roles?: string[];
      speakAs?: string; // diálogo falado: o aluno diz as falas desta personagem
    }
  | { type: 'grammar'; table?: { head: string[]; rows: (string | string[])[][] }; panels?: { title: string; rows: string[]; note?: string; note_pt?: string; image?: string; pics?: string[] }[]; example?: Line[]; rule?: string; rule_pt?: string }
  | { type: 'flashcards'; audio?: string; cards: { image?: string; flag?: string; front: string; back: string; cue?: number; label?: string }[] }
  | { type: 'form'; image?: string; title: string; host: string; guest: string; steps: FormStep[]; swap?: { card: GuestCard; questions: { t: string; audio?: string; cue?: number; model: string }[] } }
  | { type: 'spell_cards'; model: Line[]; cards: GuestCard[]; hostTask?: { audio: string; cue: number; answer: string[]; prompt: string; prompt_pt?: string }; askAudio?: { audio: string; cues: number[] } }
  | { type: 'speaking_cards'; cards: { heading: string; student: string; questions: string[]; models: string[] }[]; pairNote_en?: string; pairNote_pt?: string }
  | { type: 'checklist'; image?: string; items: string[]; timer_s?: number }
  | { type: 'review'; groups: { title: string; items: string[] }[] }
  | { type: 'guess'; character: string; image: string; question_en: string; question_pt: string; options: { label: string; image: string; nationality: string; country: string }[]; secret: string }
  | { type: 'write'; image?: string; fields: { label: string; prefix: string; placeholder: string }[]; model: string[]; note_en?: string; note_pt?: string });

export type ActivityType = ActivityContent['type'];

export type ActivitySeed = {
  slug: string;
  title: string;
  stage: Stage;
  instructions_en: string; instructions_pt: string;
  required?: boolean; // por defeito true; extensões = false
  slides: string; // diapositivos de origem
  content: ActivityContent;
};

export type LessonSeed = {
  slug: string;
  code: string;
  title: string;
  kind: 'lesson' | 'social_club';
  summary_en: string; summary_pt: string;
  objectives: string[];
  source_ref: string;
  status: 'draft' | 'review' | 'published';
  review_note?: string;
  activities: ActivitySeed[];
  slideMap: { slide: string; target: string }[]; // diapositivos sem actividade própria
};

export const SCORED_TYPES: ActivityType[] = ['video', 'choice', 'gapfill', 'typed', 'form'];
