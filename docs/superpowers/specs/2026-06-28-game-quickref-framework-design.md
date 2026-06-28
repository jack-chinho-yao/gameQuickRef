# Game QuickRef Framework — Design Spec

- **Date**: 2026-06-28
- **Status**: Approved (brainstorm), pending implementation plan
- **Author**: jack.yao

## 1. Goal / One-liner

A config-driven static website **framework** for looking up, sorting, filtering, and
comparing game data. First dataset: **Elden Ring: Nightreign monster elemental
weaknesses**. Bilingual (Traditional Chinese / English). Deployed free on GitHub Pages.

The repo is reusable: adding a new game later = adding a new folder under `games/`,
with **no changes to the shared `framework/` code**.

## 2. Scope

### In scope (v1)
- One game (Nightreign), one dataset category (**monsters**).
- Each monster: name (bilingual) + elemental affinity per damage type, expressed as a
  **categorical value** (weak / normal / resist / immune) shown as colored tags.
- Features: search, sort, filter, compare, bilingual UI + data, visitor counter.
- CI/CD via GitHub Actions (lint + typecheck + **tests** on PR, build + deploy on push).
- A References page crediting all data sources.
- **Unit tests** (Vitest + React Testing Library) covering the framework's pure logic.
- **TypeScript strict mode** on.
- **Polished English README** with live demo link + screenshots.

### Out of scope (v1, may come later)
- Numeric resistance values (framework will support upgrading a column from `enum` to
  `number` later; data layer is designed for it).
- Additional categories (weapons, relics, characters) — framework supports multiple
  datasets per game, but v1 only fills monsters.
- Self-datamining pipeline — v1 uses community-compiled data.
- Official FromSoftware art assets (icons/screenshots) — avoided for copyright safety.

## 3. Architecture

### Decision: Config-driven (option A), built at Nightreign-first pace (option C)
The data layer is config-driven from day one (the real "framework" value), but only the
Nightreign monster dataset is implemented in v1. The second game is what proves the
framework — not premature abstraction.

### Tech stack
| Concern | Choice | Why |
|---------|--------|-----|
| Framework | React 19 + TypeScript (strict) + Vite | Mature, matches reference project, good to learn |
| Testing | Vitest + React Testing Library | Test framework pure logic; strong NA hiring signal |
| UI library | Ant Design | Table/sort/filter/tag components ready-made |
| i18n | react-i18next | Standard JS i18n approach |
| Hosting | GitHub Pages | Free, static is sufficient |
| Deploy | GitHub Actions (Pages) | Auto-deploy; supersedes manual gh-pages |
| Analytics | Cloudflare Web Analytics (preferred) or vercount | Free, no cookie |

### Folder structure
```
src/
  framework/            ← game-agnostic, reusable (the framework itself)
    DataTable.tsx         generic table, renders from config
    FilterBar.tsx         generic filter controls
    CompareView.tsx       generic side-by-side compare
    GameSelector.tsx      pick which game to view
    types.ts              config/schema type definitions
  games/
    nightreign/
      config.ts           describes the "monsters" dataset (columns)
      data/monsters.ts     actual monster rows
  i18n/
    en.json  zh-TW.json   UI string translations
  App.tsx
```
Adding a new game = new folder under `games/` (config + data). `framework/` untouched.

### Game switching
One repo. A `GameSelector` in the UI loads the chosen game's config + data. v1 has only
Nightreign, so the selector is effectively hidden until a second game is added.

## 4. Data model

### Column definition (the heart of the framework)
Each column declares its type, whether it sorts/filters, and how to display it:
```ts
type ColumnType = 'text' | 'enum' | 'number' | 'image';

interface ColumnDef {
  key: string;
  labelKey: string;        // i18n key for the header
  type: ColumnType;
  sortable?: boolean;
  filterable?: boolean;
  options?: EnumOption[];   // for enum columns
}

interface EnumOption {
  value: string;            // 'weak' | 'normal' | 'resist' | 'immune'
  color: string;            // Ant Design tag color
  labelKey: string;         // i18n key for the tag label
}
```

### Dataset config (per game category)
```ts
interface DatasetConfig {
  id: string;               // 'monsters'
  labelKey: string;
  columns: ColumnDef[];
  rows: Record<string, unknown>[];
}

interface GameConfig {
  id: string;               // 'nightreign'
  name: { 'zh-TW': string; en: string };
  datasets: DatasetConfig[];
}
```

### A monster row (v1)
```ts
{
  id: 'tricephalos',
  name: { 'zh-TW': '三相一神', en: 'Tricephalos' },
  physical: 'normal',
  magic:    'weak',
  fire:     'weak',
  lightning:'resist',
  holy:     'normal',
  // status columns (bleed/frost/poison...) can be added later as more enum columns
}
```
Names carry both languages. Affinities are categorical enum values. Status-effect columns
are deferred but are just additional enum columns when wanted.

## 5. Features

| Feature | Behavior |
|---------|----------|
| Search | Search box; matches monster name in both languages |
| Sort | Click column header to sort |
| Filter | e.g. "show all monsters weak to fire" via per-column filter |
| Compare | Select 2–4 monsters, show side-by-side affinity comparison |
| Bilingual | Language toggle (top-right) switches both UI strings and data names |

## 6. i18n

- **UI strings** (headers, buttons, tag labels like 弱/抗): live in `i18n/en.json` and
  `i18n/zh-TW.json`, referenced by `labelKey`.
- **Data names**: each row carries `{ 'zh-TW', en }`; the active language picks the field.
- **Enum tag labels**: resolved via `EnumOption.labelKey` against the locale files.
- Language toggle persists choice (localStorage).

## 7. CI/CD (GitHub Actions)

| Trigger | Job | Purpose |
|---------|-----|---------|
| Pull request | `npm run lint` + `tsc` typecheck + `npm test` | Gate bad code before merge |
| Push to `main` | `npm run build` → deploy to GitHub Pages | Auto-publish |

Pipeline is YAML in `.github/workflows/`, version-controlled. Replaces manual
`npm run deploy`.

## 7b. Testing, quality & presentation

- **Unit tests (Vitest + React Testing Library):** focus on the framework's pure logic —
  sorting, filtering, search matching, and compare diffing. These are pure functions, the
  easiest and highest-value things to test. Component smoke tests for DataTable rendering
  from a config.
- **TypeScript strict mode:** `strict: true` in tsconfig; no implicit `any`.
- **English README:** project summary, live demo link, screenshots/GIF, "how to add a new
  game" snippet, tech stack, local dev steps. This is the portfolio front door.
- All code comments, commit messages, and the default UI language are **English** (the UI
  still toggles to zh-TW).

## 8. Data sourcing & copyright

- v1 fills affinity data from **community-compiled sources**.
- A **References page** lists every source with credit (following the reference project).
- Avoid official FromSoftware art assets; v1 uses text + colored tags only.
- Raw factual numbers are generally free to use; translated text / curated compilations
  deserve credit and, for heavy reuse, a heads-up to the author.

## 9. Learning goals (for the implementer)

This repo doubles as a practice project. Implementation will proceed step-by-step with
explanations, using Java/Spring analogies and tables where helpful. Topics to learn along
the way: config-driven component design, react-i18next, Ant Design tables, and a GitHub
Actions CI/CD pipeline.

## 10. Future enhancements (NOT in v1 — deferred to keep v1 focused)

These are good NA-market signals to add later, once v1 ships:
- Accessibility (a11y): keyboard navigation, semantic HTML, ARIA on the table.
- Mobile responsive layout polish for the data table.
- Lighthouse performance score + README badge.
- Architecture Decision Records (ADRs) documenting the config-driven choice.
- E2E tests (Playwright).
- Numeric affinity values (upgrade enum columns to `number`).
- Additional datasets (weapons, relics, characters) and additional games.
- Optional cloud-hosting practice: redeploy the same static site to AWS S3+CloudFront or
  Azure Static Web Apps (separate learning track; not required).

## 11. Open questions / to confirm later

- Visitor analytics: Cloudflare Web Analytics vs vercount (decide before deploy).
- Exact list of damage-type columns for Nightreign (confirm against a chosen source).
