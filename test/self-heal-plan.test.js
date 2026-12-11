const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const scripts = require('../package.json').scripts;

test('self-heal includes the installed model checker in its read-only checks', () => {
  const plan = execFileSync(process.execPath, ['_ops/selfheal/heal_until_clean.js', '--list-checks'], { encoding: 'utf8' });
  const checks = plan.trim().split('\n');
  assert.ok(checks.some(check => scripts[check]?.includes('search-loop/bin/model-call-check.mjs')));
});
