// Verifica a integridade do conteúdo da Unidade 1: todas as referências a media existem, as marcas de áudio
// referidas existem, as respostas pertencem às opções e as actividades seguem a ordem pedagógica.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lesson01 } from '../../content/unit1/lesson01';
import { lesson02 } from '../../content/unit1/lesson02';
import { socialClub01 } from '../../content/unit1/socialclub01';

const manifest = JSON.parse(readFileSync('storage/media/unit1/manifest.json', 'utf8'));
const cues = JSON.parse(readFileSync('scripts/media/cues.json', 'utf8'));
const images = new Set(manifest.images.map((i: any) => `${i.lesson}/${i.key}`));
const videos = new Set(manifest.video.map((v: any) => v.key));
const lessons = [lesson01, lesson02, socialClub01];

function walk(o: any, f: (k: string, v: any, parent: any) => void) {
  if (Array.isArray(o)) o.forEach((x) => walk(x, f));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { f(k, v, o); walk(v, f); }
}

for (const l of lessons) {
  test(`${l.code}: referências a media existem`, () => {
    walk(l.activities, (k, v, parent) => {
      if (['image', 'flag'].includes(k) && typeof v === 'string') assert.ok(images.has(v), `imagem em falta: ${v}`);
      if (k === 'audio' && typeof v === 'string') {
        assert.ok(cues[v], `áudio em falta: ${v}`);
        if (typeof parent.cue === 'number') assert.ok(parent.cue < cues[v].cues.length, `marca ${parent.cue} inexistente em ${v}`);
        if (Array.isArray(parent.cues)) parent.cues.forEach((c: number) => assert.ok(c < cues[v].cues.length));
      }
      if (k === 'video') assert.ok(videos.has(v), `vídeo em falta: ${v}`);
    });
  });
  test(`${l.code}: respostas de escolha pertencem às opções`, () => {
    walk(l.activities, (k, v, parent) => {
      if (k === 'options' && Array.isArray(v) && parent.answer !== undefined) {
        const ans = Array.isArray(parent.answer) ? parent.answer : [parent.answer];
        for (const a of ans) assert.ok(v.includes(a) || parent.before !== undefined, `${parent.id}: «${a}» não está nas opções`);
      }
    });
  });
  test(`${l.code}: slugs únicos, extensões no fim, objectivos primeiro`, () => {
    const slugs = l.activities.map((a) => a.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    assert.equal(l.activities[0].stage, 'objectives');
    const firstExt = l.activities.findIndex((a) => a.required === false);
    if (firstExt >= 0) assert.ok(l.activities.slice(firstExt).every((a) => a.required === false), 'actividades obrigatórias depois da extensão');
  });
  test(`${l.code}: nenhuma actividade obrigatória depende de microfone, câmara, professor ou IA`, () => {
    for (const a of l.activities.filter((x) => x.required !== false)) {
      assert.ok(!['speaking_cards'].includes(a.content.type) || a.required === false, `${a.slug} obrigatório depende de speaking avaliado`);
    }
  });
}
test('SC01 extensão: três pares de cartões × oito perguntas', () => {
  const c = socialClub01.activities.find((a) => a.content.type === 'speaking_cards')!.content as any;
  assert.equal(c.cards.length, 6);
  for (const k of c.cards) { assert.equal(k.questions.length, 8); assert.equal(k.models.length, 8); }
});

test('grelhas de gramática: cada frase de exemplo tem áudio gravado', async () => {
  const { hasPhrase } = await import('../../src/lib/phrases');
  const miss: string[] = [];
  for (const L of lessons) for (const a of L.activities as any[]) {
    const t = a.content?.table; if (!t) continue;
    for (const r of t.rows) for (const x of r.slice(1)) for (const s of Array.isArray(x) ? x : [x]) if (Array.isArray(x) && !hasPhrase(s)) miss.push(`${L.code} ${a.slug}: ${s}`);
  }
  assert.deepEqual(miss, []);
});
