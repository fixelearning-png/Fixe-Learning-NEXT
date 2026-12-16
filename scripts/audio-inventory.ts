// Inventário de áudios: todas as frases e palavras em inglês que o aluno pode ouvir e que ainda não têm gravação.
// Uso: npx tsx scripts/audio-inventory.ts → content/audio/inventory.json (texto, voz sugerida, onde aparece)
import { writeFileSync } from 'node:fs';
import { lesson01 } from '../content/unit1/lesson01';
import { lesson02 } from '../content/unit1/lesson02';
import { socialClub01 } from '../content/unit1/socialclub01';
import { buildCards, checkCard } from '../src/lib/cards';
import { GLOSSARY } from '../src/lib/glossary';
import { phraseKey, voiceFor } from '../src/lib/phrases';
import manifest from '../content/audio/phrases.json';

type Item = { key: string; text: string; voice: 'F' | 'M'; where: string[] };
const out = new Map<string, Item>();
// Fora: instruções (Ask…, Tell…, «Nationality?»), etiquetas («You:») e fragmentos de gramática («’re»).
const english = (t?: string) => !!t && /[a-z]/i.test(t) && !/[·_…]|^\d+$|:$|^[’']/.test(t.trim()) && !/^(Student|Card|Form|Ask|Tell|Introduce|Now you|Check:|Nationality\?)/.test(t.trim()) && t.length < 140;
// Voz: perguntas numa voz (F) e respostas noutra (M); palavras e vocabulário sempre na mesma voz (F).
const voiceOf = (t: string): 'F' | 'M' => (/\?$/.test(t.trim()) || !/\s/.test(t.trim()) || t.split(' ').length <= 2 ? 'F' : 'M');
// Com personagem conhecida (Alex, Mia…), a frase tem de existir na voz dessa personagem (homem/mulher).
const add = (t: string | undefined, where: string, v?: 'F' | 'M'): void => {
  if (t && t.includes(' / ')) { t.split(' / ').forEach((x) => add(x, where, v)); return; }
  if (!english(t) || /^(i|you|he|she|it|yes, he|yes, she)$/i.test(t!.trim())) return;
  const text = t!.replace(/^“|”$/g, '').trim();
  const base = phraseKey(text);
  const M = manifest as Record<string, string>;
  const key = v ? `${v.toLowerCase()}|${base}` : base;
  if (!base || M[key] || (!v && M[base])) return;
  const it = out.get(key) ?? { key, text, voice: v ?? voiceOf(text), where: [] };
  if (!it.where.includes(where)) it.where.push(where);
  out.set(key, it);
};
const media: any = {}; // sem marcas de áudio: assim todas as frases entram no inventário
for (const L of [lesson01, lesson02, socialClub01]) {
  for (const a of L.activities) {
    const w = `${L.code}/${a.slug}`;
    for (const c of buildCards({ slug: a.slug, content: a.content as any, title: a.title }, media)) {
      if (c.big) add(c.big, w);
      if (c.prompt && !c.gap && c.kind !== 'speak') add(c.prompt, w); // nos cartões de fala o enunciado é uma instrução
      c.goals?.forEach((g) => add(g, w));
      c.rows?.forEach((r) => r.split(' → ').forEach((x) => add(x, w)));
      c.items?.forEach((x) => add(x, w));
      c.bubbles?.forEach((b) => { if (!b.audio) add(b.t, w, voiceFor(b.s)); });
      if (c.kind === 'speak') { if (c.say && !(c.after?.audio) && !(c.step === 'repeat' && c.audio)) add(c.say, w, c.voice); c.accept?.forEach((x) => add(x, w, c.voice)); c.hints?.forEach((h) => add(h, w)); }
      c.passage?.forEach((p) => p.lines.forEach((l) => add(l, w)));
      // opções: só se ouvem ao tocar nas actividades de várias respostas; nas outras ouve-se a frase certa (r.say)
      c.options?.forEach((o) => { if (c.multi) add(o.label, w); if (o.reply) add(o.reply, w); });
      if (c.model) add(c.model, w);
      if (c.kind === 'choice' && !c.multi && !c.after?.audio) { const r = checkCard(c, ''); add(r.say, w, c.voice); }
      if (c.kind === 'type' && !c.pattern && !c.free) { const r = checkCard(c, ''); if (!c.spelling) add(r.say, w); }
    }
  }
}
for (const [en] of GLOSSARY) add(en.replace(/ = .*/, ''), 'dictionary');
const list = [...out.values()].sort((a, b) => a.voice.localeCompare(b.voice) || a.text.localeCompare(b.text));
writeFileSync('content/audio/inventory.json', JSON.stringify(list, null, 1));
const chars = list.reduce((n, i) => n + i.text.length, 0);
console.log(`frases: ${list.length} (F ${list.filter((i) => i.voice === 'F').length} · M ${list.filter((i) => i.voice === 'M').length}) · caracteres: ${chars}`);
