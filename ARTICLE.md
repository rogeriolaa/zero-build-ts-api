# Stop Installing Build Tools for Node.js: Native TypeScript Works — If You Give Up These 4 Features

### Node.js type stripping is stable, unflagged, and zero-config. You can delete `tsx`, `ts-node`, and half your build pipeline — as long as you stop writing the four TypeScript features that were never just types.

Every time someone spins up a 200-line Node.js script or internal micro-API in TypeScript, the ritual is identical: install `tsx` or `ts-node`, wire up `tsup` or `esbuild`, configure source maps so stack traces stop lying to you, and debug why ESM imports broke in CI.

That whole ceremony is now optional.

Type stripping has been enabled by default in Node.js since **22.18** and **23.6**, marked **stable** in **24.12** and **25.2**, and in **Node.js 26 LTS** Microsoft's/Node's direction became unmistakable: Node even *removed* `--experimental-transform-types`. The runtime is not going to become a full TypeScript compiler. It strips types and runs the JavaScript that's left.

And here is the catch most blog posts bury at the bottom: **if your codebase uses four specific TypeScript features, `node src/main.ts` will crash before executing line one.**

The companion repo is here: https://github.com/rogeriolaa/zero-build-ts-api — clone it and run `npm run verify:before`. It executes four tiny `before/` files directly with `node` and watches all four fail, then executes their four `after/` replacements natively with zero dependencies. Then run `npm test` and `npm start` to see a full HTTP micro-API running straight from `.ts` files with `node src/main.ts`.

---

## How Node.js actually runs `.ts` files (and why you don't need source maps)

When you run `node src/main.ts`, Node.js does **not** transpile TypeScript, does **not** type-check your code, and completely ignores `tsconfig.json`.

Instead, its built-in parser (Amaro, backed by WebAssembly) scans the file and replaces every erasable type annotation with **whitespace of the exact same character width**:

```ts
// What you write:
function createTask(title: string): Task {
  return { id: crypto.randomUUID(), title };
}

// What V8 executes:
function createTask(title        )       {
  return { id: crypto.randomUUID(), title };
}
```

That whitespace trick is brilliant. Because every token stays on the exact same line and column, **stack traces point to your real `.ts` lines without generating a single source map**. Startup stays fast, memory stays flat, and there is no `dist/` folder to keep in sync.

The trade-off is strict: **zero code generation**. If a TypeScript feature needs to invent new JavaScript instructions at runtime, Node.js refuses it with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` (or a parser error).

---

## The 4 features you have to give up

All four live in `before-vs-after/` in the repo so you can watch them fail and pass with one command (`npm run verify:before`).

### 1. `enum` declarations

TypeScript `enum`s are not types — they compile into runtime JavaScript objects (and reverse mappings for numeric enums). Node.js rejects them immediately:

```ts
// before/01-enum.ts -> ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
enum TaskStatus {
  Todo = 'todo',
  Done = 'done',
}
```

**The erasable replacement:** a plain `as const` object paired with a derived union type. Same autocomplete, same exhaustiveness, zero runtime magic:

```ts
// after/01-enum.ts -> runs natively
export const TaskStatus = {
  Todo: 'todo',
  Done: 'done',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];
```

### 2. Constructor parameter properties

`constructor(private readonly prefix: string)` looks like shorthand syntax, but the compiler actually synthesizes `this.prefix = prefix` inside the constructor body. That's code generation, so Node.js rejects it.

```ts
// before/02-parameter-properties.ts -> ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
class Logger {
  constructor(private readonly prefix: string) {}
}
```

**The erasable replacement:** declare the field explicitly and assign it in the constructor. Two extra lines, zero compiler magic:

```ts
// after/02-parameter-properties.ts -> runs natively
class Logger {
  private readonly prefix: string;

  constructor(prefix: string) {
    this.prefix = prefix;
  }
}
```

### 3. `namespace` blocks with runtime values

Type-only namespaces (`namespace Types { export type ID = string; }`) still work because the entire block disappears. The moment you put a function or `const` inside a `namespace`, TypeScript has to wrap it in an IIFE — and Node.js throws `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`.

```ts
// before/03-namespace-runtime.ts -> ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
namespace Validation {
  export function isNonEmpty(value: string): boolean {
    return value.trim().length > 0;
  }
}
```

**The erasable replacement:** standard ES module exports. We have had native modules for a decade; `namespace` with values was already a relic.

### 4. Decorators

Decorators are still a Stage 3 TC39 proposal, not native JavaScript syntax. Because Node.js does not polyfill or transform Stage 3 syntax in strip-only mode, `@Logged` or `@Controller()` throws a parser error immediately.

**The erasable replacement:** explicit higher-order function wrappers. In `zero-build-ts-api`, instead of decorating a handler with `@Timed()`, we wrap it cleanly in `src/router.ts`:

```ts
export function withTiming(handler: Handler): Handler {
  return async (req, res, params) => {
    const start = performance.now();
    const origWriteHead = res.writeHead.bind(res);
    res.writeHead = ((statusCode: number, ...rest: unknown[]) => {
      res.setHeader('x-response-time-ms', (performance.now() - start).toFixed(2));
      return (origWriteHead as (...args: unknown[]) => ServerResponse)(statusCode, ...rest);
    }) as ServerResponse['writeHead'];
    await handler(req, res, params);
  };
}
```

No `reflect-metadata`, no experimental decorator flags, and you can step straight through it in a debugger.

---

## The `tsconfig.json` that keeps you honest

Remember: Node.js **does not read `tsconfig.json`** and **never type-checks your code**. If you drop your build tool, `tsc --noEmit` still belongs in your editor and CI — and you want `tsc` to yell at you *while you type* if you accidentally reach for an `enum` or forget `import type`.

TypeScript 5.8+ introduced `erasableSyntaxOnly` specifically for this workflow. Here is the exact `tsconfig.json` from `zero-build-ts-api`:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "noEmit": true,
    "strict": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "rewriteRelativeImportExtensions": true,
    "skipLibCheck": true
  }
}
```

Three flags do all the heavy lifting:

1. **`erasableSyntaxOnly: true`** — fails type-checking immediately if anyone writes an `enum`, parameter property, or runtime `namespace`.
2. **`verbatimModuleSyntax: true`** — forces `import type { Task } from './types.ts'`. Without this, Node.js tries to import a type as a runtime value from `./types.ts` and crashes with `SyntaxError: The requested module does not provide an export named 'Task'`.
3. **`rewriteRelativeImportExtensions: true`** (with explicit `.ts` extensions in imports) — Node.js requires explicit file extensions (`import { TaskStore } from './store.ts'`), and this flag keeps `tsc` happy whether you stay `noEmit` or later emit `.js` files.

---

## Proof: a real HTTP micro-API, zero runtime dependencies

In `zero-build-ts-api`, the entire CRUD API (`GET /health`, `GET /tasks`, `POST /tasks`, `PATCH /tasks/:id/status`, `DELETE /tasks/:id`) runs directly on `node:http` with zero runtime packages:

```bash
npm start            # node src/main.ts
npm run dev          # node --watch src/main.ts
npm test             # node --test test/*.test.ts
npm run verify:before
```

`npm run verify:before` spawns Node on each `before/` and `after/` file and asserts both outcomes:

```text
FAIL (expected) before/01-enum.ts                 -> SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]
PASS            after/01-enum.ts                  -> todo
FAIL (expected) before/02-parameter-properties.ts -> SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]
PASS            after/02-parameter-properties.ts  -> [api] booted
FAIL (expected) before/03-namespace-runtime.ts    -> SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]
PASS            after/03-namespace-runtime.ts     -> true
FAIL (expected) before/04-decorators.ts           -> SyntaxError: Invalid or unexpected token
PASS            after/04-decorators.ts            -> calling ping / pong
```

The only `devDependencies` in `package.json` are `typescript` (`^5.8.0`) and `@types/node` — strictly for `npm run typecheck`. You can clone the repo and run `npm start`, `npm test`, and `npm run verify:before` without even running `npm install`.

---

## When you still need a build step

Native type stripping is not a universal replacement for bundlers. Keep a real build pipeline when you hit any of these:

1. **Decorator-heavy frameworks.** NestJS, TypeORM, or anything relying on `emitDecoratorMetadata` cannot run in strip-only mode.
2. **Publishing npm packages.** Node.js intentionally refuses to strip `.ts` files inside `node_modules/`. Libraries still ship compiled `.js` + `.d.ts`.
3. **`tsconfig.json` path aliases (`@app/*`).** Node ignores `tsconfig.json` completely. Use Node's native `package.json` `#imports` subpath imports instead, or keep a bundler.
4. **JSX / `.tsx` or downleveling.** `.tsx` is unsupported, and Node won't downlevel newer syntax to older targets.

---

## Steal the pattern

For CLI tools, migration scripts, test suites, internal microservices, and prototypes, installing a TypeScript build chain in 2026 is pure habit. Turn on `erasableSyntaxOnly` and `verbatimModuleSyntax`, keep `tsc --noEmit` in CI, and let `node src/main.ts` do the rest.

- **GitHub:** https://github.com/rogeriolaa/zero-build-ts-api

**Question for the comments:** out of the four features you have to give up — `enum`, parameter properties, runtime `namespace`, and decorators — which one is actually hardest for your team to let go of?
