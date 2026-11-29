import test from 'node:test';
import assert from 'node:assert/strict';
import { weekDocumentXml, serializeWeekDocx } from '../lib/export.js';

test('weekDocumentXml: дела и оценки в ячейке через перенос строки', () => {
  const xml = weekDocumentXml([{ date: '2026-11-21', mood: 5, slots: [
    { slotId: '9-11', tasks: [
      { activity: 'Уроки', pleasure: 2, importance: 9 },
      { activity: 'Прогулка', pleasure: 8, importance: 3 },
    ]},
  ]}]);
  assert.ok(xml.includes('Уроки</w:t><w:br/><w:t xml:space="preserve">Прогулка'));
  assert.ok(xml.includes('2</w:t><w:br/><w:t xml:space="preserve">8'));
  assert.ok(xml.includes('9</w:t><w:br/><w:t xml:space="preserve">3'));
});

test('serializeWeekDocx возвращает Uint8Array', () => {
  const bytes = serializeWeekDocx([]);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 0);
});
