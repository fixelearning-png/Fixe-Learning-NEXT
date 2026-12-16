import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCards, checkCard, publicCard } from '../../src/lib/cards';
import { lesson01 } from '../../content/unit1/lesson01';
import { lesson02 } from '../../content/unit1/lesson02';
import { socialClub01 } from '../../content/unit1/socialclub01';

const all = [lesson01, lesson02, socialClub01].flatMap((l) => l.activities.map((a) => ({ l: l.code, a })));

test('cada actividade gera pelo menos um cartão, com ids únicos', () => {
  for (const { l, a } of all) {
    const cards = buildCards(a as any, {});
    assert.ok(cards.length > 0, `${l} ${a.slug}`);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, `${l} ${a.slug}`);
  }
});

test('cartões de escolha incluem a resposta certa entre as opções', () => {
  for (const { a } of all) for (const c of buildCards(a as any, {})) {
    if (c.kind !== 'choice' || c.multi) continue;
    assert.ok(c.options!.some((o) => checkCard(c, o.label).correct), `${a.slug} ${c.id}`);
  }
});

test('as respostas não saem do servidor', () => {
  for (const { a } of all) for (const c of buildCards(a as any, {}).map(publicCard)) {
    assert.equal(c.answer, undefined); assert.equal(c.accept, undefined); assert.equal(c.pattern, undefined);
  }
});

test('correcção automática da frase do aluno', () => {
  const card = buildCards(lesson02.activities.find((x) => x.slug === 'hello-again') as any, {})[0];
  assert.equal(checkCard(card, 'Hi, I am Carlos').correct, true);
  assert.equal(checkCard(card, 'I’m Carlos.').correct, true);
  const r = checkCard(card, 'carlos');
  assert.equal(r.correct, false);
  assert.equal(r.fixed, 'I’m Carlos.');
});

test('as chaves das actividades pontuadas coincidem com a correcção final', () => {
  const v = buildCards(lesson01.activities.find((x) => x.slug === 'video-lugares') as any, {});
  assert.deepEqual(v.filter((c) => c.key).map((c) => c.key), ['reception', 'corridor', 'door']);
});
