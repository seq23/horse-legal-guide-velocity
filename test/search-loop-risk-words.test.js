'use strict';
// The engine's gate (search-loop.config.json gate.banned_patterns, applied by
// search-loop >= v1.9.1 as case-insensitive regexes) must refuse every
// endorsement/ranking word the fold's legal gate holds, so a draft with one is
// fixed or dropped before it is committed instead of being published to the
// repo and silently held off the live site (8 pages were stuck that way,
// 5 Dec 2026). And no question page or its draft in the repo carries one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { legalProblems } = require('../scripts/search_loop/fold_question_pages');

const repo = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(repo, 'search-loop.config.json'), 'utf8'));
const engineRefuses = (text) => (config.gate.banned_patterns || []).some((src) => new RegExp(src, 'i').test(text));
const foldHolds = (text) => legalProblems(`<p>${text}</p>`, []).some((p) => p.startsWith('endorsement/ranking word'));

const SENTENCES = [
  'This is the best contract.', 'Ask an expert.', 'Experts agree.', 'Legal expertise helps.',
  'A specialist can help.', 'Specialists differ.', 'The steps leading up to the sale.', 'A premier barn.',
  'A top-rated form.', 'The top lawyers.', 'Near the top of most templates.', 'Top choice for owners.',
  'On top of that, the deposit matters.', 'The price sits at the top of the page.', 'It is at the top.',
  'Look at the top of the form.', 'The steps before the sale.', 'Which document fits your situation.',
  'Stop the sale.', 'A bestowed right.', 'Near the start of most templates.',
];

test('engine banned_patterns refuse exactly what the fold legal gate holds', () => {
  for (const s of SENTENCES) assert.equal(engineRefuses(s), foldHolds(s), `engine and fold disagree on: ${s}`);
  assert.ok(SENTENCES.some(foldHolds) && !SENTENCES.every(foldHolds), 'the sample has both held and clean sentences');
});

test('no question page or its draft carries an endorsement/ranking word', () => {
  const slugs = fs.readdirSync(path.join(repo, 'questions'), { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(repo, 'questions', e.name, 'index.html'))).map((e) => e.name);
  assert.ok(slugs.length >= 46, `expected at least 46 question pages, saw ${slugs.length}`);
  const bad = [];
  for (const slug of slugs) {
    const html = fs.readFileSync(path.join(repo, 'questions', slug, 'index.html'), 'utf8');
    const words = legalProblems(html, []).filter((p) => p.startsWith('endorsement/ranking word'));
    if (words.length) bad.push(`${slug} page: ${words.join(', ')}`);
    const draft = path.join(repo, 'data/search-loop/drafts', `${slug}.json`);
    if (fs.existsSync(draft)) {
      const strings = [];
      (function walk(v) { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(JSON.parse(fs.readFileSync(draft, 'utf8')));
      const hit = strings.find(engineRefuses);
      if (hit) bad.push(`${slug} draft: "${hit.slice(0, 80)}"`);
    }
  }
  assert.deepEqual(bad, []);
});
