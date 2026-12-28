// before-vs-after/verify-failures.ts — Reproducible proof of all 4 syntax traps.
// Run with: npm run verify:before
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const cases = [
  '01-enum.ts',
  '02-parameter-properties.ts',
  '03-namespace-runtime.ts',
  '04-decorators.ts',
];

for (const file of cases) {
  const beforePath = join(here, 'before', file);
  const afterPath = join(here, 'after', file);

  const beforeRun = spawnSync(process.execPath, [beforePath], { encoding: 'utf-8' });
  const afterRun = spawnSync(process.execPath, [afterPath], { encoding: 'utf-8' });

  assert.notEqual(beforeRun.status, 0, `Expected before/${file} to fail under type stripping`);
  assert.equal(afterRun.status, 0, `Expected after/${file} to succeed: ${afterRun.stderr}`);

  const firstErr = (beforeRun.stderr.split('\n').find((l) => l.includes('Error')) ?? '').trim();
  console.log(`FAIL (expected) before/${file} -> ${firstErr}`);
  console.log(`PASS            after/${file}  -> ${afterRun.stdout.trim()}`);
}

console.log('\nOK: all 4 before/ cases rejected by Node.js; all 4 after/ replacements ran natively.');
