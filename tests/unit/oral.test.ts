import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oralCheck, oralWords } from '../../src/lib/oral';
import { buildCards, checkCard, publicCard } from '../../src/lib/cards';
import { lesson01 } from '../../content/unit1/lesson01';
import { lesson02 } from '../../content/unit1/lesson02';
import { grade } from '../../src/lib/grading';

test('palavras: contracções e números', () => {
  assert.deepEqual(oralWords('I’m in Class 2.'), ['i', 'am', 'in', 'class', 'two']);
  assert.deepEqual(oralWords("My name's Nia"), ['my', 'name', 'is', 'nia']);
});
test('correcção generosa: palavras-chave, não pronúncia perfeita', () => {
  assert.equal(oralCheck(['my name is Nia I am in class 2'], 'My name’s Nia. I’m in Class Two.', { keys: ['Nia', 'two'] }).ok, true);
  assert.equal(oralCheck(['my name is Nia class two'], 'My name’s Nia. I’m in Class Two.', { keys: ['Nia', 'two'] }).ok, true); // 6/9 palavras
  assert.equal(oralCheck(['my name is Nia I am in class one'], 'My name’s Nia. I’m in Class Two.', { keys: ['Nia', 'two'] }).ok, false); // turma errada
  assert.equal(oralCheck(['yes I am'], 'No, I’m not. I’m Mateus.', { keys: ['no', 'not'] }).ok, false);
  assert.equal(oralCheck(['hello', 'no I am not I am Mateus'], 'No, I’m not. I’m Mateus.', { keys: ['no', 'not'] }).ok, true); // vale a melhor alternativa
});
test('resposta pessoal: qualquer nome serve, mas tem de usar o modelo', () => {
  assert.equal(oralCheck(['hi I am Carlos'], '', { pattern: 'Hi! I’m ___.' }).ok, true);
  assert.equal(oralCheck(['Carlos'], '', { pattern: 'Hi! I’m ___.' }).ok, false);
  assert.equal(oralCheck(['hi I am'], '', { pattern: 'Hi! I’m ___.' }).ok, false); // falta o nome
});
test('L01: escada da fala e frase escondida nos degraus de produção', () => {
  const a = lesson01.activities.find((x) => x.slug === 'cracha-trocar')!;
  const cards = buildCards({ slug: a.slug, content: a.content as any }, {});
  assert.equal(cards[0].kind, 'speak');
  assert.equal(publicCard(cards[0]).say, undefined); // não mostra a resposta antes
  assert.equal(publicCard(cards[0]).keys, undefined);
  const r = checkCard(cards[0], { alts: ['my name is Nia I am in class two'] });
  assert.equal(r.oral, true); assert.equal(r.say, 'My name’s Nia. I’m in Class Two.');
  assert.equal(checkCard(cards[0], 'skip').oral, 'skip');
  assert.equal(checkCard(cards[0], 'norec').oral, 'rec');
  const me = lesson01.activities.find((x) => x.slug === 'falar-de-mim')!;
  const mc = buildCards({ slug: me.slug, content: me.content as any }, {});
  assert.equal(checkCard(mc[2], { alts: ['no I am not'] }).correct, true); // sim ou não, as duas servem
  const d = lesson01.activities.find((x) => x.slug === 'rececao')!;
  const dc = buildCards({ slug: d.slug, content: d.content as any }, { 'audio:L01_Dialogue_E': { cues: [
    { start: 0, end: 1, text: 'Nia: Good morning! What’s your name?' }, { start: 1, end: 2, text: 'Alex: I’m Alex.' },
    { start: 2, end: 3, text: 'Nia: Are you in Class Two?' }, { start: 3, end: 4, text: 'Alex: Yes, I am.' }] } });
  assert.deepEqual(dc.filter((c) => c.kind === 'speak').map((c) => c.say), ['I’m Alex.', 'Yes, I am.']);
  assert.equal(dc.filter((c) => c.kind === 'speak')[0].voice, 'M');
});

test('sílaba forte: só a opção exacta é certa (antes as maiúsculas não contavam e qualquer opção dava certo)', () => {
  const a = lesson02.activities.find((x) => x.slug === 'silaba-tonica')!;
  const cards = buildCards({ slug: a.slug, content: a.content as any }, {});
  const br = cards.find((c) => c.prompt === 'Brazil')!;
  assert.equal(checkCard(br, 'BRA·zil').correct, false);
  assert.equal(checkCard(br, 'Bra·ZIL').correct, true);
  const an = cards.find((c) => c.prompt === 'Angola')!;
  assert.equal(checkCard(an, 'AN·go·la').correct, false);
  assert.equal(checkCard(an, 'An·go·LA').correct, false);
  assert.equal(checkCard(an, 'An·GO·la').correct, true);
  assert.equal(grade(a.content as any, { brazil: 'BRA·zil', angola: 'An·GO·la', portuguese: 'Por·tu·GUESE' })!.score, 2);
});
