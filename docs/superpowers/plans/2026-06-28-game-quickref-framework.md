# Game QuickRef Framework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a config-driven static website framework for looking up/sorting/filtering/comparing game data, with the Elden Ring: Nightreign monster elemental-weakness dataset as the first game, deployed to GitHub Pages.

**Architecture:** A game-agnostic `framework/` layer (pure logic + generic React components driven by a `GameConfig`) plus a `games/` layer holding per-game config + data. The framework never imports from `games/`; adding a game = adding a folder. Pure logic (search/sort/filter/compare) is separated from components so it can be unit-tested in isolation.

**Tech Stack:** React 19 + TypeScript (strict) + Vite, Ant Design (table/tag/UI), react-i18next (i18n), Vitest + React Testing Library + jsdom (tests), GitHub Actions → GitHub Pages.

## Global Constraints

- React 19, TypeScript strict mode (`strict: true`), Vite (already scaffolded).
- Node 22 (`.nvmrc`).
- All code comments, commit messages, and default UI language are **English**; UI toggles to `zh-TW`.
- No `any` (implicit or explicit); no official FromSoftware art assets — text + colored tags only.
- `framework/` code must never import from `games/` (one-way dependency).
- Damage-type columns for v1: `physical, magic, fire, lightning, holy`.
- Enum affinity values + canonical sort order: `weak < normal < resist < immune`.
- Frequent commits: one commit per task minimum, following Conventional Commits (`feat:`, `chore:`, `test:`).

---

## File Structure

```
src/
  framework/
    types.ts                  config/schema + row type definitions
    logic/
      search.ts               searchRows()
      sort.ts                 sortRows()
      filter.ts               filterRows()
      compare.ts              diffRows()
    DataTable.tsx             generic Ant Design table from config
    FilterBar.tsx             generic per-column enum filters
    CompareView.tsx           side-by-side affinity compare
    GameSelector.tsx          pick active game (hidden when only one)
  games/
    nightreign/
      config.ts               GameConfig: "monsters" dataset columns
      data/monsters.ts        monster rows
  i18n/
    index.ts                  i18next init + localStorage persistence
    en.json
    zh-TW.json
  pages/
    ReferencesPage.tsx        data-source credits
  App.tsx                     wires everything together
  components/
    LanguageToggle.tsx        top-right language switch
    VisitorCounter.tsx        analytics / visitor count
.github/workflows/
  ci.yml                      lint + typecheck + test on PR
  deploy.yml                  build + deploy to Pages on push to main
```

---

### Task 1: Project configuration — strict TS, dependencies, Vitest, Pages base path

**Files:**
- Modify: `tsconfig.app.json`
- Modify: `package.json` (scripts + deps)
- Modify: `vite.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/framework/logic/smoke.test.ts` (temporary, removed in this task's last step)

**Interfaces:**
- Consumes: nothing.
- Produces: `npm test` (Vitest, jsdom, RTL matchers) and `npm run typecheck` scripts; strict TS; Vite `base` set for Pages.

- [ ] **Step 1: Install runtime + dev dependencies**

```bash
npm install antd i18next react-i18next i18next-browser-languagedetector
npm install -D vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 2: Enable strict mode and add test types in `tsconfig.app.json`**

Add these compiler options inside `compilerOptions` (keep existing keys):

```jsonc
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "types": ["vite/client", "vitest/globals", "@testing-library/jest-dom"],
```

(Replace the existing `"types": ["vite/client"]` line with the line above.)

- [ ] **Step 3: Add scripts to `package.json`**

In `"scripts"`, add:

```jsonc
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc -b --noEmit"
```

- [ ] **Step 4: Configure Vite for tests + Pages base path**

Replace `vite.config.ts` with:

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base must match the GitHub Pages repo path: https://<user>.github.io/gameQuickRef/
export default defineConfig({
  base: '/gameQuickRef/',
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
```

- [ ] **Step 5: Create test setup file `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 6: Create a temporary smoke test `src/framework/logic/smoke.test.ts`**

```ts
import { describe, it, expect } from 'vitest'

describe('vitest wiring', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 7: Run the smoke test to verify the toolchain**

Run: `npm test`
Expected: PASS, 1 test passed.

- [ ] **Step 8: Run typecheck to verify strict mode compiles the scaffold**

Run: `npm run typecheck`
Expected: exits 0 (no errors). If the Vite-scaffolded `App.tsx`/`main.tsx` produce strict errors, fix them minimally (they are simple template files).

- [ ] **Step 9: Remove the temporary smoke test**

```bash
rm src/framework/logic/smoke.test.ts
```

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: enable strict TS, add Vitest/RTL, set Pages base path"
```

---

### Task 2: Framework schema types (`framework/types.ts`)

**Files:**
- Create: `src/framework/types.ts`
- Test: `src/framework/types.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `type Lang = 'en' | 'zh-TW'`
  - `type LocalizedString = Record<Lang, string>`
  - `type ColumnType = 'text' | 'enum' | 'number' | 'image'`
  - `interface EnumOption { value: string; color: string; labelKey: string }`
  - `interface ColumnDef { key: string; labelKey: string; type: ColumnType; sortable?: boolean; filterable?: boolean; options?: EnumOption[] }`
  - `type Row = { id: string; name: LocalizedString } & Record<string, unknown>`
  - `interface DatasetConfig { id: string; labelKey: string; columns: ColumnDef[]; rows: Row[] }`
  - `interface GameConfig { id: string; name: LocalizedString; datasets: DatasetConfig[] }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expectTypeOf } from 'vitest'
import type { GameConfig, ColumnDef, Row, Lang } from './types'

describe('framework types', () => {
  it('models a valid game config', () => {
    const col: ColumnDef = { key: 'fire', labelKey: 'col.fire', type: 'enum', sortable: true }
    const row: Row = { id: 'x', name: { en: 'X', 'zh-TW': 'X' }, fire: 'weak' }
    const cfg: GameConfig = {
      id: 'g', name: { en: 'G', 'zh-TW': 'G' },
      datasets: [{ id: 'd', labelKey: 'd', columns: [col], rows: [row] }],
    }
    expectTypeOf(cfg.id).toEqualTypeOf<string>()
    expectTypeOf<Lang>().toEqualTypeOf<'en' | 'zh-TW'>()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- types`
Expected: FAIL — cannot find module `./types`.

- [ ] **Step 3: Write `src/framework/types.ts`**

```ts
export type Lang = 'en' | 'zh-TW'

export type LocalizedString = Record<Lang, string>

export type ColumnType = 'text' | 'enum' | 'number' | 'image'

export interface EnumOption {
  value: string
  color: string // Ant Design tag color
  labelKey: string
}

export interface ColumnDef {
  key: string
  labelKey: string
  type: ColumnType
  sortable?: boolean
  filterable?: boolean
  options?: EnumOption[] // required for enum columns
}

export type Row = { id: string; name: LocalizedString } & Record<string, unknown>

export interface DatasetConfig {
  id: string
  labelKey: string
  columns: ColumnDef[]
  rows: Row[]
}

export interface GameConfig {
  id: string
  name: LocalizedString
  datasets: DatasetConfig[]
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- types`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/framework/types.ts src/framework/types.test.ts
git commit -m "feat: add framework config/schema types"
```

---

### Task 3: Search logic (`framework/logic/search.ts`)

**Files:**
- Create: `src/framework/logic/search.ts`
- Test: `src/framework/logic/search.test.ts`

**Interfaces:**
- Consumes: `Row` from `../types`.
- Produces: `searchRows(rows: Row[], query: string): Row[]` — case-insensitive substring match against `name.en` and `name['zh-TW']` (both languages always, regardless of active UI language). Empty/whitespace query returns all rows unchanged.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import { searchRows } from './search'
import type { Row } from '../types'

const rows: Row[] = [
  { id: 'a', name: { en: 'Tricephalos', 'zh-TW': '三相一神' } },
  { id: 'b', name: { en: 'Gladius', 'zh-TW': '裂罅之獸' } },
]

describe('searchRows', () => {
  it('returns all rows for empty query', () => {
    expect(searchRows(rows, '   ')).toHaveLength(2)
  })
  it('matches English name case-insensitively', () => {
    expect(searchRows(rows, 'tri').map((r) => r.id)).toEqual(['a'])
  })
  it('matches Chinese name regardless of active language', () => {
    expect(searchRows(rows, '裂罅').map((r) => r.id)).toEqual(['b'])
  })
  it('returns empty array when nothing matches', () => {
    expect(searchRows(rows, 'zzz')).toEqual([])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- search`
Expected: FAIL — cannot find module `./search`.

- [ ] **Step 3: Write `src/framework/logic/search.ts`**

```ts
import type { Row } from '../types'

export function searchRows(rows: Row[], query: string): Row[] {
  const q = query.trim().toLowerCase()
  if (q === '') return rows
  return rows.filter((row) => {
    const en = row.name.en.toLowerCase()
    const zh = row.name['zh-TW'].toLowerCase()
    return en.includes(q) || zh.includes(q)
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- search`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/logic/search.ts src/framework/logic/search.test.ts
git commit -m "feat: add bilingual search logic"
```

---

### Task 4: Sort logic (`framework/logic/sort.ts`)

**Files:**
- Create: `src/framework/logic/sort.ts`
- Test: `src/framework/logic/sort.test.ts`

**Interfaces:**
- Consumes: `Row`, `ColumnDef` from `../types`.
- Produces: `sortRows(rows: Row[], column: ColumnDef, direction: 'asc' | 'desc', lang: Lang): Row[]` — returns a new sorted array (does not mutate input).
  - `enum`: sort by the index of the row's value within `column.options` (canonical order = declaration order).
  - `text`: for the `name` column sort by `name[lang]` via `localeCompare`; for other text columns sort by the string value.
  - `number`: numeric ascending/descending.
  - `image`: returns rows unchanged (not sortable).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import { sortRows } from './sort'
import type { Row, ColumnDef } from '../types'

const fire: ColumnDef = {
  key: 'fire', labelKey: 'col.fire', type: 'enum',
  options: [
    { value: 'weak', color: 'red', labelKey: 'v.weak' },
    { value: 'normal', color: 'default', labelKey: 'v.normal' },
    { value: 'resist', color: 'blue', labelKey: 'v.resist' },
    { value: 'immune', color: 'purple', labelKey: 'v.immune' },
  ],
}
const nameCol: ColumnDef = { key: 'name', labelKey: 'col.name', type: 'text' }

const rows: Row[] = [
  { id: 'a', name: { en: 'Beta', 'zh-TW': 'B' }, fire: 'resist' },
  { id: 'b', name: { en: 'Alpha', 'zh-TW': 'A' }, fire: 'weak' },
  { id: 'c', name: { en: 'Gamma', 'zh-TW': 'C' }, fire: 'immune' },
]

describe('sortRows', () => {
  it('sorts enum by canonical option order ascending', () => {
    expect(sortRows(rows, fire, 'asc', 'en').map((r) => r.id)).toEqual(['b', 'a', 'c'])
  })
  it('sorts enum descending', () => {
    expect(sortRows(rows, fire, 'desc', 'en').map((r) => r.id)).toEqual(['c', 'a', 'b'])
  })
  it('sorts name column by active language', () => {
    expect(sortRows(rows, nameCol, 'asc', 'en').map((r) => r.id)).toEqual(['b', 'a', 'c'])
  })
  it('does not mutate the input array', () => {
    const copy = [...rows]
    sortRows(rows, fire, 'asc', 'en')
    expect(rows).toEqual(copy)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- sort`
Expected: FAIL — cannot find module `./sort`.

- [ ] **Step 3: Write `src/framework/logic/sort.ts`**

```ts
import type { Row, ColumnDef, Lang } from '../types'

function compareValues(a: Row, b: Row, column: ColumnDef, lang: Lang): number {
  switch (column.type) {
    case 'enum': {
      const order = column.options?.map((o) => o.value) ?? []
      return order.indexOf(String(a[column.key])) - order.indexOf(String(b[column.key]))
    }
    case 'number':
      return Number(a[column.key]) - Number(b[column.key])
    case 'text':
      if (column.key === 'name') return a.name[lang].localeCompare(b.name[lang])
      return String(a[column.key]).localeCompare(String(b[column.key]))
    default:
      return 0 // image: not sortable
  }
}

export function sortRows(
  rows: Row[],
  column: ColumnDef,
  direction: 'asc' | 'desc',
  lang: Lang,
): Row[] {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => compareValues(a, b, column, lang) * factor)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- sort`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/logic/sort.ts src/framework/logic/sort.test.ts
git commit -m "feat: add config-driven sort logic"
```

---

### Task 5: Filter logic (`framework/logic/filter.ts`)

**Files:**
- Create: `src/framework/logic/filter.ts`
- Test: `src/framework/logic/filter.test.ts`

**Interfaces:**
- Consumes: `Row` from `../types`.
- Produces:
  - `type ActiveFilters = Record<string, string[]>` — maps column key → list of allowed enum values.
  - `filterRows(rows: Row[], filters: ActiveFilters): Row[]` — a row passes if, for every column key with a non-empty allowed list, the row's value is in that list (AND across columns, OR within a column). Empty/absent filters return all rows.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import { filterRows, type ActiveFilters } from './filter'
import type { Row } from '../types'

const rows: Row[] = [
  { id: 'a', name: { en: 'A', 'zh-TW': 'A' }, fire: 'weak', holy: 'resist' },
  { id: 'b', name: { en: 'B', 'zh-TW': 'B' }, fire: 'resist', holy: 'weak' },
  { id: 'c', name: { en: 'C', 'zh-TW': 'C' }, fire: 'weak', holy: 'weak' },
]

describe('filterRows', () => {
  it('returns all rows when no filters active', () => {
    expect(filterRows(rows, {})).toHaveLength(3)
  })
  it('filters a single column (OR within column)', () => {
    const f: ActiveFilters = { fire: ['weak'] }
    expect(filterRows(rows, f).map((r) => r.id)).toEqual(['a', 'c'])
  })
  it('combines columns with AND', () => {
    const f: ActiveFilters = { fire: ['weak'], holy: ['weak'] }
    expect(filterRows(rows, f).map((r) => r.id)).toEqual(['c'])
  })
  it('ignores columns with empty allowed lists', () => {
    expect(filterRows(rows, { fire: [] })).toHaveLength(3)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- filter`
Expected: FAIL — cannot find module `./filter`.

- [ ] **Step 3: Write `src/framework/logic/filter.ts`**

```ts
import type { Row } from '../types'

export type ActiveFilters = Record<string, string[]>

export function filterRows(rows: Row[], filters: ActiveFilters): Row[] {
  const active = Object.entries(filters).filter(([, allowed]) => allowed.length > 0)
  if (active.length === 0) return rows
  return rows.filter((row) =>
    active.every(([key, allowed]) => allowed.includes(String(row[key]))),
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- filter`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/logic/filter.ts src/framework/logic/filter.test.ts
git commit -m "feat: add per-column filter logic"
```

---

### Task 6: Compare/diff logic (`framework/logic/compare.ts`)

**Files:**
- Create: `src/framework/logic/compare.ts`
- Test: `src/framework/logic/compare.test.ts`

**Interfaces:**
- Consumes: `Row`, `ColumnDef` from `../types`.
- Produces:
  - `interface CompareRow { column: ColumnDef; values: unknown[]; allSame: boolean }`
  - `diffRows(rows: Row[], columns: ColumnDef[]): CompareRow[]` — one `CompareRow` per column; `values[i]` is `rows[i][column.key]`; `allSame` is true when every selected row shares the same value for that column.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import { diffRows } from './compare'
import type { Row, ColumnDef } from '../types'

const cols: ColumnDef[] = [
  { key: 'fire', labelKey: 'col.fire', type: 'enum' },
  { key: 'holy', labelKey: 'col.holy', type: 'enum' },
]
const rows: Row[] = [
  { id: 'a', name: { en: 'A', 'zh-TW': 'A' }, fire: 'weak', holy: 'resist' },
  { id: 'b', name: { en: 'B', 'zh-TW': 'B' }, fire: 'weak', holy: 'immune' },
]

describe('diffRows', () => {
  it('produces one entry per column with per-row values', () => {
    const result = diffRows(rows, cols)
    expect(result).toHaveLength(2)
    expect(result[0]!.values).toEqual(['weak', 'weak'])
  })
  it('flags columns where all rows agree', () => {
    const result = diffRows(rows, cols)
    expect(result[0]!.allSame).toBe(true)
    expect(result[1]!.allSame).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- compare`
Expected: FAIL — cannot find module `./compare`.

- [ ] **Step 3: Write `src/framework/logic/compare.ts`**

```ts
import type { Row, ColumnDef } from '../types'

export interface CompareRow {
  column: ColumnDef
  values: unknown[]
  allSame: boolean
}

export function diffRows(rows: Row[], columns: ColumnDef[]): CompareRow[] {
  return columns.map((column) => {
    const values = rows.map((row) => row[column.key])
    const allSame = values.every((v) => v === values[0])
    return { column, values, allSame }
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- compare`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/logic/compare.ts src/framework/logic/compare.test.ts
git commit -m "feat: add compare/diff logic"
```

---

### Task 7: i18n setup + locale files

**Files:**
- Create: `src/i18n/en.json`
- Create: `src/i18n/zh-TW.json`
- Create: `src/i18n/index.ts`
- Test: `src/i18n/i18n.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: a configured i18next instance (default export from `src/i18n/index.ts`) with `en` and `zh-TW` resources, English fallback, and localStorage-persisted language detection. Keys used elsewhere: `app.title`, `col.name`, `col.physical`, `col.magic`, `col.fire`, `col.lightning`, `col.holy`, `v.weak`, `v.normal`, `v.resist`, `v.immune`, `search.placeholder`, `compare.title`, `compare.same`, `nav.references`, `references.title`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import i18n from './index'

describe('i18n', () => {
  it('defaults to English and translates a key', () => {
    expect(i18n.t('v.weak')).toBe('Weak')
  })
  it('switches to zh-TW', async () => {
    await i18n.changeLanguage('zh-TW')
    expect(i18n.t('v.weak')).toBe('弱')
    await i18n.changeLanguage('en')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- i18n`
Expected: FAIL — cannot find module `./index`.

- [ ] **Step 3: Create `src/i18n/en.json`**

```json
{
  "app": { "title": "Game QuickRef" },
  "col": { "name": "Name", "physical": "Physical", "magic": "Magic", "fire": "Fire", "lightning": "Lightning", "holy": "Holy" },
  "v": { "weak": "Weak", "normal": "Normal", "resist": "Resist", "immune": "Immune" },
  "search": { "placeholder": "Search monsters..." },
  "compare": { "title": "Compare", "same": "Same" },
  "nav": { "references": "References" },
  "references": { "title": "Data Sources & Credits" }
}
```

- [ ] **Step 4: Create `src/i18n/zh-TW.json`**

```json
{
  "app": { "title": "遊戲速查" },
  "col": { "name": "名稱", "physical": "物理", "magic": "魔力", "fire": "火", "lightning": "雷電", "holy": "神聖" },
  "v": { "weak": "弱", "normal": "普通", "resist": "抗", "immune": "免疫" },
  "search": { "placeholder": "搜尋怪物..." },
  "compare": { "title": "比較", "same": "相同" },
  "nav": { "references": "資料來源" },
  "references": { "title": "資料來源與致謝" }
}
```

- [ ] **Step 5: Create `src/i18n/index.ts`**

```ts
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './en.json'
import zhTW from './zh-TW.json'

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      'zh-TW': { translation: zhTW },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'zh-TW'],
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  })

export default i18n
```

- [ ] **Step 6: Enable JSON module resolution if needed**

If `npm test -- i18n` reports it cannot import the JSON files, add `"resolveJsonModule": true` to `compilerOptions` in `tsconfig.app.json`. (Vite/Vitest resolve JSON at runtime, but this satisfies the typechecker.)

- [ ] **Step 7: Run test to verify it passes**

Run: `npm test -- i18n`
Expected: PASS (2 tests).

- [ ] **Step 8: Commit**

```bash
git add src/i18n tsconfig.app.json
git commit -m "feat: add react-i18next setup with en + zh-TW locales"
```

---

### Task 8: Nightreign config + monster data

**Files:**
- Create: `src/games/nightreign/config.ts`
- Create: `src/games/nightreign/data/monsters.ts`
- Test: `src/games/nightreign/config.test.ts`

**Interfaces:**
- Consumes: `GameConfig`, `DatasetConfig`, `ColumnDef`, `EnumOption`, `Row` from `../../framework/types`.
- Produces: `export const nightreignConfig: GameConfig` with one dataset `monsters` whose columns are `name` (text, sortable) + the 5 enum damage columns (sortable + filterable), each using the shared `affinityOptions`. `export const affinityOptions: EnumOption[]` in canonical order weak→normal→resist→immune.

> **Data note for implementer:** The affinity values below are placeholders to make the framework runnable and tested. Before considering the dataset "real", confirm each monster's affinities against a chosen community source (see References task) and update accordingly. Keep ids stable.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest'
import { nightreignConfig, affinityOptions } from './config'

describe('nightreign config', () => {
  it('exposes a monsters dataset', () => {
    const ds = nightreignConfig.datasets.find((d) => d.id === 'monsters')
    expect(ds).toBeDefined()
  })
  it('has the five damage-type enum columns', () => {
    const ds = nightreignConfig.datasets[0]!
    const keys = ds.columns.map((c) => c.key)
    expect(keys).toEqual(['name', 'physical', 'magic', 'fire', 'lightning', 'holy'])
  })
  it('uses canonical affinity option order', () => {
    expect(affinityOptions.map((o) => o.value)).toEqual(['weak', 'normal', 'resist', 'immune'])
  })
  it('every row value for an enum column is a valid option', () => {
    const ds = nightreignConfig.datasets[0]!
    const valid = new Set(affinityOptions.map((o) => o.value))
    for (const col of ds.columns.filter((c) => c.type === 'enum')) {
      for (const row of ds.rows) expect(valid.has(String(row[col.key]))).toBe(true)
    }
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- nightreign`
Expected: FAIL — cannot find module `./config`.

- [ ] **Step 3: Create `src/games/nightreign/data/monsters.ts`**

```ts
import type { Row } from '../../../framework/types'

// Placeholder affinities — verify against a community source before publishing.
export const monsters: Row[] = [
  { id: 'tricephalos', name: { en: 'Tricephalos', 'zh-TW': '三相一神' }, physical: 'normal', magic: 'weak', fire: 'weak', lightning: 'resist', holy: 'normal' },
  { id: 'gladius', name: { en: 'Gladius, Beast of Night', 'zh-TW': '夜之獸 格拉狄烏斯' }, physical: 'normal', magic: 'normal', fire: 'weak', lightning: 'weak', holy: 'resist' },
  { id: 'adel', name: { en: 'Adel, Baron of Night', 'zh-TW': '夜之男爵 阿德爾' }, physical: 'resist', magic: 'weak', fire: 'normal', lightning: 'normal', holy: 'weak' },
  { id: 'gnoster', name: { en: 'Gnoster, Wisdom of Night', 'zh-TW': '夜之睿智 諾斯特' }, physical: 'normal', magic: 'resist', fire: 'weak', lightning: 'normal', holy: 'normal' },
  { id: 'maris', name: { en: 'Maris, Fathom of Night', 'zh-TW': '夜之深淵 瑪利斯' }, physical: 'normal', magic: 'resist', fire: 'normal', lightning: 'weak', holy: 'normal' },
  { id: 'libra', name: { en: 'Libra, Creature of Night', 'zh-TW': '夜之造物 利布拉' }, physical: 'normal', magic: 'normal', fire: 'resist', lightning: 'normal', holy: 'weak' },
  { id: 'fissure', name: { en: 'Fissure in the Fog', 'zh-TW': '霧中裂罅' }, physical: 'normal', magic: 'weak', fire: 'normal', lightning: 'weak', holy: 'normal' },
  { id: 'nightlord', name: { en: 'Heolstor the Nightlord', 'zh-TW': '夜之王 黑爾斯托' }, physical: 'resist', magic: 'normal', fire: 'normal', lightning: 'normal', holy: 'weak' },
]
```

- [ ] **Step 4: Create `src/games/nightreign/config.ts`**

```ts
import type { GameConfig, ColumnDef, EnumOption } from '../../framework/types'
import { monsters } from './data/monsters'

export const affinityOptions: EnumOption[] = [
  { value: 'weak', color: 'red', labelKey: 'v.weak' },
  { value: 'normal', color: 'default', labelKey: 'v.normal' },
  { value: 'resist', color: 'blue', labelKey: 'v.resist' },
  { value: 'immune', color: 'purple', labelKey: 'v.immune' },
]

const damageColumn = (key: string, labelKey: string): ColumnDef => ({
  key,
  labelKey,
  type: 'enum',
  sortable: true,
  filterable: true,
  options: affinityOptions,
})

export const nightreignConfig: GameConfig = {
  id: 'nightreign',
  name: { en: 'Elden Ring: Nightreign', 'zh-TW': '艾爾登法環：黑夜君臨' },
  datasets: [
    {
      id: 'monsters',
      labelKey: 'app.title',
      columns: [
        { key: 'name', labelKey: 'col.name', type: 'text', sortable: true },
        damageColumn('physical', 'col.physical'),
        damageColumn('magic', 'col.magic'),
        damageColumn('fire', 'col.fire'),
        damageColumn('lightning', 'col.lightning'),
        damageColumn('holy', 'col.holy'),
      ],
      rows: monsters,
    },
  ],
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- nightreign`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/games/nightreign
git commit -m "feat: add nightreign monsters config and dataset"
```

---

### Task 9: DataTable component (search + sort + tags)

**Files:**
- Create: `src/framework/DataTable.tsx`
- Test: `src/framework/DataTable.test.tsx`

**Interfaces:**
- Consumes: `DatasetConfig`, `Row`, `Lang` from `./types`; `searchRows`, `sortRows`, `filterRows`/`ActiveFilters` from `./logic/*`; i18n via `useTranslation`; Ant Design `Table`, `Tag`, `Input`.
- Produces: `export function DataTable(props: { dataset: DatasetConfig; lang: Lang; filters: ActiveFilters; search: string; selectedIds: string[]; onSelectionChange: (ids: string[]) => void }): JSX.Element`. Renders rows after search→filter→(Ant) sort; enum cells render as colored `Tag` with translated label; row names render in the active language; rows are selectable (checkbox) up to 4.

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DataTable } from './DataTable'
import { nightreignConfig } from '../games/nightreign/config'
import '../i18n/index'

const ds = nightreignConfig.datasets[0]!

describe('DataTable', () => {
  it('renders monster names from the dataset', () => {
    render(
      <DataTable dataset={ds} lang="en" filters={{}} search="" selectedIds={[]} onSelectionChange={() => {}} />,
    )
    expect(screen.getByText('Tricephalos')).toBeInTheDocument()
  })
  it('filters rows by the search prop', () => {
    render(
      <DataTable dataset={ds} lang="en" filters={{}} search="gladius" selectedIds={[]} onSelectionChange={() => {}} />,
    )
    expect(screen.getByText(/Gladius/)).toBeInTheDocument()
    expect(screen.queryByText('Tricephalos')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- DataTable`
Expected: FAIL — cannot find module `./DataTable`.

- [ ] **Step 3: Write `src/framework/DataTable.tsx`**

```tsx
import { useMemo } from 'react'
import { Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useTranslation } from 'react-i18next'
import type { DatasetConfig, Row, Lang, ColumnDef } from './types'
import { searchRows } from './logic/search'
import { filterRows, type ActiveFilters } from './logic/filter'

interface DataTableProps {
  dataset: DatasetConfig
  lang: Lang
  filters: ActiveFilters
  search: string
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
}

function renderCell(col: ColumnDef, row: Row, lang: Lang, t: (k: string) => string) {
  if (col.key === 'name') return row.name[lang]
  if (col.type === 'enum') {
    const opt = col.options?.find((o) => o.value === row[col.key])
    if (!opt) return String(row[col.key] ?? '')
    return <Tag color={opt.color}>{t(opt.labelKey)}</Tag>
  }
  return String(row[col.key] ?? '')
}

export function DataTable({ dataset, lang, filters, search, selectedIds, onSelectionChange }: DataTableProps) {
  const { t } = useTranslation()

  const data = useMemo(
    () => filterRows(searchRows(dataset.rows, search), filters),
    [dataset.rows, search, filters],
  )

  const columns: ColumnsType<Row> = dataset.columns.map((col) => ({
    title: t(col.labelKey),
    dataIndex: col.key,
    key: col.key,
    sorter: col.sortable
      ? (a: Row, b: Row) => {
          if (col.type === 'enum') {
            const order = col.options?.map((o) => o.value) ?? []
            return order.indexOf(String(a[col.key])) - order.indexOf(String(b[col.key]))
          }
          if (col.key === 'name') return a.name[lang].localeCompare(b.name[lang])
          return String(a[col.key]).localeCompare(String(b[col.key]))
        }
      : undefined,
    render: (_: unknown, row: Row) => renderCell(col, row, lang, t),
  }))

  return (
    <Table<Row>
      rowKey="id"
      dataSource={data}
      columns={columns}
      pagination={false}
      rowSelection={{
        selectedRowKeys: selectedIds,
        onChange: (keys) => onSelectionChange(keys.map(String)),
        getCheckboxProps: (row) => ({
          disabled: selectedIds.length >= 4 && !selectedIds.includes(row.id),
        }),
      }}
    />
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- DataTable`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/DataTable.tsx src/framework/DataTable.test.tsx
git commit -m "feat: add config-driven DataTable with search, sort, tags"
```

---

### Task 10: FilterBar component

**Files:**
- Create: `src/framework/FilterBar.tsx`
- Test: `src/framework/FilterBar.test.tsx`

**Interfaces:**
- Consumes: `DatasetConfig`, `ColumnDef` from `./types`; `ActiveFilters` from `./logic/filter`; Ant Design `Select`, `Space`; `useTranslation`.
- Produces: `export function FilterBar(props: { dataset: DatasetConfig; filters: ActiveFilters; onChange: (filters: ActiveFilters) => void }): JSX.Element`. Renders one multi-select per `filterable` enum column; options are the column's enum options (translated labels); changing a select calls `onChange` with the updated `ActiveFilters`.

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FilterBar } from './FilterBar'
import { nightreignConfig } from '../games/nightreign/config'
import '../i18n/index'

const ds = nightreignConfig.datasets[0]!

describe('FilterBar', () => {
  it('renders a filter control per filterable column', () => {
    render(<FilterBar dataset={ds} filters={{}} onChange={vi.fn()} />)
    // 5 damage columns are filterable -> 5 comboboxes
    expect(screen.getAllByRole('combobox')).toHaveLength(5)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- FilterBar`
Expected: FAIL — cannot find module `./FilterBar`.

- [ ] **Step 3: Write `src/framework/FilterBar.tsx`**

```tsx
import { Select, Space } from 'antd'
import { useTranslation } from 'react-i18next'
import type { DatasetConfig } from './types'
import type { ActiveFilters } from './logic/filter'

interface FilterBarProps {
  dataset: DatasetConfig
  filters: ActiveFilters
  onChange: (filters: ActiveFilters) => void
}

export function FilterBar({ dataset, filters, onChange }: FilterBarProps) {
  const { t } = useTranslation()
  const filterable = dataset.columns.filter((c) => c.filterable && c.type === 'enum')

  return (
    <Space wrap style={{ marginBottom: 16 }}>
      {filterable.map((col) => (
        <Select
          key={col.key}
          mode="multiple"
          allowClear
          style={{ minWidth: 160 }}
          placeholder={t(col.labelKey)}
          value={filters[col.key] ?? []}
          options={(col.options ?? []).map((o) => ({ value: o.value, label: t(o.labelKey) }))}
          onChange={(values: string[]) => onChange({ ...filters, [col.key]: values })}
        />
      ))}
    </Space>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- FilterBar`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/framework/FilterBar.tsx src/framework/FilterBar.test.tsx
git commit -m "feat: add config-driven FilterBar"
```

---

### Task 11: CompareView component

**Files:**
- Create: `src/framework/CompareView.tsx`
- Test: `src/framework/CompareView.test.tsx`

**Interfaces:**
- Consumes: `DatasetConfig`, `Row`, `Lang` from `./types`; `diffRows` from `./logic/compare`; Ant Design `Table`/`Tag`; `useTranslation`.
- Produces: `export function CompareView(props: { dataset: DatasetConfig; rows: Row[]; lang: Lang }): JSX.Element | null`. Returns `null` when fewer than 2 rows. Otherwise renders a transposed comparison: one row per column, one value cell per selected monster (enum values as colored translated tags); columns where all selected rows agree are visually marked (e.g. label includes `compare.same`).

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CompareView } from './CompareView'
import { nightreignConfig } from '../games/nightreign/config'
import '../i18n/index'

const ds = nightreignConfig.datasets[0]!
const two = ds.rows.slice(0, 2)

describe('CompareView', () => {
  it('returns null for fewer than two rows', () => {
    const { container } = render(<CompareView dataset={ds} rows={ds.rows.slice(0, 1)} lang="en" />)
    expect(container).toBeEmptyDOMElement()
  })
  it('shows selected monster names as column headers', () => {
    render(<CompareView dataset={ds} rows={two} lang="en" />)
    expect(screen.getByText(two[0]!.name.en)).toBeInTheDocument()
    expect(screen.getByText(two[1]!.name.en)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- CompareView`
Expected: FAIL — cannot find module `./CompareView`.

- [ ] **Step 3: Write `src/framework/CompareView.tsx`**

```tsx
import { Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useTranslation } from 'react-i18next'
import type { DatasetConfig, Row, Lang } from './types'
import { diffRows, type CompareRow } from './logic/compare'

interface CompareViewProps {
  dataset: DatasetConfig
  rows: Row[]
  lang: Lang
}

export function CompareView({ dataset, rows, lang }: CompareViewProps) {
  const { t } = useTranslation()
  if (rows.length < 2) return null

  // Compare only the non-name columns (affinities).
  const cols = dataset.columns.filter((c) => c.key !== 'name')
  const diff = diffRows(rows, cols)

  const renderValue = (colKey: string, value: unknown) => {
    const col = cols.find((c) => c.key === colKey)
    const opt = col?.options?.find((o) => o.value === value)
    return opt ? <Tag color={opt.color}>{t(opt.labelKey)}</Tag> : String(value ?? '')
  }

  const columns: ColumnsType<CompareRow> = [
    {
      title: t('compare.title'),
      key: 'attr',
      render: (_: unknown, r: CompareRow) =>
        r.allSame ? `${t(r.column.labelKey)} (${t('compare.same')})` : t(r.column.labelKey),
    },
    ...rows.map((row, i) => ({
      title: row.name[lang],
      key: row.id,
      render: (_: unknown, r: CompareRow) => renderValue(r.column.key, r.values[i]),
    })),
  ]

  return <Table<CompareRow> rowKey={(r) => r.column.key} dataSource={diff} columns={columns} pagination={false} />
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- CompareView`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/framework/CompareView.tsx src/framework/CompareView.test.tsx
git commit -m "feat: add side-by-side CompareView"
```

---

### Task 12: LanguageToggle + GameSelector

**Files:**
- Create: `src/components/LanguageToggle.tsx`
- Create: `src/framework/GameSelector.tsx`
- Test: `src/components/LanguageToggle.test.tsx`

**Interfaces:**
- Consumes: `GameConfig`, `Lang` from framework types; `useTranslation`/i18n; Ant Design `Segmented`/`Select`.
- Produces:
  - `export function LanguageToggle(): JSX.Element` — switches i18n language between `en`/`zh-TW`; persisted by the detector's localStorage cache.
  - `export function GameSelector(props: { games: GameConfig[]; activeId: string; onChange: (id: string) => void }): JSX.Element | null` — returns `null` when `games.length < 2`; otherwise a `Select` of game names.

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageToggle } from './LanguageToggle'
import i18n from '../i18n/index'

describe('LanguageToggle', () => {
  it('switches the active language on click', async () => {
    render(<LanguageToggle />)
    await userEvent.click(screen.getByText('中文'))
    expect(i18n.language).toBe('zh-TW')
    await userEvent.click(screen.getByText('EN'))
    expect(i18n.language).toBe('en')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- LanguageToggle`
Expected: FAIL — cannot find module `./LanguageToggle`.

- [ ] **Step 3: Write `src/components/LanguageToggle.tsx`**

```tsx
import { Segmented } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Lang } from '../framework/types'

export function LanguageToggle() {
  const { i18n } = useTranslation()
  const value: Lang = i18n.language === 'zh-TW' ? 'zh-TW' : 'en'
  return (
    <Segmented<Lang>
      value={value}
      onChange={(v) => void i18n.changeLanguage(v)}
      options={[
        { label: 'EN', value: 'en' },
        { label: '中文', value: 'zh-TW' },
      ]}
    />
  )
}
```

- [ ] **Step 4: Write `src/framework/GameSelector.tsx`**

```tsx
import { Select } from 'antd'
import { useTranslation } from 'react-i18next'
import type { GameConfig, Lang } from './types'

interface GameSelectorProps {
  games: GameConfig[]
  activeId: string
  onChange: (id: string) => void
}

export function GameSelector({ games, activeId, onChange }: GameSelectorProps) {
  const { i18n } = useTranslation()
  if (games.length < 2) return null
  const lang: Lang = i18n.language === 'zh-TW' ? 'zh-TW' : 'en'
  return (
    <Select
      value={activeId}
      onChange={onChange}
      options={games.map((g) => ({ value: g.id, label: g.name[lang] }))}
      style={{ minWidth: 200 }}
    />
  )
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- LanguageToggle`
Expected: PASS (1 test).

- [ ] **Step 6: Commit**

```bash
git add src/components/LanguageToggle.tsx src/components/LanguageToggle.test.tsx src/framework/GameSelector.tsx
git commit -m "feat: add language toggle and game selector"
```

---

### Task 13: References page + visitor counter

**Files:**
- Create: `src/pages/ReferencesPage.tsx`
- Create: `src/components/VisitorCounter.tsx`
- Test: `src/pages/ReferencesPage.test.tsx`

**Interfaces:**
- Consumes: `useTranslation`; Ant Design `Typography`, `List`.
- Produces:
  - `export function ReferencesPage(): JSX.Element` — lists every data source with name + URL credit.
  - `export function VisitorCounter(): JSX.Element` — renders a visitor count via a free no-cookie service (vercount). Cloudflare Web Analytics (the spec's preferred option) is added as a `<script>` in `index.html` at the deploy task; this component shows the human-visible count.

> **Implementer:** replace the placeholder source entries with the actual community sources you used to fill `monsters.ts`.

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ReferencesPage } from './ReferencesPage'
import '../i18n/index'

describe('ReferencesPage', () => {
  it('renders the references heading and at least one source', () => {
    render(<ReferencesPage />)
    expect(screen.getByText('Data Sources & Credits')).toBeInTheDocument()
    expect(screen.getAllByRole('link').length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- ReferencesPage`
Expected: FAIL — cannot find module `./ReferencesPage`.

- [ ] **Step 3: Write `src/pages/ReferencesPage.tsx`**

```tsx
import { Typography, List } from 'antd'
import { useTranslation } from 'react-i18next'

const { Title, Paragraph } = Typography

interface Source {
  label: string
  url: string
}

// Replace with the actual sources used to compile the affinity data.
const sources: Source[] = [
  { label: 'Elden Ring: Nightreign Wiki (Fextralife)', url: 'https://eldenring.wiki.fextralife.com/Nightreign' },
  { label: 'Community-compiled affinity spreadsheet', url: 'https://example.com/nightreign-affinities' },
]

export function ReferencesPage() {
  const { t } = useTranslation()
  return (
    <Typography>
      <Title level={2}>{t('references.title')}</Title>
      <Paragraph>
        Affinity data is compiled from community sources, credited below. No official FromSoftware
        art assets are used.
      </Paragraph>
      <List
        dataSource={sources}
        renderItem={(s) => (
          <List.Item>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.label}
            </a>
          </List.Item>
        )}
      />
    </Typography>
  )
}
```

- [ ] **Step 4: Write `src/components/VisitorCounter.tsx`**

```tsx
import { useEffect } from 'react'

// vercount: free, no-cookie visitor counter. The script populates the spans by id.
export function VisitorCounter() {
  useEffect(() => {
    const script = document.createElement('script')
    script.defer = true
    script.src = 'https://cn.vercount.one/js'
    document.body.appendChild(script)
    return () => {
      document.body.removeChild(script)
    }
  }, [])
  return (
    <span style={{ fontSize: 12, opacity: 0.7 }}>
      Views: <span id="vercount_value_page_pv">-</span>
    </span>
  )
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- ReferencesPage`
Expected: PASS (1 test).

- [ ] **Step 6: Commit**

```bash
git add src/pages/ReferencesPage.tsx src/components/VisitorCounter.tsx src/pages/ReferencesPage.test.tsx
git commit -m "feat: add references page and visitor counter"
```

---

### Task 14: App wiring (layout + state)

**Files:**
- Modify: `src/main.tsx`
- Modify: `src/App.tsx`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: everything above — `nightreignConfig`, `DataTable`, `FilterBar`, `CompareView`, `GameSelector`, `LanguageToggle`, `VisitorCounter`, `ReferencesPage`, i18n instance, `ActiveFilters`.
- Produces: `export default function App(): JSX.Element` — top bar (title, `GameSelector`, `LanguageToggle`), a simple two-view switch (table view vs references view), search input, `FilterBar`, `DataTable` (selection state), and `CompareView` for selected rows. `main.tsx` imports `./i18n/index` and `antd/dist/reset.css`.

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the app title and the monster table', () => {
    render(<App />)
    expect(screen.getByText('Game QuickRef')).toBeInTheDocument()
    expect(screen.getByText('Tricephalos')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- App`
Expected: FAIL (current scaffold App has no such content / imports).

- [ ] **Step 3: Update `src/main.tsx`**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'antd/dist/reset.css'
import './i18n/index'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 4: Replace `src/App.tsx`**

```tsx
import { useMemo, useState } from 'react'
import { Layout, Input, Space, Button, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Lang } from './framework/types'
import { DataTable } from './framework/DataTable'
import { FilterBar } from './framework/FilterBar'
import { CompareView } from './framework/CompareView'
import { GameSelector } from './framework/GameSelector'
import { LanguageToggle } from './components/LanguageToggle'
import { VisitorCounter } from './components/VisitorCounter'
import { ReferencesPage } from './pages/ReferencesPage'
import type { ActiveFilters } from './framework/logic/filter'
import { nightreignConfig } from './games/nightreign/config'

const { Header, Content, Footer } = Layout
const games = [nightreignConfig]

export default function App() {
  const { t, i18n } = useTranslation()
  const lang: Lang = i18n.language === 'zh-TW' ? 'zh-TW' : 'en'

  const [activeGameId, setActiveGameId] = useState(games[0]!.id)
  const [view, setView] = useState<'table' | 'references'>('table')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<ActiveFilters>({})
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const game = games.find((g) => g.id === activeGameId) ?? games[0]!
  const dataset = game.datasets[0]!
  const selectedRows = useMemo(
    () => dataset.rows.filter((r) => selectedIds.includes(r.id)),
    [dataset.rows, selectedIds],
  )

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
          {t('app.title')}
        </Typography.Title>
        <Space>
          <GameSelector games={games} activeId={activeGameId} onChange={setActiveGameId} />
          <Button type="text" style={{ color: '#fff' }} onClick={() => setView(view === 'table' ? 'references' : 'table')}>
            {view === 'table' ? t('nav.references') : t('app.title')}
          </Button>
          <LanguageToggle />
        </Space>
      </Header>
      <Content style={{ padding: 24 }}>
        {view === 'references' ? (
          <ReferencesPage />
        ) : (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Input.Search
              placeholder={t('search.placeholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
              style={{ maxWidth: 360 }}
            />
            <FilterBar dataset={dataset} filters={filters} onChange={setFilters} />
            <DataTable
              dataset={dataset}
              lang={lang}
              filters={filters}
              search={search}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
            />
            <CompareView dataset={dataset} rows={selectedRows} lang={lang} />
          </Space>
        )}
      </Content>
      <Footer style={{ textAlign: 'center' }}>
        <VisitorCounter />
      </Footer>
    </Layout>
  )
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- App`
Expected: PASS (1 test).

- [ ] **Step 6: Run the full test suite + typecheck + lint**

Run: `npm test && npm run typecheck && npm run lint`
Expected: all pass. Fix any lint/type errors (e.g. unused imports) before committing.

- [ ] **Step 7: Manual smoke check**

Run: `npm run dev`, open the local URL. Verify: table renders, search filters, column sort works, filters narrow rows, selecting 2–4 monsters shows the compare table, language toggle switches UI + names, references view loads. Stop the dev server.

- [ ] **Step 8: Commit**

```bash
git add src/App.tsx src/main.tsx src/App.test.tsx
git commit -m "feat: wire app layout, search, filter, compare, i18n"
```

---

### Task 15: GitHub Actions CI (lint + typecheck + test on PR)

**Files:**
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: `npm run lint`, `npm run typecheck`, `npm test` scripts.
- Produces: a PR gate workflow.

- [ ] **Step 1: Create `.github/workflows/ci.yml`**

```yaml
name: CI
on:
  pull_request:
    branches: [main]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
```

- [ ] **Step 2: Validate YAML locally**

Run: `node -e "require('fs').readFileSync('.github/workflows/ci.yml','utf8')"` (sanity read) and visually confirm indentation.
Expected: no error.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add lint/typecheck/test workflow for PRs"
```

---

### Task 16: GitHub Actions deploy to Pages (on push to main)

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `index.html` (Cloudflare Web Analytics snippet placeholder)

**Interfaces:**
- Consumes: `npm run build` (produces `dist/`); Vite `base: '/gameQuickRef/'` from Task 1.
- Produces: auto-deploy to GitHub Pages on push to `main`.

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

```yaml
name: Deploy
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Add Cloudflare Web Analytics placeholder to `index.html`**

Inside `<head>` of `index.html`, add (replace `TOKEN` with the real beacon token when the Cloudflare site is set up):

```html
    <!-- Cloudflare Web Analytics (no-cookie). Replace data-cf-beacon token before go-live. -->
    <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "TOKEN"}'></script>
```

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy.yml index.html
git commit -m "ci: add GitHub Pages deploy workflow + analytics beacon"
```

- [ ] **Step 4: Post-merge manual repo settings (document, do not script)**

In GitHub repo settings → Pages → Source = "GitHub Actions". After first push to `main`, confirm the site loads at `https://<user>.github.io/gameQuickRef/`. (This step is a checklist item for the human, not an automated step.)

---

### Task 17: Polished English README

**Files:**
- Modify: `README.md` (replace the Vite template content)

**Interfaces:**
- Consumes: the finished app.
- Produces: portfolio-quality README.

- [ ] **Step 1: Replace `README.md`**

```markdown
# Game QuickRef

A config-driven static site for looking up, sorting, filtering, and comparing game data.
First dataset: **Elden Ring: Nightreign** monster elemental weaknesses. Bilingual (English / 繁體中文).

**Live demo:** https://<user>.github.io/gameQuickRef/

![screenshot](docs/screenshot.png)

## Features
- Bilingual UI + data (English / Traditional Chinese), persisted language choice
- Search by monster name (matches both languages)
- Sort and per-column filter on elemental affinities
- Compare 2–4 monsters side by side
- Colored affinity tags (weak / normal / resist / immune)

## Tech stack
React 19 · TypeScript (strict) · Vite · Ant Design · react-i18next · Vitest + React Testing Library · GitHub Actions → GitHub Pages

## Architecture
A game-agnostic `src/framework/` (pure logic + generic components driven by a `GameConfig`) plus `src/games/<game>/` holding per-game config + data. The framework never imports from `games/`.

### Adding a new game
1. Create `src/games/<your-game>/config.ts` exporting a `GameConfig`.
2. Add its rows under `src/games/<your-game>/data/`.
3. Register it in the `games` array in `src/App.tsx`. No framework changes needed.

## Local development
```bash
nvm use            # Node 22
npm install
npm run dev        # start dev server
npm test           # run unit tests
npm run typecheck  # strict TS check
npm run lint       # eslint
npm run build      # production build
```

## Data sources
Affinity data is community-compiled; see the in-app References page for credits. No official FromSoftware art assets are used.
```

- [ ] **Step 2: Add a screenshot**

Capture a screenshot of the running app and save it to `docs/screenshot.png` (referenced by the README).

- [ ] **Step 3: Commit**

```bash
git add README.md docs/screenshot.png
git commit -m "docs: add polished English README with demo + architecture"
```

---

## Self-Review

**Spec coverage:**
- §2 in-scope features: search (T3/T9), sort (T4/T9), filter (T5/T10), compare (T6/T11), bilingual UI+data (T7/T12/T14), visitor counter (T13), CI lint+typecheck+test (T15), References page (T13), unit tests (T2–T13), TS strict (T1), README (T17) — all covered.
- §3 architecture (framework vs games, config-driven, game switching) — T2, T8, T12, T14.
- §4 data model (ColumnDef/DatasetConfig/GameConfig/Row) — T2; nightreign instance — T8.
- §5 features table — T9–T14.
- §6 i18n (UI strings, data names, enum labels, persisted toggle) — T7, T12.
- §7 CI/CD — T15, T16.
- §8 sourcing/copyright (References page, no art assets) — T13.
- §10/§11 deferred items — intentionally not implemented; analytics decision resolved to Cloudflare (T16) with vercount counter (T13); damage-type columns resolved to the 5 standard types (T8).

**Placeholder scan:** Data affinities in T8 and sources in T13 are explicitly flagged as values to verify against a real source — these are data-accuracy follow-ups, not code placeholders; all code steps contain complete, runnable code. The Cloudflare beacon `TOKEN` and Pages `<user>` are deployment secrets/identifiers the human supplies at go-live.

**Type consistency:** `Row`, `ColumnDef`, `DatasetConfig`, `GameConfig`, `Lang`, `EnumOption` defined in T2 and used consistently. `ActiveFilters` defined in T5, consumed by T9/T10/T14. `CompareRow` defined in T6, consumed by T11. `searchRows`/`sortRows`/`filterRows`/`diffRows` signatures match across producer and consumer tasks. `affinityOptions`/`nightreignConfig` from T8 used by all component tests and T14.
```
