// Her 25 Nov 2026 SNAPSHOT (friends brain): Horse's Search Loop question pages are hidden: never linked
// from menus or existing pages. Reads the built site: no page outside /questions/ links to a question page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

test('no existing page links to a hidden question page', () => {
  const dist = path.join(__dirname, '..', 'dist');
  const pages = walk(dist);
  assert.ok(pages.length > 50, `expected the built site, found ${pages.length} pages`);
  const qdir = path.join(dist, 'questions') + path.sep;
  const offenders = pages.filter((f) => !f.startsWith(qdir)).filter((f) => /href="\/questions\//.test(fs.readFileSync(f, 'utf8')) || fs.readFileSync(f, 'utf8').includes('search-loop-related'));
  assert.deepEqual(offenders.map((f) => path.relative(dist, f)), []);
});
