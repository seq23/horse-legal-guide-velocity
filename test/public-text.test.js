'use strict';
// 23 Dec 2026: state pages told readers "This state page is about a question in
// state specific." and spliced one question inside another. These tests read the
// built site (CI builds before npm test), so a template that does that again
// fails here before it can publish.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { quickAnswerForPage, plainQuestion } = require('../scripts/lib/answer_shape');

const DIST = path.join(__dirname, '..', 'dist');
const GARBLED = [
  [/\?\s+is rarely answered/i, 'a question used as the subject of the next sentence'],
  [/should someone consider in (?:do|does|can|what|is|are|should|how|who|when|am|will)\b/i, 'one question wrapped inside another'],
  [/page is about [^.]{0,80} in (?:state specific|emotional am i screwed)\b/i, 'a topic label used as a place'],
];

function builtFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return builtFiles(p);
    return /\.(?:html|txt)$/.test(e.name) ? [p] : [];
  });
}
// What a reader sees: tags out (so link addresses are not read), meta descriptions kept.
const visible = (s) => `${[...s.matchAll(/<meta\b[^>]*content="([^"]*)"/g)].map((m) => m[1]).join(' ')} ${s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ')}`;

test('no built page shows garbled text', () => {
  const files = builtFiles(DIST);
  assert.ok(files.length >= 300, `only ${files.length} built files read; run npm run build first`);
  const bad = [];
  for (const f of files) {
    const text = visible(fs.readFileSync(f, 'utf8'));
    for (const [rx, why] of GARBLED) if (rx.test(text)) bad.push(`${path.relative(DIST, f)}: ${why}`);
  }
  assert.deepStrictEqual(bad.slice(0, 5), [], `${bad.length} garbled`);
});

test('a wrapped or bare question reads as one question', () => {
  const page = { page_type: 'state', title: 'Do I Need Warning Signs in North Carolina?', primary_query: 'What equine legal issues should someone consider in Do I Need Warning Signs in North Carolina?' };
  assert.match(quickAnswerForPage(page), /^Short answer: Do I Need Warning Signs in North Carolina\? Vibe or horse-world custom alone rarely answers that\. Start with/);
  assert.equal(plainQuestion('What equine legal issues should someone consider in boarding contracts?'), 'What equine legal issues should someone consider in boarding contracts?');
});
