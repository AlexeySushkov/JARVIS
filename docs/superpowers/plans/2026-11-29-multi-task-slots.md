# Несколько дел на слот — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Дать возможность заводить в одном временном слоте несколько дел, каждое со своими оценками «Удовольствие»/«Важность», и выгружать в DOCX просматриваемую неделю.

**Architecture:** Хранилище остаётся прежним (IndexedDB, ключ `date`, объект `day` с `mood` и `slots`), но слот меняет форму с `{slotId, activity, pleasure, importance}` на `{slotId, tasks:[{activity, pleasure, importance}]}`. Совместимость — на чтении: чистая функция `normalizeSlot` приводит обе формы к списку задач. Вся рискованная логика вынесена в `lib/*` и покрыта тестами; фронтенд (`app.js`) остаётся тонкой DOM-обвязкой.

**Tech Stack:** Vanilla JS (ES modules), без фреймворков/сборки. Тесты — `node --test` (Node 18+). DOCX — собственный генератор (`lib/docx.js`, ZIP store + wordprocessingml).

**Spec:** `docs/superpowers/specs/2026-11-29-multi-task-slots-design.md`

## Global Constraints

- Без фреймворков и сборки: правятся только `index.html`, `styles.css`, `app.js`, `lib/*`, `test/*`. Тест-команда — `node --test`.
- Оценки всегда целые 0–10, кламп через `clampRating` из `lib/slots.js`.
- Среднее для компактного вида — `Math.round` от среднего по **оценённым** (не-null) делам; если оценённых нет — `null`.
- Компактный текст при >1 деле: `` `${firstActivity} +${tasks.length - 1} ещё` `` (например «Уроки +2 ещё»).
- DOCX: слот остаётся **одной строкой**; ячейка «Дело» — дела через `\n`, ячейки «Уд»/«Важ» — оценки через `\n` (генератор уже превращает `\n` в `<w:br/>`).
- DOCX выгружает неделю по `state.date` (открытый день), имя файла `Дневник_JARVIS_<пн>_<вс>.docx`.
- Редактор открывается с одним пустым делом; кнопка удаления скрыта, когда дело одно; дела с пустым/пробельным текстом отбрасываются при сохранении.
- Чипсы подставляют текст в **первое** дело.
- В `init()` вызывается `navigator.storage.persist()` в try/catch с проверкой наличия API; результат не блокирует работу.
- README обновляется вместе с кодом (см. Task 5).

## Review Focus

Входы/сбои, которые спецификация подразумевает, но ни один шаг не покрывает сам по себе — самый вероятный источник боли:

1. **Дело с оценкой, но пустым текстом** — должно быть отброшено, иначе в DOCX столбцы «Дело» и «Уд/Важ» разъедутся по строкам. → Task 1 `normalizeSlot: пустые дела отбрасываются` + Task 4 alignment.
2. **Смесь оценённых и неоценённых дел** — среднее игнорирует неоценённые; если не оценено ни одно, выводится `null` (никаких `NaN`). → Task 1 `summarizeTasks: среднее игнорирует неоценённые дела`.
3. **Старый слот с `activity: null`** (пользователь очистил слот в старой версии) — рендерится как пустой, а не как дело с пустым текстом. → Task 1 `normalizeSlot: null -> пустой список` / Task 3 `buildDayViewModel: пустой слот`.
4. **Неделя через границу года** (конец декабря) — `weekKeys`/`mondayOf` не портят ключи. → Task 2 `weekKeys: неделя через границу года`.
5. **Несколько дел в DOCX** — каждое дело на своей строке ячейки, а не слипшиеся в одну строку. → Task 4 `weekDocumentXml: дела в ячейке через перенос строки`.

---

### Task 1: Нормализация и сводка задач (`lib/slots.js`)

**Files:**
- Modify: `lib/slots.js` (добавить `normalizeSlot`, `summarizeTasks`; `SLOTS`, `clampRating` не трогать)
- Test: `test/slots.test.js` (дописать)

**Interfaces:**
- Produces:
  - `normalizeSlot(slot) -> { slotId, tasks: [{ activity: string, pleasure: number|null, importance: number|null }] }` — приводит старую форму `{slotId, activity, pleasure, importance}` и новую `{slotId, tasks}` к списку задач; отбрасывает задачи, где `String(activity).trim() === ''`; `activity` приводится к строке (`null`/`undefined` → `''`); оценки через `clampRating`. Для `slot == null` возвращает `{ slotId: null, tasks: [] }`.
  - `summarizeTasks(tasks) -> { activity, pleasure, importance }` — `tasks.length === 0` → все `null`; `=== 1` → текст и оценки единственного дела как есть; `> 1` → `activity` = `первое + ${n-1} ещё`, `pleasure`/`importance` = среднее по оценённым, `Math.round`, `null` если оценённых нет.

- [ ] **Step 1: Написать падающие тесты** в `test/slots.test.js` (дописать импорт `normalizeSlot, summarizeTasks`)

```js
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
```

- [ ] **Step 2: Прогнать тесты — убедиться, что падают**

Run: `node --test test/slots.test.js`
Expected: FAIL — `normalizeSlot`/`summarizeTasks` не определены.

- [ ] **Step 3: Реализовать `normalizeSlot(slot)` и `summarizeTasks(tasks)` в `lib/slots.js`**

Сигнатуры и семантика — из Interfaces. Для среднего используй `Math.round(sum / rated.length)` по значениям `!== null && !== undefined && !Number.isNaN(v)`.

- [ ] **Step 4: Прогнать тесты — убедиться, что проходят**

Run: `node --test test/slots.test.js`
Expected: PASS (включая прежние тесты `SLOTS`/`clampRating`).

- [ ] **Step 5: Commit**

```bash
git add lib/slots.js test/slots.test.js
git commit -m "feat: slot task normalization and summary" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 2: Хелперы недели (`lib/dates.js`)

**Files:**
- Modify: `lib/dates.js` (добавить `mondayOf`, `weekKeys`)
- Test: `test/dates.test.js` (дописать)

**Interfaces:**
- Produces:
  - `mondayOf(key) -> key` — ключ понедельника недели, содержащей `key` (переместить логику из `app.js`).
  - `weekKeys(key) -> string[7]` — 7 ключей пн–вс недели, содержащей `key`.

- [ ] **Step 1: Написать падающие тесты** в `test/dates.test.js` (дописать импорт `mondayOf, weekKeys`)

```js
test('mondayOf: понедельник недели', () => {
  assert.equal(mondayOf('2026-11-21'), '2026-11-17'); // пятница
  assert.equal(mondayOf('2026-11-17'), '2026-11-17'); // уже понедельник
  assert.equal(mondayOf('2026-11-23'), '2026-11-17'); // воскресенье
});

test('weekKeys: 7 дней с понедельника', () => {
  assert.deepEqual(weekKeys('2026-11-21'),
    ['2026-11-17','2026-11-18','2026-11-19','2026-11-20','2026-11-21','2026-11-22','2026-11-23']);
});

test('weekKeys: неделя через границу года', () => {
  assert.deepEqual(weekKeys('2027-01-01'),
    ['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04']);
});
```

- [ ] **Step 2: Прогнать — убедиться, что падают**

Run: `node --test test/dates.test.js`
Expected: FAIL — `mondayOf`/`weekKeys` не определены.

- [ ] **Step 3: Реализовать `mondayOf(key)` и `weekKeys(key)` в `lib/dates.js`**

`mondayOf` использует `keyToDate` и сдвиг `((d.getDay() + 6) % 7)`. `weekKeys` = `Array.from({length:7}, (_, i) => addDays(monday, i))`.

- [ ] **Step 4: Прогнать — убедиться, что проходят**

Run: `node --test test/dates.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/dates.js test/dates.test.js
git commit -m "feat: week helpers (mondayOf, weekKeys)" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 3: Модель представления дня с задачами и сводкой (`lib/view.js`)

**Files:**
- Modify: `lib/view.js`
- Test: `test/view.test.js` (новый)

**Interfaces:**
- Consumes: `normalizeSlot`, `summarizeTasks` (Task 1), `SLOTS` (существующий).
- Produces: `buildDayViewModel(day) -> row[]`, где `row = { slotId, start, end, tasks, activity, pleasure, importance }`. `tasks` — нормализованный список (для редактора), `activity`/`pleasure`/`importance` — компактная сводка (для таблицы). Порядок — по `SLOTS`.

- [ ] **Step 1: Написать падающие тесты** в `test/view.test.js`

```js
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
```

- [ ] **Step 2: Прогнать — убедиться, что падают**

Run: `node --test test/view.test.js`
Expected: FAIL — старый `buildDayViewModel` не отдаёт `tasks`/сводку.

- [ ] **Step 3: Реализовать `buildDayViewModel(day)` в `lib/view.js`**

Для каждого `SLOTS`-слота: найти сырой слот, `const { tasks } = normalizeSlot(raw)`, `const summary = summarizeTasks(tasks)`, вернуть `{ slotId, start, end, tasks, activity: summary.activity, pleasure: summary.pleasure, importance: summary.importance }`.

- [ ] **Step 4: Прогнать — убедиться, что проходят**

Run: `node --test test/view.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/view.js test/view.test.js
git commit -m "feat: view model exposes tasks and compact summary" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 4: DOCX — дела списком в одной строке (`lib/export.js`)

**Files:**
- Modify: `lib/export.js`
- Test: `test/export.test.js` (новый)

**Interfaces:**
- Consumes: `normalizeSlot` (Task 1), `buildDocx` (существующий).
- Produces:
  - `weekDocumentXml(days) -> string` — XML-строка `word/document.xml` (вынести текущее тело `serializeWeekDocx` до вызова `buildDocx`).
  - `serializeWeekDocx(days) -> Uint8Array` — `buildDocx(weekDocumentXml(days))`.

- [ ] **Step 1: Написать падающие тесты** в `test/export.test.js`

```js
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
```

- [ ] **Step 2: Прогнать — убедиться, что падают**

Run: `node --test test/export.test.js`
Expected: FAIL — `weekDocumentXml` не существует.

- [ ] **Step 3: Реализовать в `lib/export.js`**

Вынести тело `serializeWeekDocx` в `weekDocumentXml(days)`. В `dayRows`: для каждого `SLOTS`-слота взять `const { tasks } = normalizeSlot(raw)`, собрать ячейки как `tasks.map(t => t.activity ?? '').join('\n')`, `tasks.map(t => t.pleasure ?? '').join('\n')`, `tasks.map(t => t.importance ?? '').join('\n')`. `serializeWeekDocx = buildDocx(weekDocumentXml(days))`.

- [ ] **Step 4: Прогнать — убедиться, что проходят**

Run: `node --test test/export.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/export.js test/export.test.js
git commit -m "feat: DOCX lists multiple tasks per slot on separate lines" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 5: Фронтенд — редактор нескольких дел, выгрузка просматриваемой недели, persist() (+ README)

**Files:**
- Modify: `index.html` (модалка редактора)
- Modify: `styles.css` (карточки дел)
- Modify: `app.js` (state, редактор, `saveSlot`, выгрузка недели, `persist()`)
- Modify: `README.md`

**Interfaces:**
- Consumes: `buildDayViewModel` (Task 3), `weekKeys`, `mondayOf` (Task 2), `normalizeSlot` не нужен напрямую, `clampRating` (существующий), `serializeWeekDocx` (Task 4).
- Produces: работающее приложение; `saveSlot(dateKey, slotId, tasks)` (внутренняя, новая сигнатура).

Нет DOM-тест-харнесса — задача проверяется прогоном `node --test` (регрессия чистой логики) и ручной проверкой в браузере.

- [ ] **Step 1: Изменить `index.html` — модалку редактора**

Внутри `#modal .dialog` заменить блок `<textarea id="dlg-text">…`, `#dlg-pleasure`, `#dlg-importance` на контейнер `<div id="dlg-tasks"></div>` и кнопку `<button id="dlg-add" class="ghost" type="button">+ Добавить дело</button>`. Сохранить `#dlg-title`, `#dlg-chips`, `#dlg-cancel`, `#dlg-save`.

- [ ] **Step 2: Добавить стили в `styles.css`**

`.task` (карточка: рамка, отступ, фон как у панели), `.task-head` (заголовок «Дело N» + кнопка удаления справа), `.task-del` (крестик), `.task .text` (textarea внутри карточки), `.task .rating-label`/`.task .rating-block` (шкалы внутри карточки), `#dlg-add` (пунктирная кнопка во всю ширину). Переиспользовать существующие `.rating`, `.rating button`, `.text`, `.rating-label`.

- [ ] **Step 3: Переписать состояние и редактор в `app.js`**

- `state` → `{ date, slot, tasks: [{activity, pleasure, importance}], chip }` (убрать `pleasure`/`importance`).
- Убрать локальную `mondayOf`, импортировать `mondayOf` и `weekKeys` из `./lib/dates.js`; убрать неиспользуемый `parseAnswer`.
- `renderTasks()` — строит карточки в `#dlg-tasks` из `state.tasks`: заголовок «Дело N», `<textarea class="text">` со значением, две шкалы через `ratingButtons` (клик обновляет `state.tasks[i].pleasure`/`importance` и зовёт `renderTasks()`), кнопка удаления (скрыта, когда `tasks.length === 1`; удаляет `splice(i,1)` и зовёт `renderTasks()`). `input` на textarea обновляет `state.tasks[i].activity` без перерисовки и сбрасывает `state.chip`.
- `openSlot(row)` — `state.tasks = row.tasks.map(t => ({...t}))`; если пусто — `[{ activity:'', pleasure:null, importance:null }]`; сброс `state.chip`; `buildChips(); renderTasks()`.
- `buildChips()` — клик чипа пишет текст в `state.tasks[0].activity`, `state.chip = c`, `renderTasks()`.
- `saveDlg()` — собрать `state.tasks`, привести (`activity: String(t.activity ?? '').trim()`, оценки через `clampRating`), отбросить с пустым текстом, вызвать `saveSlot(state.date, state.slot.slotId, tasks)`.
- `saveSlot(dateKey, slotId, tasks)` — прочитать день, `day.slots = day.slots.filter(s => s.slotId !== slotId)`; если `tasks.length > 0`, `day.slots.push({ slotId, tasks })`; `putDay(day)`.

- [ ] **Step 4: Выгрузка просматриваемой недели и persist() в `app.js`**

- Убрать `currentWeekDays`. В `exportWeekDocx()`: `const keys = weekKeys(state.date)`, собрать `days` по `getDay(key) || { date:key, mood:null, slots:[] }`, имя файла `Дневник_JARVIS_${keys[0]}_${keys[6]}.docx`.
- В `init()` после `await render()` (или до `registerPush()`) вызвать persist: `if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }`.

- [ ] **Step 5: Прогнать все тесты**

Run: `node --test`
Expected: PASS (все существующие и новые тесты).

- [ ] **Step 6: Ручная проверка в браузере**

Run: `npx serve .` → открыть `http://localhost:3000`.
Проверить: тап по слоту открывает форму с одним пустым делом; «+ Добавить дело» добавляет карточку; оценки проставляются на каждой карточке; крестик удаляет (не виден при одном деле); сохранение пишет несколько дел; таблица показывает «первое +N ещё» и средние; «DOCX» выгружает неделю, которая сейчас открыта (пролистать на прошлую неделю и проверить имя файла/содержимое); файл открывается и показывает дела списком, оценки столбиком.

- [ ] **Step 7: Обновить `README.md`**

В «Что умеет» и «Данные и выгрузка» описать: несколько дел на слот (у каждого свои «Удовольствие»/«Важность»), компактный вид «первое дело +N ещё» и средние оценки, DOCX — дела списком в одной строке слота, выгрузка просматриваемой недели, `navigator.storage.persist()`.

- [ ] **Step 8: Commit**

```bash
git add index.html styles.css app.js README.md
git commit -m "feat: multi-task editor, viewed-week DOCX export, persist storage" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

## Self-Review

- **Spec coverage:** каждый пункт дизайна закрыт: список `tasks` (Task 1,3), форма с одним пустым делом и «+ Добавить» (Task 5), компактная таблица со средними (Task 1,3,5), DOCX одной строкой со списком и оценками столбиком (Task 4), выгрузка просматриваемой недели (Task 2,5), `persist()` (Task 5), сохранность старых данных (Task 1,3,4 — нормализация на чтении).
- **Step scan:** каждый шаг однозначен: тестовые шаги — имя и assert-ы; кодовые — точная сигнатура и файл; проверочные — команда и ожидаемый вывод.
- **Type consistency:** `normalizeSlot`/`summarizeTasks` одинаково названы в Task 1, 3, 4; `buildDayViewModel` отдаёт `tasks`/`activity`/`pleasure`/`importance` — Task 5 читает именно их; `weekKeys`/`mondayOf` единообразно в Task 2 и 5.
- **Review Focus:** все 5 пунктов имеют свой тест в Task 1/2/3/4 (указано в разделе).
- **Proportion:** план короче кода, который описывает (чистая логика — тестами и сигнатурами; DOM — перечнем точных изменений).
