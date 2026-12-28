# zero-build-ts-api

A zero-build, zero-runtime-dependency HTTP micro-API running **native TypeScript directly in Node.js** (`node src/main.ts`) via stable type stripping and `erasableSyntaxOnly` — plus a reproducible `before-vs-after` lab proving the 4 TypeScript features Node.js refuses to run.

- **Medium article:** *Stop Installing Build Tools for Node.js: Native TypeScript Works — If You Give Up These 4 Features* (`@rogeriol`) — see `ARTICLE.md`
- **Author:** [github.com/rogeriolaa](https://github.com/rogeriolaa)

## Run it (Node.js 22.18+ / 24 LTS / 26 LTS)

No bundler, no `tsx`, no `ts-node`, no `npm install` needed to run the API, tests, or syntax-trap proof:

```bash
npm start            # node src/main.ts
npm run dev          # node --watch src/main.ts
npm test             # node --test test/*.test.ts
npm run verify:before # proves all 4 before/ files fail & all 4 after/ files pass
```

Type-checking stays separate (Node.js strips types without checking them). Install dev dependencies once (`typescript ^5.8.0` + `@types/node`) and run:

```bash
npm install
npm run typecheck    # tsc -p tsconfig.json --noEmit
```

## The 4 TypeScript features you give up

Node.js type stripping replaces inline type annotations with whitespace of the exact same width — zero code generation, zero source maps. Anything that emits runtime JavaScript fails immediately:

| Feature | Why Node.js rejects it | Erasable replacement |
| :--- | :--- | :--- |
| `enum` | Emits a runtime JS object | `as const` object + derived union type |
| Parameter properties | Emits `this.x = x` assignments | Explicit class field + constructor assignment |
| Runtime `namespace` | Emits an IIFE wrapper | Standard ES module exports |
| Decorators | Requires syntax transform (Stage 3) | Explicit higher-order function wrappers |

## Project structure

```text
zero-build-ts-api/
  src/
    main.ts                 # entry point: node src/main.ts
    app.ts                  # node:http micro-API (CRUD + health)
    router.ts               # JSON helpers + withTiming() HOF wrapper
    store.ts                # in-memory TaskStore (explicit fields)
    types.ts                # as const TaskStatus + pure interfaces
  test/
    api.test.ts             # node:test integration suite
  before-vs-after/
    before/                 # 4 files that intentionally fail under Node.js
    after/                  # 4 erasable replacements that run natively
    verify-failures.ts      # reproducible proof script (npm run verify:before)
  ARTICLE.md
  package.json
  tsconfig.json
  README.md
```
