# Implementation Log — Game QuickRef Framework

A running journal of progress and lessons learned while executing
`docs/superpowers/plans/2026-06-28-game-quickref-framework.md`.
Newest entries appended at the bottom of each task.

---

## Task 1 — Project config (strict TS, deps, Vitest, Pages base path)

**2026-06-29**

- **Steps 1–6 done:** installed runtime deps (antd, i18next stack) + dev deps
  (vitest, jsdom, RTL, jest-dom). Enabled strict TS + `noUncheckedIndexedAccess`
  in `tsconfig.app.json`. Added `test` / `test:watch` / `typecheck` scripts.
  Wrote `vite.config.ts`, `src/test/setup.ts`, and the temporary smoke test.

### Lessons learned

- **Node version matters.** `npm test` first crashed with
  `'node:util' does not provide an export named 'styleText'`. That's not a code
  bug — `styleText` is a Node built-in added in **Node 20.12+**. The machine was
  on **Node 18.15.0**, so rolldown (Vitest's bundler) couldn't import it.
  Rule of thumb: `does not provide an export named X` for a `node:` built-in =
  your Node is too old.
- **`.nvmrc` is just a text file.** Setting it to `22` does NOT switch Node by
  itself — you must run `nvm use` (or `nvm alias default 22`) to actually change
  the active version. `nvm use` only affects the current shell.
- **`vite.config.ts` typecheck error.** `tsc -b` rejected the `test` key
  (`'test' does not exist in type 'UserConfigExport'`). The `/// <reference
  types="vitest/config" />` comment wasn't enough under `tsc -b`. Fix: import
  `defineConfig` from `'vitest/config'` instead of `'vite'` — same runtime,
  but the type includes the `test` block.
- **`tsc` is silent on success.** No output + return to prompt = exit 0 = pass.
  Confirm with `echo $?` (0 = success). Only failures print.
- **Run the test BEFORE removing it.** Deleting the smoke test first gave
  `No test files found, exiting with code 1` — not a real failure, just nothing
  left to run. Order: run green → then delete.

**Task 1 complete:** smoke test passed (`✓ 1 passed`), toolchain confirmed
(Node 22 + Vitest 4 + jsdom + strict TS), smoke test removed, committed.

---

## Task 2 — Framework schema types

**2026-06-30**

Defined the core types in `src/framework/types.ts` (`Lang`, `LocalizedString`,
`ColumnType`, `EnumOption`, `ColumnDef`, `Row`, `DatasetConfig`, `GameConfig`)
with a TDD type-test in `src/framework/types.test.ts`.

### Lessons learned

- **Tests are co-located, not in `src/test/`.** Vitest finds tests by glob
  (`**/*.{test,spec}…`), so `types.test.ts` sits next to `types.ts`.
  `src/test/setup.ts` is a setup file, NOT a test.
- **Type-level tests.** `expectTypeOf(...).toEqualTypeOf<...>()` asserts on
  *types*, not runtime values. Just constructing typed sample objects proves the
  types accept the right shapes; the file won't compile if a type is wrong.
- **Object keys with hyphens must be quoted.** `'zh-TW'` needs quotes (the `-`
  isn't a valid identifier; unquoted JS reads it as subtraction). `en` doesn't.
  Reading it also needs brackets: `row.name['zh-TW']`.
- **Type-only tests pass under `npm test` even when broken!** `types.test.ts`
  uses `import type` + `expectTypeOf`. Both are ERASED before runtime, so
  `vitest run` sees nothing to fail. The "see it fail" step for a type test must
  use **`npm run typecheck`** (tsc), which actually reported
  `Cannot find module './types'`. Rule: type tests → verify with `typecheck`;
  behavior tests (real imports + `expect`) → verify with `npm test`.
  (The plan mislabeled Task 2 step 2 as a `npm test` failure — it isn't.)

- **Reinforced the same gotcha:** deleting `datasets` from `GameConfig` still
  passed `npm test`, but `npm run typecheck` caught it (`TS2353: 'datasets' does
  not exist`). Also caught a stray editor auto-import (`node:string_decoder`) at
  the top of `types.ts` — type files here should have NO imports.
- **Habit:** run BOTH `npm run typecheck` (shape errors) and `npm test`
  (behavior errors). For type files, typecheck is the one that matters; for
  logic files, npm test is. Green `npm test` alone ≠ correct.

**Task 2 complete:** `typecheck` clean + `npm test` 1 passed, committed.

---

## Task 3 — Search logic (`searchRows`)

**2026-06-30**

First real (behavior) function: `searchRows(rows, query)` — case-insensitive
substring match against both `name.en` and `name['zh-TW']`; empty/whitespace
query returns all rows.

### Lessons learned

- **Behavior test = `npm test` really can fail now.** Unlike the type test,
  `search.test.ts` uses `import { searchRows }` (a real runtime value), so a
  missing `./search` genuinely broke both `npm test` and `typecheck`. This is
  the "see it fail first" step working as intended.
- **Error cascades from one root cause.** Missing `search.ts` produced 3 type
  errors (module-not-found + two `implicitly 'any'` on `.map((r) => …)`).
  Creating the file fixed all three — `r` became `Row` once the return type
  was known. Don't chase downstream errors; fix the root.
- **Semicolons optional (ASI).** Project style is no-semicolon; JS auto-inserts
  them. Be consistent; ESLint enforces it. Rare gotcha: a line starting with
  `(`/`[` needs a leading `;`.
- **`typecheck` is whole-project only.** No per-file filter (types are
  interconnected). `-- search` filtering is a Vitest-only feature.
- **`.ts` extension in imports** was accepted by this tsconfig (typecheck clean),
  so `from '../types.ts'` works here — though `from '../types'` is the norm.

**Task 3 complete:** 4 tests pass + typecheck clean, committed.
