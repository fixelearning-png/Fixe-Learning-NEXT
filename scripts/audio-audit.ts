// Auditoria do percurso sonoro: para cada cartão, o que se ouve ao entrar e o que se ouve depois de responder.
import { lesson01 } from '../content/unit1/lesson01';
import { lesson02 } from '../content/unit1/lesson02';
import { socialClub01 } from '../content/unit1/socialclub01';
import { buildCards, checkCard } from '../src/lib/cards';
import { hasPhrase } from '../src/lib/phrases';
const noEntry: string[] = []; const noAnswer: string[] = []; let total = 0;
for (const L of [lesson01, lesson02, socialClub01]) for (const a of L.activities) {
  if (a.required === false) continue;
  for (const c of buildCards({ slug: a.slug, content: a.content as any, title: a.title }, {} as any)) {
    if (c.kind !== 'choice' && c.kind !== 'type') continue;
    total++;
    const entry = !!c.audio || !!c.bubbles?.some((b) => b.audio || hasPhrase(b.t)) || hasPhrase(c.big) || (!c.gap && hasPhrase(c.prompt)) || (!!c.gap && /\?$/.test(c.prompt ?? '') && hasPhrase(c.prompt));
    if (!entry) noEntry.push(`${L.code}/${a.slug} · ${c.gap ? `${c.gap.before} ___ ${c.gap.after}` : c.prompt ?? c.big ?? c.input?.label ?? c.image}`);
    if (c.kind === 'choice' && !c.multi) { const r = checkCard(c, ''); if (!c.after?.audio && !hasPhrase(r.say)) noAnswer.push(`${L.code}/${a.slug} · ${r.say}`); }
  }
}
console.log(`cartões com resposta: ${total} · sem áudio ao entrar: ${noEntry.length} · sem frase certa depois de responder: ${noAnswer.length}`);
console.log('--- sem áudio ao entrar:\n' + noEntry.join('\n'));
console.log('--- sem frase depois:\n' + noAnswer.join('\n'));
