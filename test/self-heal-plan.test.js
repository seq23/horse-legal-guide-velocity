const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const scripts = require('../package.json').scripts;

test('self-heal includes the installed model checker in its read-only checks', () => {
  const plan = execFileSync(process.execPath, ['_ops/selfheal/heal_until_clean.js', '--list-checks'], { encoding: 'utf8' });
  const checks = plan.trim().split('\n');
  assert.ok(checks.some(check => scripts[check]?.includes('search-loop/bin/model-call-check.mjs')));
});

test('self-heal lists only validation scripts and npm test', () => {
  const result = spawnSync(process.execPath, ['_ops/selfheal/heal_until_clean.js', '--list-checks'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `Self-heal refused its detection plan: ${result.stderr || result.error}`);
  const [, ...checks] = result.stdout.trim().split('\n');
  assert.ok(checks.length, 'Self-heal listed no detection steps');
  for (const check of checks) {
    assert.ok(check === 'npm test' || /^validate:[\w:@.-]+$/.test(check), `Unexpected detection step: ${check}`);
  }
});
