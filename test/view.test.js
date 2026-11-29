import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDayViewModel } from '../lib/view.js';

test('buildDayViewModel: старая форма слота -> одно дело и сводка', () => {
  const vm = buildDayViewModel({ date: '2026-11-21', mood: null, slots: [
    { slotId: '9-11', activity: 'Уроки', pleasure: 2, importance: 9 },
  ]});
  const row = vm.find(r => r.slotId === '9-11');
  assert.equal(row.tasks.length, 1);
  assert.deepEqual(row.tasks[0], { activity: 'Уроки', pleasure: 2, importance: 9 });
  assert.equal(row.activity, 'Уроки');
  assert.equal(row.pleasure, 2);
  assert.equal(row.importance, 9);
});

test('buildDayViewModel: новая форма -> список задач и компактная сводка', () => {
  const vm = buildDayViewModel({ date: '2026-11-21', mood: null, slots: [
    { slotId: '9-11', tasks: [
      { activity: 'Уроки', pleasure: 2, importance: 9 },
      { activity: 'Прогулка', pleasure: 8, importance: 3 },
      { activity: 'Обед', pleasure: 7, importance: 5 },
    ]},
  ]});
  const row = vm.find(r => r.slotId === '9-11');
  assert.equal(row.tasks.length, 3);
  assert.equal(row.activity, 'Уроки +2 ещё');
  assert.equal(row.pleasure, 6);
  assert.equal(row.importance, 6);
});

test('buildDayViewModel: пустой день -> пустая сводка по всем слотам', () => {
  const vm = buildDayViewModel(null);
  const row = vm.find(r => r.slotId === '9-11');
  assert.deepEqual(row.tasks, []);
  assert.equal(row.activity, null);
  assert.equal(row.pleasure, null);
  assert.equal(row.importance, null);
});
