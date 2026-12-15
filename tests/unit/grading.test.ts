import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, norm, normSpelling, stripAnswers } from '../../src/lib/grading';

test('normalização: apóstrofos, maiúsculas e pontuação final', () => {
  assert.equal(norm('  Yes, I’m  '), "yes, i'm");
  assert.equal(norm('Angola.'), 'angola');
  assert.equal(normSpelling('L – I – M – A'), 'lima');
});
test('escolha múltipla com várias respostas', () => {
  const r = grade({ type: 'choice', items: [{ id: 'c', prompt: '', options: ['A', 'B', 'C'], answer: ['A', 'C'], multi: true }] }, { c: ['C', 'A'] })!;
  assert.equal(r.score, 1);
});
test('lacunas aceitam variantes e apóstrofo recto', () => {
  const r = grade({ type: 'gapfill', items: [{ id: '1', before: 'You', after: '', answer: ['’re', 're'] }, { id: '2', before: '', after: '', answer: ['aren’t'] }] }, { '1': "'re", '2': "aren't" })!;
  assert.deepEqual([r.score, r.max], [2, 2]);
});
test('ficha: soletração conta, campo livre não', () => {
  const r = grade({ type: 'form', title: '', host: '', guest: '', steps: [
    { ask: { s: 'Mia', t: '' }, reply: { s: 'Alex', t: '' }, field: { key: 'surname', label: '', answer: ['Lima'], kind: 'spelling' } },
    { ask: { s: 'Mia', t: '' }, reply: { s: 'Alex', t: '' }, field: { key: 'x', label: '', answer: [], kind: 'free' } },
  ] }, { surname: 'L-I-M-A' })!;
  assert.deepEqual([r.score, r.max], [1, 1]);
});
test('respostas erradas e vazias', () => {
  const r = grade({ type: 'typed', items: [{ id: 'a', prompt: '', answer: ['3', 'three'], kind: 'number' }] }, { a: '8' })!;
  assert.equal(r.score, 0);
  assert.equal(grade({ type: 'typed', items: [{ id: 'a', prompt: '', answer: ['3'] }] }, {})!.score, 0);
});
test('actividades de conclusão não têm nota', () => {
  assert.equal(grade({ type: 'checklist', items: ['I can say hello.'] }, {}), null);
  assert.equal(grade({ type: 'speaking_cards', cards: [] }, {}), null);
});
test('stripAnswers remove respostas mas mantém opções', () => {
  const c = stripAnswers({ type: 'choice', items: [{ id: 'x', prompt: 'p', options: ['a', 'b'], answer: 'a', explain: 'e' }] }) as any;
  assert.equal(c.items[0].answer, undefined);
  assert.deepEqual(c.items[0].options, ['a', 'b']);
});
