import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOTS, clampRating, normalizeSlot, summarizeTasks } from '../lib/slots.js';

test('14 слотов, первый 6-7, последний 23-6', () => {
  assert.equal(SLOTS.length, 14);
  assert.equal(SLOTS[0].id, '6-7');
  assert.equal(SLOTS[13].id, '23-6');
  assert.equal(SLOTS[13].end, '06:00');
});

test('clampRating: границы и кламп', () => {
  assert.equal(clampRating(5), 5);
  assert.equal(clampRating(0), 0);
  assert.equal(clampRating(10), 10);
  assert.equal(clampRating(11), 10);
  assert.equal(clampRating(-1), 0);
  assert.equal(clampRating(3.7), 4);
  assert.equal(clampRating(null), null);
  assert.equal(clampRating(undefined), null);
});

test('normalizeSlot: старая форма -> список из одного дела', () => {
  const s = normalizeSlot({ slotId: '9-11', activity: 'Уроки', pleasure: 2, importance: 9 });
  assert.equal(s.slotId, '9-11');
  assert.equal(s.tasks.length, 1);
  assert.deepEqual(s.tasks[0], { activity: 'Уроки', pleasure: 2, importance: 9 });
});

test('normalizeSlot: новая форма проходит и клампится', () => {
  const s = normalizeSlot({ slotId: '9-11', tasks: [
    { activity: 'Уроки', pleasure: 12, importance: -1 },
    { activity: 'Прогулка', pleasure: 8, importance: 3 },
  ]});
  assert.equal(s.tasks.length, 2);
  assert.equal(s.tasks[0].pleasure, 10);
  assert.equal(s.tasks[0].importance, 0);
});

test('normalizeSlot: пустые дела отбрасываются', () => {
  const s = normalizeSlot({ slotId: '9-11', tasks: [
    { activity: '   ', pleasure: 5, importance: 5 },
    { activity: '', pleasure: null, importance: null },
    { activity: 'Сон', pleasure: 7, importance: 4 },
  ]});
  assert.equal(s.tasks.length, 1);
  assert.equal(s.tasks[0].activity, 'Сон');
});

test('normalizeSlot: null -> пустой список', () => {
  assert.deepEqual(normalizeSlot(null), { slotId: null, tasks: [] });
});

test('summarizeTasks: пусто -> всё null', () => {
  assert.deepEqual(summarizeTasks([]), { activity: null, pleasure: null, importance: null });
});

test('summarizeTasks: одно дело -> текст и оценки без усреднения', () => {
  assert.deepEqual(summarizeTasks([{ activity: 'Сон', pleasure: 7, importance: 4 }]),
    { activity: 'Сон', pleasure: 7, importance: 4 });
});

test('summarizeTasks: несколько дел -> первое +N ещё и средние', () => {
  const s = summarizeTasks([
    { activity: 'Уроки', pleasure: 2, importance: 9 },
    { activity: 'Прогулка', pleasure: 8, importance: 3 },
    { activity: 'Обед', pleasure: 7, importance: 5 },
  ]);
  assert.equal(s.activity, 'Уроки +2 ещё');
  assert.equal(s.pleasure, 6);   // (2+8+7)/3 = 5.67 -> 6
  assert.equal(s.importance, 6); // (9+3+5)/3 = 5.67 -> 6
});

test('summarizeTasks: среднее игнорирует неоценённые дела', () => {
  const s = summarizeTasks([
    { activity: 'Уроки', pleasure: 8, importance: null },
    { activity: 'Сон', pleasure: null, importance: null },
  ]);
  assert.equal(s.activity, 'Уроки +1 ещё');
  assert.equal(s.pleasure, 8);
  assert.equal(s.importance, null);
});
