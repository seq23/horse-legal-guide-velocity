// no-petty-tests: a size or count of our own text warns, never fails (scripts/lib/limits.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const { softMax, softMin } = require('../scripts/lib/limits');

test('soft limits warn within 10% and past the limit, never throw', (t) => {
  const seen = [];
  t.mock.method(console, 'warn', (m) => seen.push(String(m)));
  assert.equal(softMax(89, 100, 't'), false, 'quiet under 90% of the limit');
  assert.equal(seen.length, 0);
  assert.equal(softMax(90, 100, 't'), true, 'warns inside the last 10%');
  assert.equal(softMax(100, 100, 't'), true);
  assert.doesNotThrow(() => softMax(10_000, 100, 't'), 'past the limit never throws');
  assert.equal(softMin(111, 100, 't'), false, 'quiet above 110% of the floor');
  assert.equal(softMin(110, 100, 't'), true, 'warns inside the first 10%');
  assert.equal(softMin(0, 100, 't'), true, 'below the floor warns');
  assert.equal(softMax(Number.NaN, 100, 't'), true, 'an unmeasured value warns, never passes quietly');
  assert.equal(softMin(undefined, 100, 't'), true);
  assert.ok(seen.every((m) => /^SOFT LIMIT t:/.test(m)), 'every warning is marked SOFT LIMIT');
});
