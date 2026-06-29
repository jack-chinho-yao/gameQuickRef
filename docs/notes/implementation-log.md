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
