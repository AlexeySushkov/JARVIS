# Agentic Readiness — JARVIS

## Вердикт

JARVIS набирает **44/105** — статус **Not ready**, уверенность **Medium**. Агент может надёжно развернуть проект и запустить быстрый набор unit-тестов с высоким покрытием, но в репозитории нет gate на сборку/поставку, нет линтера/статического анализа, нет CI, нет браузерных и integration-тестов и нет агентских guardrail, поэтому изменение UI или serverless-функции может уйти в прод непроверенным. Самый дорогой repository blocker — **F-01** (нет CI-принуждения для проходящего набора тестов).

## Прогон и область оценки

```yaml
audited_by: Claude Code
prompt_version: 4.5.1
started: 2026-12-08T20:05:00Z
completed: 2026-12-08T20:28:49Z
commit: 527d2d9d432808adaba814e20ff0a9103c0e594c
branch: main
platform: win32 (Windows 10 Enterprise 10.0.19045), Node v24.12.0, npm 11.6.2, Python 3.9.0 (как `python`)
archetype: frontend + service (PWA без сборки + serverless-функции Vercel)
scope: одно приложение — index.html/styles.css/app.js/sw.js/manifest.webmanifest/icons; lib/* (9 модулей); api/* (4 serverless-функции); test/* (10 файлов); docs/superpowers (планы+спеки); package.json/package-lock.json/vercel.json
baseline_worktree: грязный — untracked: SUPERPOWERS.md, docs/DeepSeek tokens.png, docs/article/, docs/Дневник/, два *.docx «Дневник»; изменений в tracked-файлах нет; stash пуст
final_worktree: совпадает с baseline — правка Probe отменена; git diff пуст; те же untracked-файлы
clean_state_setup: verified
normalized_score: 44
raw_total: 46
applicable_maximum: 105
status: Not ready
confidence: Medium
gates:
  setup:
    anchor: 2
    score: 10
  deliverable:
    anchor: 3
    score: 5
  verification:
    anchor: 5
    score: 10
  probe:
    result: pass
```

Компоненты и воркспейсы в рамках оценки: одно vanilla-JS progressive web app (без фреймворков, без шага сборки) с чистой логикой, вынесенной в `lib/`, четырьмя serverless-функциями Vercel в `api/`, service worker'ом и десятью co-located тест-файлами в `test/`. Монorepo нет; вложенных воркспейсов нет. Явные ограничения хоста (из agent-execution contract): **model identity** = `deepseek-v4-pro` (алиас, сообщённый хостом; провайдер не указан) — `unavailable`; **effective permission profile** — `unavailable`; **command boundary** — `unavailable` (наблюдалось: local-read и local-build выполнялись; external-write/privileged/paid не запускались); **run stop condition** — `unavailable`; **context telemetry** — `unavailable`. Каждое поле `unavailable` — это ограничение `agent-environment` для данной оценки, а не находка по репозиторию.

## Глоссарий

| Термин | Значение |
|---|---|
| Area | Одно из 14 оцениваемых измерений готовности. У каждого есть вес, показанный как `Max`. |
| Gate | Одна из 4 обязательных проверок. Результат gate'а **равен** score его anchor-area, это не отдельное число. Gates 1–3 проходятся только на полных баллах. |
| Probe | Gate 4. Намеренно внесённый и отменённый небольшой дефект, чтобы проверить, ловит ли собственная проверка репозитория реальную поломку. |
| `F-nn` | Fix Record: один стабильный ID на проблему, держащий находку и её исправление вместе. |
| Priority | P0 останавливает автономную работу и требует человека. P1 позволяет агенту действовать неверно или без проверки. P2 стоит избегаемого времени или ясности. |
| Owner | Кто чинит: `repo`, `agent-environment` (образ или тулчейн агента), `platform` (конфиг организации/инфраструктуры) или `external-service`. |
| Readiness status | По area: Verified (полные баллы), Partial (половина, с округлением вниз), Repository-blocked (0) или N/A (исключено из максимума). |
| Verification state | Как получено свидетельство: Executed, Executed (unfrozen fallback), CI-proven, Environment-blocked, Not run: unsafe или Not applicable. |
| Level | Что меняет исправление: `code`, `control`, `docs` или `instructions`. |
| Normalized score | `заработанные баллы / применимый максимум * 100`. Применимый максимум — 105 минус вес каждой N/A-area, поэтому он редко равен 100. |
| Repository blocker | Сам репозиторий что-то упускает, содержит неверное, небезопасное или противоречивое. Считается против готовности. |
| Environment blocker | Репозиторий документирует достаточно, но на машине аудита не хватало инструмента, сервиса или разрешения. Ограничивает уверенность; никогда не полный ноль. |
| Enforced control | То, что реально падает при нарушении. Правило, живущее только в прозе, — это документированное руководство, а не enforced control. |
| Negative control | Дефект безопасности, такой как обход разрешений, политика allow-all, незащищённый файл секретов или закоммиченный plaintext-пароль. Ограничивает area 13 двумя баллами. |
| Unfrozen fallback | Зафиксированная установка не удалась, поэтому использовалась non-mutating установка без заморозки. Валидное свидетельство, но ограничивает setup-area половиной. |

Gate 3 anchor: Area 5 — unit-тесты являются основной поверхностью проверки, потому что это единственная автоматическая проверка в репозитории, и они выполняют чистую бизнес-логику в lib/ плюс вспомогательные функции API.

## Карта готовности

| Area | Применимость | Status | Score | Verification | Свидетельство / Результат | Fix IDs |
| --- | --- | --- | --- | --- | --- | --- |
| Навигация и инструкции для агента | Применимо | Partial | 5/10 | Executed (инспекция) | README.md:124-131 описывает архитектуру и команды, но нет AGENTS.md/CLAUDE.md (`ls AGENTS.md CLAUDE.md` → No such file); конвенция размещения тестов не задокументирована | F-06 |
| Воспроизводимое окружение и установка зависимостей | Применимо | Verified | 10/10 | Executed | `npm ci` чисто → 20 пакетов, 0 уязвимостей, ~6с; package-lock.json закоммичен (lockfileVersion 3); требуется Node 18+ (README.md:16) | — |
| Сборка, пакетирование, рендер или проверка поставки | Применимо (без шага сборки) | Partial | 5/10 | Executed (синтаксис + отдача) | Нет шага сборки (README.md:42 «сборка не нужна»); `node --check` проходит для всех 14 модулей; статическая отдача возвращает 200; генерация DOCX покрыта unit-тестами | F-03 |
| Линт, проверка форматирования, типизация, статический анализ или валидация политик | Применимо | Repository-blocked | 0/10 | Not applicable | `ls .eslintrc* .prettierrc* eslint.config.* tsconfig.json .editorconfig` → все «No such file»; package.json:1 содержит только скрипт `test` | F-02 |
| Unit- или компонентные тесты | Применимо | Verified | 10/10 | Executed | `node --test` → 44/44 проходят за ~1.3–1.8с | — |
| Интеграционные, контрактные или функциональные тесты | Применимо | Repository-blocked | 0/5 | Not applicable | Нет тестов уровня handler; test/notify.test.js:3-4 импортирует только чистые helper'ы, никогда не вызывает handler'ы `api/*.js` | F-05 |
| Проверка рантайма, API, CLI или локального предпросмотра | Применимо | Partial | 2/5 | Executed (статический предпросмотр) | `python -m http.server` отдаёт index.html/app.js/sw.js → 200; API требует Vercel + Upstash Redis (README.md:29,48) без локальной замены | — |
| Браузерная или UI-проверка | Применимо | Repository-blocked | 0/5 | Not applicable | Нет Playwright/Puppeteer (package.json:1); app.js UI не импортируется ни одним тестом | F-03 |
| Покрытие и качество цикла обратной связи | Применимо | Partial | 2/5 | Executed (покрытие) | `node --test --experimental-test-coverage` → 90.70% строк / 95.38% веток; быстро и читаемо (spec-reporter называет файл:строку); порог покрытия не enforced | F-01 |
| CI-принуждение и паритет с локальной проверкой | Применимо | Repository-blocked | 0/10 | Not applicable | Нет каталога `.github/` (`ls .github` → No such file); README.md:84 «GitHub Actions больше не используется» | F-01 |
| Безопасность, изоляция тестов, артефакты и очистка | Применимо | Verified | 5/5 | Executed | Тесты хранилища изолированы через fake-indexeddb (test/storage.test.js:3); тесты не пишут артефакты; .gitignore покрывает node_modules/.env/.vercel/.superpowers/.worktrees | — |
| Процесс поставки от задачи до ревью или PR | Применимо | Partial | 2/5 | Executed (инспекция) | Деплой задокументирован (README.md:36-38 автодеплой push-to-main) и версия bump (README.md:115); нет процесса ревью/PR/веток, нет PR-шаблона, нет CODEOWNERS | F-07 |
| Агентские guardrail и скоупинг разрешений | Применимо | Repository-blocked | 0/10 | Not applicable | Нет `.claude/settings.json`, нет хуков, нет CI, нет pre-commit; prevention/observation/completion/enforcement отсутствуют | F-04 |
| Экономия контекста | Применимо | Verified | 5/5 | Executed (инспекция) | Самый большой исходник app.js ~440 строк (<800); один связный README; lib/ чисто разложен; нет дублирующихся/противоречивых источников инструкций | F-08 |

Разбивка возможностей Area 13 (макс. 10): Prevention 0/4 (нет deny-list/allow-list, нет защищённых путей); Observation 0/2 (нет хуков, нет audit-лога); Completion 0/2 (нет отслеживаемого сигнала run-finished); Enforcement 0/2 (нет CI, нет pre-commit, нет ограниченного рантайма).

Negative controls: none

Raw total: 46 = 5+10+5+0+10+0+2+0+2+0+5+2+0+5. Applicable maximum: 105 (вычитаний N/A нет). Normalized score: round(46/105×100) = 44.

## Обязательные ворота

| Gate | Anchor area | Score | Verification | Блокирующие Fix IDs |
| --- | --- | --- | --- | --- |
| Gate 1 — setup | Area 2 (Воспроизводимое окружение и установка зависимостей) | 10/10 (Verified) | Executed (`npm ci`) | — |
| Gate 2 — deliverable | Area 3 (Сборка, пакетирование, рендер или проверка поставки) | 5/10 (Partial) | Executed (`node --check` + статическая отдача) | F-03 |
| Gate 3 — verification | Area 5 (Unit- или компонентные тесты) | 10/10 (Verified) | Executed (`node --test`) | — |
| Gate 4 — probe | Probe | pass | Executed | — |

Gate 2 не пройден: его anchor-area (Area 3) имеет Partial, а не полные баллы. Репозиторий — это vanilla-JS PWA без сборки, поэтому шага сборки нет; поставка покрыта лишь частично — синтаксис-проверками, unit-тестами DOCX и статической отдачей. Gate 4 пройден: намеренный дефект был пойман и откачен до зелёного состояния.

## Что исправить

| ID | Priority / Owner | Проблема и блокируемая возможность | Исправление и цель | Verify |
| --- | --- | --- | --- | --- |
| F-01 | P1 / repo | Нет CI, запускающего набор тестов, поэтому сломанное изменение мержится непроверенным | Добавить `.github/workflows/ci.yml`, запускающий `npm ci` затем `node --test` на push и pull_request | Запушить ветку; workflow отрабатывает и `node --test` выходит с кодом 0 |
| F-02 | P1 / repo | Нет lint/format/typecheck, поэтому нет статического анализа JS-изменений | Добавить ESLint flat config и скрипт `lint` (`eslint lib api test app.js sw.js`) | `npm run lint` выходит с кодом 0 без ошибок |
| F-03 | P1 / repo | Нет браузерной/UI-проверки, поэтому изменения фронтенда уходят непроверенными | Добавить Playwright smoke-тест, который отдаёт сайт и проверяет, что таблица рендерится и модалка открывается | `npx playwright test` выходит с кодом 0 |
| F-04 | P1 / repo | Нет агентских guardrail и скоупинга разрешений, поэтому действия агента не ограничены | Закоммитить `.claude/settings.json` с allow-list разрешений и pre-commit-хук, запускающий `node --test` | Путь вне скоупа отклоняется; коммит с падающими тестами блокируется |
| F-05 | P2 / repo | У serverless-функций нет integration/contract-тестов, только unit-тесты чистых helper'ов | Добавить `test/api.test.js`, прогоняющий каждый handler с замоканными `@upstash/redis` и `web-push` | `node --test` выходит с кодом 0, и новые тесты покрывают happy path и 401 каждого handler'а |
| F-06 | P2 / repo | Нет файла инструкций для агента, поэтому руководство агента опирается только на пользовательский README | Добавить `AGENTS.md` с командами (`npm ci`, `node --test`), маппингом lib→test и шагом версии | Свежий агент находит тест для lib-модуля, не читая весь README |
| F-07 | P2 / repo | Нет процесса ревью/PR/веток; поставка — только push-to-main автодеплой | Добавить `CONTRIBUTING.md` и `.github/pull_request_template.md`, описывающие branch → PR → review → merge | Контрибьютор проходит задокументированный путь до открытия ревьюнутого PR |
| F-08 | P2 / repo | Версия приложения синхронизируется вручную в трёх файлах без проверки, поэтому они могут разойтись | Добавить тест, проверяющий согласованность трёх маркеров версии | Изменение одного маркера без остальных роняет `node --test` |

### F-01
**Problem:** Нет CI-пайплайна, поэтому проходящий набор тестов никогда не enforced на push или pull request.
**Blocks:** Мешает автоматической проверке изменений, поэтому сломанное изменение мержится без всякой проверки.
**Evidence:** `ls .github` → «No such file or directory»; README.md:84 «GitHub Actions больше не используется»; `node --test` проходит 44/44 локально.
**Priority:** P1
**Owner:** repo
**Target:** `.github/workflows/ci.yml` (новый файл)
**Fix:** Добавить workflow GitHub Actions, запускающий `npm ci` и `node --test` на `push` и `pull_request`.
**Verify:** Запушить ветку; workflow отрабатывает и `node --test` выходит с кодом 0.
**Level:** control

### F-02
**Problem:** Нет конфигурации lint, format или typecheck, поэтому статический анализ не защищает JS-изменения.
**Blocks:** Мешает ловить ошибки, близкие к синтаксическим, и дрейф стиля до ревью.
**Evidence:** `ls .eslintrc* .prettierrc* eslint.config.* tsconfig.json .editorconfig` → все «No such file or directory»; package.json:1 содержит только скрипт `test`.
**Priority:** P1
**Owner:** repo
**Target:** `eslint.config.js` плюс скрипт `lint` в package.json
**Fix:** Добавить ESLint flat config и скрипт `lint`, запускающий `eslint lib api test app.js sw.js`.
**Verify:** `npm run lint` выходит с кодом 0 без ошибок.
**Level:** code

### F-03
**Problem:** У PWA нет браузерного или UI-тестового харнесса, поэтому таблица, модалка, чипы и выгрузка DOCX не проверяются.
**Blocks:** Мешает проверять, что изменения фронтенда реально работают в браузере.
**Evidence:** package.json:1 не содержит Playwright/Puppeteer; app.js не импортируется ни одним тестом, поэтому `node --test` покрывает только чистую логику lib/.
**Priority:** P1
**Owner:** repo
**Target:** Playwright smoke-тест (новый каталог `e2e/` плюс devDependency)
**Fix:** Добавить Playwright smoke-тест, который отдаёт сайт и проверяет, что таблица дня рендерится и модалка слота открывается.
**Verify:** `npx playwright test` выходит с кодом 0.
**Level:** code

### F-04
**Problem:** Нет агентских guardrail — нет скоупинга разрешений, нет хуков и нет pre-commit-принуждения.
**Blocks:** Мешает ограничивать чтение/запись агента и оставляет состояние жизненного цикла прогона неотслеживаемым.
**Evidence:** Нет `.claude/settings.json`, нет каталога хуков, нет CI (листинг корня); нет кастомизации `.git/hooks`.
**Priority:** P1
**Owner:** repo
**Target:** `.claude/settings.json` (allow-list разрешений) плюс pre-commit-хук
**Fix:** Закоммитить `.claude/settings.json` с allow-list, ограничивающим агента документированными командами, и pre-commit-хук, запускающий `node --test`.
**Verify:** Путь вне скоупа отклоняется рантаймом; коммит с падающими тестами блокируется.
**Level:** control

### F-05
**Problem:** У serverless-функций нет integration- или contract-тестов — покрыты unit-тестами только их чистые helper'ы.
**Blocks:** Мешает проверять, что handler'ы `api/*.js` корректно ведут себя с Redis и web-push.
**Evidence:** test/notify.test.js:3-4 импортирует только `buildPushPayload`, `isCronAuthorized`, `addSubscription`; ни один тест не вызывает handler; handler в api/notify.js:25 никогда не исполняется.
**Priority:** P2
**Owner:** repo
**Target:** новый тест-файл `test/api.test.js`
**Fix:** Добавить тесты уровня handler с замоканными `@upstash/redis` и `web-push` и проверкой статус-кодов и payload'ов.
**Verify:** `node --test` выходит с кодом 0, и новые тесты покрывают happy path и 401 каждого handler'а.
**Level:** code

### F-06
**Problem:** Нет файла инструкций для агента (нет AGENTS.md или CLAUDE.md), поэтому руководство агента опирается только на пользовательский README.
**Blocks:** Мешает агенту быстро выучить команды, размещение тестов и конвенции проверки.
**Evidence:** `ls AGENTS.md CLAUDE.md` → «No such file or directory»; README.md ориентирован на пользователя и не документирует конвенцию размещения тестов.
**Priority:** P2
**Owner:** repo
**Target:** `AGENTS.md` или `CLAUDE.md` (новый файл)
**Fix:** Добавить короткий файл инструкций с командами (`npm ci`, `node --test`), маппингом lib→test и шагом синхронизации версии.
**Verify:** Свежий агент находит тест для заданного lib-модуля, не читая весь README.
**Level:** instructions

### F-07
**Problem:** Нет задокументированного процесса ревью, веток или PR; поставка — «push в main → автодеплой Vercel».
**Blocks:** Мешает структурированному пути task-to-PR и воротам ревью.
**Evidence:** README.md:36-38 документирует только автодеплой push-to-main; нет CONTRIBUTING.md, нет PR-шаблона, нет CODEOWNERS.
**Priority:** P2
**Owner:** repo
**Target:** `CONTRIBUTING.md` плюс `.github/pull_request_template.md`
**Fix:** Задокументировать процесс branch → PR → review → merge и добавить PR-шаблон.
**Verify:** Контрибьютор может пройти задокументированный путь до открытия ревьюнутого PR.
**Level:** docs

### F-08
**Problem:** Версия приложения вручную поддерживается в синхроне в трёх файлах без проверки, поэтому они могут разойтись.
**Blocks:** Мешает ловить версию bump, пропустившую одно из трёх мест.
**Evidence:** app.js:9 `APP_VERSION = 'v1.7.0'`, sw.js:1 `CACHE = 'jarvis-v18'`, index.html:88 `app.js?v=18`; README.md:115 документирует ручной шаг, но ничего его не enforced.
**Priority:** P2
**Owner:** repo
**Target:** небольшой тест, например `test/version-sync.test.js`
**Fix:** Добавить тест, проверяющий согласованность трёх маркеров версии (парсить `app.js?v=N` и `jarvis-vN` и требовать их совпадения).
**Verify:** Изменение одного маркера без остальных роняет `node --test`.
**Level:** code

## Что можно делегировать уже сегодня

| Задача | Оценка | Gate / Fix IDs за оценкой |
| --- | --- | --- |
| Исследование (читать код, трассировать фичу, находить тесты) | Yes | Связная раскладка lib/ (README.md:124-131); блокеров нет |
| Реализация изменений чистой логики | Yes | Gate 3 пройден (Area 5 Verified); цикл быстрый и читаемый |
| Тестирование (unit/component) | Yes | Gate 3 пройден; `node --test` 44/44 за ~1.5с |
| Проверка поставки | No | Gate 2 не пройден (Area 3 Partial); нет шага сборки |
| Проверка рантайма/API | No | Внешнее требование (Vercel + Upstash Redis, README.md:29,48); F-05 |
| Браузерная проверка | No | F-03 (нет Playwright-харнесса) |
| Автономная поставка task-to-PR | No | Gate 2 не пройден, F-01 (нет CI), а prevention в Area 13 = 0 (F-04) |

## Что уже хорошо

- **Зафиксированная, воспроизводимая установка** — enforced control: `package-lock.json` закоммичен (lockfileVersion 3), и `npm ci` завершился чисто (20 пакетов, 0 уязвимостей).
- **Быстрый набор unit-тестов с высоким покрытием** — документированная команда, не CI-enforced: `node --test` прогоняет 44 теста за ~1.3–1.8с при 90.70% строк / 95.38% веток покрытия.
- **Секреты корректно исключены из git** — enforced control: `.gitignore` содержит `.env`, и `git ls-files .env` пуст (приватный ключ VAPID и CRON secret не закоммичены).
- **Чистое отделение чистой логики** — документированное руководство: бизнес-логика в `lib/` (слоты, даты, DOCX, хранилище) независима от DOM в `app.js`, с co-located тестами в `test/`.
- **Читаемый сигнал отказа** — enforced через `node --test`: spec-reporter называет падающий тест, файл, строку и фактическое-против-ожидаемого (проверено во время Probe).

## Разрешение поверхностей

| Роль | Команда | Источник | Статус | Обоснование |
| --- | --- | --- | --- | --- |
| Установка зависимостей | `npm ci` | package-lock.json (README.md:19 документирует `npm install`) | Executed | Чистая зафиксированная установка; 20 пакетов, 0 уязвимостей |
| Deliverable (сборка) | N/A — замена `node --check lib/*.js api/*.js sw.js` + `python -m http.server` | README.md:42 «сборка не нужна» | Executed (замена) | Все 14 модулей парсятся; статика отдаёт 200; не доказывает, что приложение рендерится или API работает |
| Основная проверка | `node --test` | package.json:1; README.md:20 | Executed | 44/44 проходят за ~1.3–1.8с |
| Линт / типизация / статический анализ | нет | — (конфига нет) | Not applicable | Нет ESLint/Prettier/tsconfig |
| Integration / contract-тесты | нет | — (нет тестов уровня handler) | Not applicable | Покрыты только чистые helper'ы |
| Рантайм / API / локальный предпросмотр | `python -m http.server 8123` (альтернатива из README.md:22) | README.md:21-22 | Executed (только статика) | Статические ассеты отдают 200; функции API требуют Vercel + Redis |
| Браузерная / UI-проверка | нет | — (нет браузерного харнесса) | Not applicable | Нет Playwright/Puppeteer |
| Покрытие | `node --test --experimental-test-coverage` | inferred (встроено в Node) | Executed | 90.70% строк / 95.38% веток; порог не enforced |

## Золотой путь

Чистый checkout → `npm ci` (зафиксированная установка) → `node --test` (быстрый unit-фидбек) → правка `lib/*.js` и его `test/*.test.js` → `node --test` → commit → push в `main` → Vercel автодеплоит. Нет шага сборки, нет шага линта, нет CI и нет ворот ревью/PR.

Трассировка репрезентативной фичи (изменение multi-task-слотов, commit `b1eeae3`): редактор слота живёт в `app.js` (`openSlot`, `renderTasks`, `saveDlg` на app.js:178-227), который делегирует нормализацию и усреднение в `lib/slots.js` (`normalizeSlot`, `summarizeTasks` на lib/slots.js:25-54); день собирается `lib/view.js` (`buildDayViewModel`), сохраняется через `lib/storage.js` (IndexedDB) и выгружается через `lib/export.js`/`lib/docx.js`. Тесты на изменение лежат в `test/slots.test.js`, `test/view.test.js` и `test/export.test.js`. Маппинг из `lib/`-модуля в одноимённый `test/`-файл последователен и обнаруживаем, хотя не задокументирован.

## Проба

Однострочный дефект был внесён в `lib/slots.js:22` — нижняя граница clamp сдвинута с `Math.max(0, num)` на `Math.max(1, num)`. `node --test` поймал его: код выхода 1, два падения — `clampRating: границы и кламп` и `normalizeSlot: новая форма проходит и клампится`. Локализуемость высокая: spec-reporter назвал падающий тест и выдал `AssertionError: Expected values to be strictly equal: 1 !== 0` на `test/slots.test.js:14:10`. Стоимость цикла — одна правка плюс один прогон тестов (~1.8с) для обнаружения, один откат плюс один прогон (~1.3с) для возврата к зелёному — около 3.5с на 3 команды. Качество сигнала читаемо само по себе: не нужен ни отладчик, ни внешнее знание. Блокеров нет. Сравнение с baseline: после отката `git diff --stat` пуст, а `git status --short` показывает только заранее существовавшие untracked-файлы — идентично baseline.

## Выполненные команды

| Команда | Каталог | Источник / Класс безопасности | Цель | Результат | Заметки / Артефакты |
| --- | --- | --- | --- | --- | --- |
| `git status; git branch --show-current; git rev-parse HEAD; git stash list; git log --oneline -5` | корень репозитория | local-read | Зафиксировать baseline | HEAD 527d2d9, ветка main, stash пуст, 6 untracked-путей | — |
| `git ls-files` и `git ls-files .env` | корень репозитория | local-read | Подтвердить tracked-файлы и исключение секретов | `.env` не отслеживается; 40 tracked-файлов | — |
| `ls -la` (корень, lib, api, test, docs, .superpowers, .worktrees) | корень репозитория | local-read | Составить карту структуры | 9 lib-модулей, 4 api-функции, 10 тест-файлов | — |
| `node --version; npm --version; python3 --version; python --version` | корень репозитория | local-read | Версии инструментов | Node v24.12.0, npm 11.6.2, алиас `python3` отсутствует, `python` 3.9.0 | `python3` отсутствует (agent-environment) |
| `find . -name "*.yml" -o -name "*.yaml"` (с пропуском node_modules); `ls -la .github` | корень репозитория | local-read | Проверить наличие CI | Нет `.github`, нет workflow-файлов | — |
| `node --test` | корень репозитория | local-build | Основная проверка | 44/44 проходят, ~1.8с | — |
| `node -e "require('./package-lock.json')…"` | корень репозитория | local-read | Осмотреть lockfile | lockfileVersion 3, 21 пакет | — |
| `npm ping` | корень репозитория | external-read (registry.npmjs.org) | Проверить доступность registry | PONG | — |
| `npm ci` | корень репозитория | local-build | Чистая зафиксированная установка | добавлено 20 пакетов, 0 уязвимостей, ~6с | node_modules (gitignored) |
| `node --test --experimental-test-coverage` | корень репозитория | local-build | Измерить покрытие | 90.70% строк / 95.38% веток | — |
| `node --check` для каждого из lib/*.js api/*.js sw.js | корень репозитория | local-read | Синтаксис-проверка всех модулей | все 14 OK | — |
| `python -m http.server 8123` + `curl` (index.html, app.js, sw.js, manifest.webmanifest) | корень репозитория | local-build | Статический локальный предпросмотр | все 200 | сервер остановлен после проверки |
| `node --test` (после внесения дефекта Probe) | корень репозитория | local-build | Подтвердить поимку дефекта | код 1, 2 падающих теста | — |
| `node --test --test-reporter=spec` | корень репозитория | local-build | Захватить локализуемость падения | `1 !== 0` на test/slots.test.js:14:10 | — |
| `node --test` (после отката) | корень репозитория | local-build | Подтвердить зелёное состояние | 44/44 проходят, код 0 | — |
| `git diff --stat; git status --short; grep -n "Math.min(10, Math.max" lib/slots.js` | корень репозитория | local-read | Проверить совпадение дерева с baseline | diff пуст; slots.js:22 восстановлен | — |
| `date -u +"%Y-%m-%dT%H:%M:%SZ"` | корень репозитория | local-read | Метка времени | 2026-12-08T20:28:49Z | — |
| `python <skill-directory>/scripts/validate_report.py reports/agentic-readiness.md` | корень репозитория | local-read | Валидация контракта отчёта | код 0 (пройдено) | запущено через `python` (алиас `python3` отсутствует) |

Ни одна команда не была отклонена как небезопасная. Ни одна external-write, privileged или paid-команда не запускалась.

## Уверенность и ограничения

Уверенность — **Medium**. Оценён весь объём (все 14 areas и каждый компонент), gate'ы setup и основной проверки выполнены в зелёном состоянии, и Probe завершён. Areas со статусом `Repository-blocked` отсутствуют по замыслу или подтверждены как отсутствующие прямым листингом (`ls`/`glob`), а не являются поверхностями, которые я не смог прогнать; нескольких дополнительных поверхностей проверки просто не существует в репозитории.

Блокеры окружения этой оценки: нет инструмента браузерной автоматизации, нет креденшелов Vercel/Upstash или деплоя для прогона serverless API, и на этом Windows-хосте отсутствует алиас `python3` (валидатор запускался через `python`, Python 3.9.0). Ничто из этого не является дефектом репозитория. Host-execution-контроли, которые не удалось засвидетельствовать — effective permission profile, command boundary, run stop condition и context telemetry — записаны как `unavailable` в «Прогоне и области оценки» и являются ограничениями `agent-environment` для уверенности этой оценки.

Команды или объём, которые не удалось проверить: serverless-функции Vercel (`api/*.js`) против реальных Redis и web-push (внешнее требование, локальной замены нет — оставляет неопределённым поведение Area 6/7 end-to-end); браузерное поведение PWA (нет харнесса — оставляет неопределёнными Area 8 и UI-половину Area 3); поведение CI (CI не существует — оставляет Area 10 непринуждённой). Финальная команда валидатора (`python <skill-directory>/scripts/validate_report.py reports/agentic-readiness.md`) была запущена против provisional-отчёта и вышла с кодом 0, поэтому контракт отчёта проверен машиной.
