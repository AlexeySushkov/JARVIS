# Agentic Readiness — JARVIS

## Verdict

JARVIS scores **44/105** — **Not ready**, with **Medium** confidence. An agent can reliably set up the project and run a fast, high-coverage unit-test suite, but the repository has no build or deliverable gate, no lint/static analysis, no CI, no browser or integration tests, and no agent guardrails, so a change to the UI or a serverless function can ship unverified. The most expensive repository blocker is **F-01** (no CI enforcement of the passing test suite).

## Run and Scope

```yaml
audited_by: Claude Code
prompt_version: 4.5.1
started: 2026-12-08T20:05:00Z
completed: 2026-12-08T20:28:49Z
commit: 527d2d9d432808adaba814e20ff0a9103c0e594c
branch: main
platform: win32 (Windows 10 Enterprise 10.0.19045), Node v24.12.0, npm 11.6.2, Python 3.9.0 (as `python`)
archetype: frontend + service (no-build PWA + Vercel serverless functions)
scope: single app — index.html/styles.css/app.js/sw.js/manifest.webmanifest/icons; lib/* (9 modules); api/* (4 serverless functions); test/* (10 files); docs/superpowers (plans+specs); package.json/package-lock.json/vercel.json
baseline_worktree: dirty — untracked SUPERPOWERS.md, docs/DeepSeek tokens.png, docs/article/, docs/Дневник/, two Дневник *.docx; no tracked changes; stash empty
final_worktree: identical to baseline — probe edit reverted; git diff empty; same untracked files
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

Components and workspaces in scope: a single vanilla-JS progressive web app (no frameworks, no build step) with pure logic isolated in `lib/`, four Vercel serverless functions in `api/`, a service worker, and ten co-located test files in `test/`. No monorepo; no nested workspaces. Explicit host-execution constraints (from the agent-execution contract): **model identity** = `deepseek-v4-pro` (alias reported by host; provider not stated) — `unavailable`; **effective permission profile** — `unavailable`; **command boundary** — `unavailable` (observed: local-read and local-build ran; external-write/privileged/paid were not attempted); **run stop condition** — `unavailable`; **context telemetry** — `unavailable`. Each `unavailable` field is an `agent-environment` limitation on this assessment, not a repository finding.

## Glossary

| Term | Meaning |
|---|---|
| Area | One of 14 scored readiness dimensions. Each has a weight shown as `Max`. |
| Gate | One of 4 mandatory checks. A gate's result **is** its anchor area's score, not a separate number. Gates 1–3 pass only at full points. |
| Probe | Gate 4. A deliberate small defect introduced and reverted, to test whether the repository's own verification catches a real break. |
| `F-nn` | A Fix Record: one stable ID per problem, holding the finding and its fix together. |
| Priority | P0 stops unattended work and needs a human. P1 lets the agent proceed incorrectly or unvalidated. P2 costs avoidable time or clarity. |
| Owner | Who fixes it: `repo`, `agent-environment` (the agent's image or toolchain), `platform` (org or infra config), or `external-service`. |
| Readiness status | Per area: Verified (full points), Partial (half, rounded down), Repository-blocked (0), or N/A (excluded from the maximum). |
| Verification state | How the evidence was obtained: Executed, Executed (unfrozen fallback), CI-proven, Environment-blocked, Not run: unsafe, or Not applicable. |
| Level | What a fix changes: `code`, `control`, `docs`, or `instructions`. |
| Normalized score | `points earned / applicable maximum * 100`. The applicable maximum is 105 minus the weight of every N/A area, so it is rarely 100. |
| Repository blocker | The repository itself is missing, wrong, unsafe, or contradictory. Counts against readiness. |
| Environment blocker | The repository documents enough, but this audit machine lacked a tool, service, or permission. Caps confidence; never a full zero. |
| Enforced control | Something that actually fails when violated. A rule that lives only in prose is documented guidance, not an enforced control. |
| Negative control | A safety defect such as a permission bypass, allow-all policy, unguarded secret file, or committed plaintext credential. Caps area 13 at 2. |
| Unfrozen fallback | The locked install failed, so a non-mutating unlocked install was used instead. Valid evidence, but caps the setup area at half. |

Gate 3 anchor: Area 5 — unit tests are the primary verification surface because they are the only automated check the repository has and they execute the pure business logic in lib/ plus the API helper functions.

## Readiness Scorecard

| Area | Applicability | Status | Score | Verification | Evidence / Result | Fix IDs |
| --- | --- | --- | --- | --- | --- | --- |
| Agent guidance and navigation | Applicable | Partial | 5/10 | Executed (inspection) | README.md:124-131 documents architecture and commands, but no AGENTS.md/CLAUDE.md (`ls AGENTS.md CLAUDE.md` → No such file); no test-placement convention documented | F-06 |
| Reproducible environment and dependency setup | Applicable | Verified | 10/10 | Executed | `npm ci` clean → 20 packages, 0 vulnerabilities, ~6s; package-lock.json committed (lockfileVersion 3); Node 18+ documented (README.md:16) | — |
| Build, package, render, or deliverable validation | Applicable (no build step) | Partial | 5/10 | Executed (syntax + serve) | No build step (README.md:42 "сборка не нужна"); `node --check` passes all 14 modules; static serve returns 200; DOCX generation unit-tested | F-03 |
| Lint, format check, typecheck, static analysis, or policy validation | Applicable | Repository-blocked | 0/10 | Not applicable | `ls .eslintrc* .prettierrc* eslint.config.* tsconfig.json .editorconfig` → all "No such file"; package.json:1 has only `test` script | F-02 |
| Unit or component tests | Applicable | Verified | 10/10 | Executed | `node --test` → 44/44 pass in ~1.3–1.8s | — |
| Integration, contract, or functional tests | Applicable | Repository-blocked | 0/5 | Not applicable | No handler-level tests; test/notify.test.js:3-4 imports only pure helpers, never invokes `api/*.js` handlers | F-05 |
| Runtime, API, CLI, or local-preview validation | Applicable | Partial | 2/5 | Executed (static preview) | `python -m http.server` serves index.html/app.js/sw.js → 200; API requires Vercel + Upstash Redis (README.md:29,48) with no local substitute | — |
| Browser or UI validation | Applicable | Repository-blocked | 0/5 | Not applicable | No Playwright/Puppeteer (package.json:1); app.js UI is not imported by any test | F-03 |
| Coverage and feedback-loop quality | Applicable | Partial | 2/5 | Executed (coverage) | `node --test --experimental-test-coverage` → 90.70% line / 95.38% branch; fast and legible (spec reporter names file:line); no coverage threshold enforced | F-01 |
| CI enforcement and parity with local validation | Applicable | Repository-blocked | 0/10 | Not applicable | No `.github/` directory (`ls .github` → No such file); README.md:84 "GitHub Actions больше не используется" | F-01 |
| Safety, test isolation, artifacts, and cleanup | Applicable | Verified | 5/5 | Executed | Storage tests isolated via fake-indexeddb (test/storage.test.js:3); no test writes artifacts; .gitignore covers node_modules/.env/.vercel/.superpowers/.worktrees | — |
| Delivery workflow from task through review or PR | Applicable | Partial | 2/5 | Executed (inspection) | Deploy documented (README.md:36-38 push-to-main auto-deploy) and version bump (README.md:115); no review/PR/branch workflow, no PR template, no CODEOWNERS | F-07 |
| Agent guardrails and permission scoping | Applicable | Repository-blocked | 0/10 | Not applicable | No `.claude/settings.json`, no hooks, no CI, no pre-commit; prevention/observation/completion/enforcement all absent | F-04 |
| Context economy | Applicable | Verified | 5/5 | Executed (inspection) | Largest source file app.js ~440 lines (<800); single coherent README; lib/ cleanly factored; no duplicated/contradictory instruction sources | F-08 |

Area 13 capability breakdown (max 10): Prevention 0/4 (no deny-list or allow-list, no protected paths); Observation 0/2 (no hooks, no audit log); Completion 0/2 (no tracked run-finished signal); Enforcement 0/2 (no CI, no pre-commit, no restricted runtime).

Negative controls: none

Raw total: 46 = 5+10+5+0+10+0+2+0+2+0+5+2+0+5. Applicable maximum: 105 (no N/A subtractions). Normalized score: round(46/105×100) = 44.

## Mandatory Gates

| Gate | Anchor area | Score | Verification | Blocking Fix IDs |
| --- | --- | --- | --- | --- |
| Gate 1 — setup | Area 2 (Reproducible environment and dependency setup) | 10/10 (Verified) | Executed (`npm ci`) | — |
| Gate 2 — deliverable | Area 3 (Build, package, render, or deliverable validation) | 5/10 (Partial) | Executed (`node --check` + static serve) | F-03 |
| Gate 3 — verification | Area 5 (Unit or component tests) | 10/10 (Verified) | Executed (`node --test`) | — |
| Gate 4 — probe | Probe | pass | Executed | — |

Gate 2 fails: its anchor area (Area 3) is Partial, not Verified at full points. The repository is a no-build vanilla-JS PWA, so there is no build step to validate; the deliverable is only partially covered by syntax checks, DOCX unit tests, and static serving. Gate 4 passed: the deliberate defect was caught and reverted to green.

## What to Fix

| ID | Priority / Owner | Problem and blocked capability | Fix and target | Verify |
| --- | --- | --- | --- | --- |
| F-01 | P1 / repo | No CI runs the test suite, so a broken change merges unverified | Add `.github/workflows/ci.yml` running `npm ci` then `node --test` on push and pull_request | Push a branch; the workflow runs and `node --test` exits 0 |
| F-02 | P1 / repo | No lint/format/typecheck, so no static analysis guards JS changes | Add an ESLint flat config and a `lint` script (`eslint lib api test app.js sw.js`) | `npm run lint` exits 0 with no errors |
| F-03 | P1 / repo | No browser/UI validation, so frontend changes ship unverified | Add a Playwright smoke test that serves the site and asserts the table renders and the modal opens | `npx playwright test` exits 0 |
| F-04 | P1 / repo | No agent guardrails or permission scoping, so agent actions are unconstrained | Commit a `.claude/settings.json` permission allowlist and a pre-commit hook that runs `node --test` | A scoped-out path is refused; a commit with failing tests is blocked |
| F-05 | P2 / repo | Serverless functions have no integration/contract tests, only pure-helper unit tests | Add `test/api.test.js` exercising each handler with mocked `@upstash/redis` and `web-push` | `node --test` exits 0 and the new tests cover each handler's happy path and 401 path |
| F-06 | P2 / repo | No agent instruction file, so agent guidance relies on the human-facing README | Add `AGENTS.md` naming commands (`npm ci`, `node --test`), the lib→test mapping, and the version-sync step | A fresh agent locates the test for a lib module without reading the full README |
| F-07 | P2 / repo | No review/PR/branch workflow; delivery is push-to-main auto-deploy only | Add `CONTRIBUTING.md` and `.github/pull_request_template.md` documenting branch → PR → review → merge | A contributor follows the documented path to open a reviewed PR |
| F-08 | P2 / repo | App version is manually synced across three files with no check, so they can drift | Add a test asserting the three version markers stay consistent | Changing one marker without the others fails `node --test` |

### F-01
**Problem:** There is no CI pipeline, so the passing test suite is never enforced on push or pull request.
**Blocks:** Prevents automatic verification of changes, so a broken change merges with no check.
**Evidence:** `ls .github` → "No such file or directory"; README.md:84 "GitHub Actions больше не используется"; `node --test` passes 44/44 locally.
**Priority:** P1
**Owner:** repo
**Target:** `.github/workflows/ci.yml` (new file)
**Fix:** Add a GitHub Actions workflow that runs `npm ci` and `node --test` on `push` and `pull_request`.
**Verify:** Push a branch; the workflow runs and `node --test` exits 0.
**Level:** control

### F-02
**Problem:** There is no lint, format, or typecheck configuration, so no static analysis guards JavaScript changes.
**Blocks:** Prevents catching syntax-adjacent errors and style drift before review.
**Evidence:** `ls .eslintrc* .prettierrc* eslint.config.* tsconfig.json .editorconfig` → all "No such file or directory"; package.json:1 has only a `test` script.
**Priority:** P1
**Owner:** repo
**Target:** `eslint.config.js` plus a `lint` script in package.json
**Fix:** Add an ESLint flat config and a `lint` script running `eslint lib api test app.js sw.js`.
**Verify:** `npm run lint` exits 0 with no errors.
**Level:** code

### F-03
**Problem:** The PWA has no browser or UI test harness, so the table, modal, chips, and DOCX download are unvalidated.
**Blocks:** Prevents verifying that frontend changes actually work in a browser.
**Evidence:** package.json:1 lists no Playwright/Puppeteer; app.js is not imported by any test, so `node --test` covers only lib/ pure logic.
**Priority:** P1
**Owner:** repo
**Target:** a Playwright smoke test (new `e2e/` directory plus a devDependency)
**Fix:** Add a Playwright smoke test that serves the site and asserts the day table renders and the slot modal opens.
**Verify:** `npx playwright test` exits 0.
**Level:** code

### F-04
**Problem:** There are no agent guardrails — no permission scoping, no hooks, and no pre-commit enforcement.
**Blocks:** Prevents constraining agent reads/writes and leaves run lifecycle state untracked.
**Evidence:** No `.claude/settings.json`, no hooks directory, no CI (root listing); no `.git/hooks` customization.
**Priority:** P1
**Owner:** repo
**Target:** `.claude/settings.json` (permission allowlist) plus a pre-commit hook
**Fix:** Commit a `.claude/settings.json` allowlist scoping the agent to the documented commands and a pre-commit hook that runs `node --test`.
**Verify:** A scoped-out path is refused by the runtime; a commit with failing tests is blocked.
**Level:** control

### F-05
**Problem:** The serverless functions have no integration or contract tests — only their pure helpers are unit-tested.
**Blocks:** Prevents validating that `api/*.js` handlers behave correctly against Redis and web-push.
**Evidence:** test/notify.test.js:3-4 imports only `buildPushPayload`, `isCronAuthorized`, `addSubscription`; no test invokes a handler; api/notify.js:25 `handler` is never exercised.
**Priority:** P2
**Owner:** repo
**Target:** new test file `test/api.test.js`
**Fix:** Add handler-level tests that inject mocked `@upstash/redis` and `web-push` and assert status codes and payloads.
**Verify:** `node --test` exits 0 and the new tests cover each handler's happy path and 401 path.
**Level:** code

### F-06
**Problem:** There is no agent instruction file (no AGENTS.md or CLAUDE.md), so agent guidance relies entirely on the human-facing README.
**Blocks:** Prevents an agent from quickly learning commands, test placement, and verification conventions.
**Evidence:** `ls AGENTS.md CLAUDE.md` → "No such file or directory"; README.md is user-facing and documents no test-placement convention.
**Priority:** P2
**Owner:** repo
**Target:** `AGENTS.md` or `CLAUDE.md` (new file)
**Fix:** Add a short instruction file naming the commands (`npm ci`, `node --test`), the lib→test mapping, and the version-sync step.
**Verify:** A fresh agent locates the test for a given lib module without reading the full README.
**Level:** instructions

### F-07
**Problem:** There is no documented review, branch, or PR workflow; delivery is "push to main → Vercel auto-deploy".
**Blocks:** Prevents a structured task-to-PR delivery path and a review gate.
**Evidence:** README.md:36-38 documents push-to-main auto-deploy only; no CONTRIBUTING.md, no PR template, no CODEOWNERS.
**Priority:** P2
**Owner:** repo
**Target:** `CONTRIBUTING.md` plus `.github/pull_request_template.md`
**Fix:** Document a branch → PR → review → merge workflow and add a PR template.
**Verify:** A contributor can follow the documented path to open a reviewed PR.
**Level:** docs

### F-08
**Problem:** The app version is manually kept in sync across three files with no check, so they can drift.
**Blocks:** Prevents catching a version bump that misses one of the three locations.
**Evidence:** app.js:9 `APP_VERSION = 'v1.7.0'`, sw.js:1 `CACHE = 'jarvis-v18'`, index.html:88 `app.js?v=18`; README.md:115 documents the manual step but nothing enforces it.
**Priority:** P2
**Owner:** repo
**Target:** a small test such as `test/version-sync.test.js`
**Fix:** Add a test that asserts the three version markers stay consistent (parse `app.js?v=N` and `jarvis-vN` and require them to match).
**Verify:** Changing one marker without the others fails `node --test`.
**Level:** code

## What Can Be Delegated Today

| Task | Rating | Gate / Fix IDs behind the rating |
| --- | --- | --- |
| Research (read code, trace a feature, locate tests) | Yes | Coherent lib/ factoring (README.md:124-131); no blockers |
| Implementation of pure-logic changes | Yes | Gate 3 passes (Area 5 Verified); loop is fast and legible |
| Testing (unit/component) | Yes | Gate 3 passes; `node --test` 44/44 in ~1.5s |
| Deliverable validation | No | Gate 2 fails (Area 3 Partial); no build step |
| Runtime/API validation | No | External prerequisite (Vercel + Upstash Redis, README.md:29,48); F-05 |
| Browser validation | No | F-03 (no Playwright harness) |
| Autonomous task-to-PR delivery | No | Gate 2 fails, F-01 (no CI), and Area 13 prevention = 0 (F-04) |

## What Is Already Good

- **Frozen, reproducible install** — enforced control: `package-lock.json` is committed (lockfileVersion 3) and `npm ci` completed cleanly (20 packages, 0 vulnerabilities).
- **Fast, high-coverage unit suite** — documented command, not CI-enforced: `node --test` runs 44 tests in ~1.3–1.8s at 90.70% line / 95.38% branch coverage.
- **Secrets correctly excluded from git** — enforced control: `.gitignore` lists `.env`, and `git ls-files .env` is empty (VAPID private key and CRON secret are not committed).
- **Clean separation of pure logic** — documented guidance: business logic in `lib/` (slots, dates, DOCX, storage) is independent of the DOM in `app.js`, with co-located tests in `test/`.
- **Legible failure signal** — enforced by `node --test`: the spec reporter names the failing test, file, line, and actual-vs-expected values (verified during the probe).

## Surface Resolution

| Role | Resolved command | Source | Status | Justification |
| --- | --- | --- | --- | --- |
| Dependency bootstrap | `npm ci` | package-lock.json (README.md:19 documents `npm install`) | Executed | Clean frozen install; 20 packages, 0 vulnerabilities |
| Deliverable (build) | N/A — substitute `node --check lib/*.js api/*.js sw.js` + `python -m http.server` | README.md:42 "сборка не нужна" | Executed (substitute) | All 14 modules parse; static files serve 200; does not prove the app renders or the API runs |
| Primary verification | `node --test` | package.json:1; README.md:20 | Executed | 44/44 pass in ~1.3–1.8s |
| Lint / typecheck / static analysis | none | — (no config present) | Not applicable | No ESLint/Prettier/tsconfig |
| Integration / contract tests | none | — (no handler-level tests) | Not applicable | Only pure helpers are tested |
| Runtime / API / local preview | `python -m http.server 8123` (README.md:22 alternative) | README.md:21-22 | Executed (static only) | Static assets serve 200; API functions need Vercel + Redis |
| Browser / UI validation | none | — (no browser harness) | Not applicable | No Playwright/Puppeteer |
| Coverage | `node --test --experimental-test-coverage` | inferred (Node built-in) | Executed | 90.70% line / 95.38% branch; no threshold enforced |

## Golden Path

Clean checkout → `npm ci` (frozen install) → `node --test` (fast unit feedback) → edit `lib/*.js` plus its `test/*.test.js` → `node --test` → commit → push to `main` → Vercel auto-deploys. There is no build step, no lint step, no CI, and no PR/review gate.

Representative feature trace (the multi-task-slot change, commit `b1eeae3`): the slot editor lives in `app.js` (`openSlot`, `renderTasks`, `saveDlg` at app.js:178-227), which delegates normalization and averaging to `lib/slots.js` (`normalizeSlot`, `summarizeTasks` at lib/slots.js:25-54); the day is assembled by `lib/view.js` (`buildDayViewModel`) and persisted through `lib/storage.js` (IndexedDB) and exported through `lib/export.js`/`lib/docx.js`. Tests for the change live in `test/slots.test.js`, `test/view.test.js`, and `test/export.test.js`. The mapping from a `lib/` module to its same-named `test/` file is consistent and discoverable, though not documented.

## Probe

A one-line defect was introduced in `lib/slots.js:22`, shifting the lower clamp bound from `Math.max(0, num)` to `Math.max(1, num)`. `node --test` caught it: exit code 1, with two failures — `clampRating: границы и кламп` and `normalizeSlot: новая форма проходит и клампится`. Locatability was high: the spec reporter named the failing test and produced `AssertionError: Expected values to be strictly equal: 1 !== 0` at `test/slots.test.js:14:10`. Loop cost was one edit plus one test run (~1.8s) to detect, one revert plus one test run (~1.3s) to return to green — about 3.5s across 3 commands. Signal quality was legible alone: no debugger or outside knowledge was needed. No blockers. Baseline comparison: after the revert, `git diff --stat` is empty and `git status --short` shows only the pre-existing untracked files, identical to the baseline.

## Commands Executed

| Command | Directory | Source / Safety Class | Purpose | Result | Notes / Artifacts |
| --- | --- | --- | --- | --- | --- |
| `git status; git branch --show-current; git rev-parse HEAD; git stash list; git log --oneline -5` | repo root | local-read | Capture baseline | HEAD 527d2d9, branch main, stash empty, 6 untracked paths | — |
| `git ls-files` and `git ls-files .env` | repo root | local-read | Confirm tracked files and secret exclusion | `.env` not tracked; 40 tracked files | — |
| `ls -la` (root, lib, api, test, docs, .superpowers, .worktrees) | repo root | local-read | Map structure | 9 lib modules, 4 api functions, 10 test files | — |
| `node --version; npm --version; python3 --version; python --version` | repo root | local-read | Tool versions | Node v24.12.0, npm 11.6.2, `python3` alias missing, `python` 3.9.0 | `python3` absent (agent-environment) |
| `find . -name "*.yml" -o -name "*.yaml"` (pruning node_modules); `ls -la .github` | repo root | local-read | Check for CI | No `.github`, no workflow files | — |
| `node --test` | repo root | local-build | Primary verification | 44/44 pass, ~1.8s | — |
| `node -e "require('./package-lock.json')…"` | repo root | local-read | Inspect lockfile | lockfileVersion 3, 21 packages | — |
| `npm ping` | repo root | external-read (registry.npmjs.org) | Check registry reachability | PONG | — |
| `npm ci` | repo root | local-build | Clean frozen install | added 20 packages, 0 vulnerabilities, ~6s | node_modules (gitignored) |
| `node --test --experimental-test-coverage` | repo root | local-build | Measure coverage | 90.70% line / 95.38% branch | — |
| `node --check` for each of lib/*.js api/*.js sw.js | repo root | local-read | Syntax-check all modules | all 14 OK | — |
| `python -m http.server 8123` + `curl` (index.html, app.js, sw.js, manifest.webmanifest) | repo root | local-build | Static local preview | all 200 | server stopped after check |
| `node --test` (after probe defect) | repo root | local-build | Confirm defect caught | exit 1, 2 failing tests | — |
| `node --test --test-reporter=spec` | repo root | local-build | Capture failure locatability | `1 !== 0` at test/slots.test.js:14:10 | — |
| `node --test` (after revert) | repo root | local-build | Confirm green | 44/44 pass, exit 0 | — |
| `git diff --stat; git status --short; grep -n "Math.min(10, Math.max" lib/slots.js` | repo root | local-read | Verify tree matches baseline | diff empty; slots.js:22 restored | — |
| `date -u +"%Y-%m-%dT%H:%M:%SZ"` | repo root | local-read | Timestamp | 2026-12-08T20:28:49Z | — |
| `python <skill-directory>/scripts/validate_report.py reports/agentic-readiness.md` | repo root | local-read | Validate report contract | exit 0 (passed) | run via `python` (the `python3` alias is absent) |

No command was refused as unsafe. No external-write, privileged, or paid command was attempted.

## Confidence and Limits

Confidence is **Medium**. The full scope was audited (all 14 areas and every component), the setup and primary-verification gates were executed green, and the probe completed. The areas scored `Repository-blocked` are absent-by-design or absent-surfaces confirmed by direct listing (`ls`/`glob`), not surfaces I failed to exercise; several additional validation surfaces simply do not exist in the repository.

Environment blockers on this audit: no browser automation tooling, no Vercel/Upstash credentials or deployment to exercise the serverless API, and the `python3` alias is unavailable on this Windows host (the validator was run via `python`, Python 3.9.0). None of these is a repository defect. Host-execution controls that could not be evidenced — effective permission profile, command boundary, run stop condition, and context telemetry — are recorded as `unavailable` in Run and Scope and are `agent-environment` limitations on this assessment's confidence.

Commands or scope that could not be verified: the Vercel serverless functions (`api/*.js`) against real Redis and web-push (external prerequisite, no local substitute — leaves Area 6/7 end-to-end behavior uncertain); browser behavior of the PWA (no harness — leaves Area 8 and the UI half of Area 3 uncertain); and CI behavior (no CI exists — leaves Area 10 unenforced). The final validator command (`python <skill-directory>/scripts/validate_report.py reports/agentic-readiness.md`) was run against the provisional report and exited 0, so the report contract is machine-validated.
