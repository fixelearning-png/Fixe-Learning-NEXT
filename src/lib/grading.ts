// Correcção automática (pura, testável). Corre só no servidor: as respostas certas não são enviadas ao navegador
// antes da tentativa. Speaking e produção livre NÃO são avaliados automaticamente (sem mecanismo validado).
import type { ActivityContent, ChoiceItem } from './content-types';

export type ItemFeedback = { id: string; correct: boolean; expected: string | string[]; given: unknown; kind?: string };
export type GradeResult = { score: number; max: number; items: ItemFeedback[] };

const APOS = /[’‘`´]/g;
export function norm(s: unknown): string {
  return String(s ?? '')
    .replace(APOS, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/[.!?,;:]+$/g, '')
    .trim();
}
/** Soletração: ignora espaços, travessões e pontos entre letras ("L – I – M – A" = "lima"). */
/**
 * Resposta de escolha: igual sem contar maiúsculas, espaços e apóstrofos tipográficos —
 * excepto quando as opções só diferem em maiúsculas (sílaba forte: «BRA·zil» / «Bra·ZIL»): aí tem de ser a opção exacta.
 */
export function choiceMatch(given: unknown, answer: unknown, options?: unknown[]): boolean {
  const soft = (x: unknown) => String(x ?? '').replace(APOS, "'").replace(/\s+/g, ' ').trim();
  const opts = (options ?? []).map((o: any) => norm(o?.label ?? o));
  const caseOnly = new Set(opts).size < opts.length;
  return caseOnly ? soft(given) === soft(answer) : norm(given) === norm(answer);
}

export const normSpelling = (s: unknown) => norm(s).replace(/[\s\-–—.·]/g, '');
const normSentence = (s: unknown) => norm(s).replace(/[.!?,]/g, '').replace(/\s+/g, ' ');

function matches(given: unknown, accepted: string[], kind?: string) {
  if (kind === 'spelling') return accepted.some((a) => normSpelling(a) === normSpelling(given));
  return accepted.some((a) => normSentence(a) === normSentence(given));
}

function gradeChoice(items: ChoiceItem[], answers: Record<string, unknown>): ItemFeedback[] {
  return items.map((it) => {
    const given = answers[it.id];
    if (it.multi) {
      const exp = (Array.isArray(it.answer) ? it.answer : [it.answer]).map(norm).sort();
      const got = (Array.isArray(given) ? given : []).map(norm).sort();
      return { id: it.id, correct: JSON.stringify(exp) === JSON.stringify(got), expected: it.answer, given };
    }
    return { id: it.id, correct: choiceMatch(given, it.answer, (it as any).options), expected: it.answer, given };
  });
}

export function grade(content: ActivityContent, answers: Record<string, unknown>): GradeResult | null {
  let items: ItemFeedback[] = [];
  switch (content.type) {
    case 'choice':
      items = gradeChoice(content.items, answers);
      break;
    case 'video':
      if (!content.questions.length) return null;
      items = gradeChoice(content.questions, answers);
      break;
    case 'gapfill':
      items = content.items.map((it) => ({ id: it.id, correct: matches(answers[it.id], it.answer), expected: it.answer[0], given: answers[it.id] }));
      break;
    case 'typed':
      items = content.items.map((it) => ({ id: it.id, kind: it.kind, correct: matches(answers[it.id], it.answer, it.kind === 'spelling' ? 'spelling' : undefined), expected: it.answer[0], given: answers[it.id] }));
      break;
    case 'form':
      items = content.steps
        .filter((s) => s.field && s.field.kind !== 'free')
        .map((s) => ({ id: s.field!.key, kind: s.field!.kind, correct: matches(answers[s.field!.key], s.field!.answer, s.field!.kind), expected: s.field!.answer[0], given: answers[s.field!.key] }));
      break;
    case 'spell_cards':
      if (!content.hostTask) return null;
      items = [{ id: 'host', kind: 'spelling', correct: matches(answers.host, content.hostTask.answer, 'spelling'), expected: content.hostTask.answer[0], given: answers.host }];
      break;
    default:
      return null; // actividades de conclusão (sem pontuação)
  }
  return { score: items.filter((i) => i.correct).length, max: items.length, items };
}

/** Remove as respostas antes de enviar o conteúdo ao navegador. */
export function stripAnswers(content: ActivityContent): ActivityContent {
  const c = structuredClone(content) as any;
  const strip = (arr: any[]) => arr?.forEach((i) => { delete i.answer; delete i.explain; });
  if (c.type === 'choice' && !c.feedbackOnly) strip(c.items);
  if (c.type === 'video') strip(c.questions);
  if (c.type === 'gapfill' || c.type === 'typed') strip(c.items);
  if (c.type === 'form') c.steps.forEach((s: any) => s.field && delete s.field.answer);
  if (c.type === 'spell_cards' && c.hostTask) delete c.hostTask.answer;
  return c;
}

/** Regra de conclusão: actividades pontuadas concluem-se ao submeter (com qualquer nota); as restantes ao terminar o fluxo. */
export const PASS_MARK = 0.6;
