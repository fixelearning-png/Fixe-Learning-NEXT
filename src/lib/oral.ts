// Correcção generosa da fala de um aluno beginner (reconhecimento de voz do navegador).
// O reconhecimento erra com sotaques: conta-se se as palavras importantes estão lá, não a pronúncia perfeita.
// «I’m» = «I am», «2» = «two», pontuação e maiúsculas não contam.

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const EXPAND: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'], [/\bim\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'],
  [/\b(he|she|it|that|what|name|where|who|there)'s\b/g, '$1 is'],
  [/\baren't\b/g, 'are not'], [/\bisn't\b/g, 'is not'], [/\bdon't\b/g, 'do not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'],
];

/** Palavras normalizadas (contracções expandidas, números por extenso). */
export function oralWords(t: string): string[] {
  let s = ` ${String(t ?? '').replace(/[’‘´`]/g, "'").toLowerCase()} `;
  s = s.replace(/[–—-]/g, ' ').replace(/[^a-z0-9à-ÿ' ]/g, ' ');
  for (const [re, to] of EXPAND) s = s.replace(re, to);
  s = s.replace(/\b(10|[0-9])\b/g, (d) => NUM[Number(d)]);
  return s.replace(/'/g, '').split(/\s+/).filter(Boolean);
}

export type OralMark = { w: string; ok: boolean };
export type OralResult = { ok: boolean; marks: OralMark[]; score: number };

/** Palavras do modelo como se mostram ao aluno (sem expandir), para pintar a verde/vermelho. */
const shown = (t: string) => t.replace(/[“”"]/g, '').split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));

/**
 * Compara o que o navegador ouviu (várias alternativas) com o modelo.
 * - keys: palavras obrigatórias (ex.: «not», o nome, o número da turma);
 * - pattern: modelo com espaço livre «I’m ___.» (respostas pessoais: qualquer nome serve);
 * - certo quando ≥ 60% das palavras do modelo foram ouvidas e as palavras obrigatórias estão todas.
 */
export function oralCheck(alts: string[], model: string, opts: { keys?: string[]; pattern?: string } = {}): OralResult {
  const heardSets = alts.map((a) => new Set(oralWords(a)));
  if (opts.pattern) {
    // Espaço livre: só contam as palavras fixas do modelo; o resto (nome, país) é do aluno.
    const fixed = oralWords(opts.pattern.replace(/_+/g, ' '));
    let best: OralResult = { ok: false, marks: [], score: 0 };
    for (const h of heardSets) {
      const hits = fixed.filter((w) => h.has(w)).length;
      const free = h.size > fixed.filter((w) => h.has(w)).length; // disse alguma coisa para além das palavras fixas
      const score = fixed.length ? hits / fixed.length : 1;
      const r = { ok: score >= 0.6 && free, marks: [], score };
      if (r.score > best.score || (r.ok && !best.ok)) best = r;
    }
    return best;
  }
  const target = oralWords(model);
  const keys = (opts.keys ?? []).flatMap(oralWords);
  let best: OralResult = { ok: false, marks: shown(model).map((w) => ({ w, ok: false })), score: 0 };
  for (const h of heardSets) {
    const hits = target.filter((w) => h.has(w)).length;
    const score = target.length ? hits / target.length : 0;
    const ok = score >= 0.6 && keys.every((k) => h.has(k));
    if (score > best.score || (ok && !best.ok)) {
      best = { ok, score, marks: shown(model).map((w) => { const ws = oralWords(w); return { w, ok: ws.length > 0 && ws.every((x) => h.has(x)) }; }) };
    }
  }
  return best;
}
