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
  assert.match(quickAnswerForPage(page), /^Short answer: Do I Need Warning Signs in North Carolina\? Custom or a verbal understanding alone usually does not settle this\. /);
  assert.equal(plainQuestion('What equine legal issues should someone consider in boarding contracts?'), 'What equine legal issues should someone consider in boarding contracts?');
});

// Words written about the site that reached the people reading it. Read with the
// tags taken out: a tag in the middle of a phrase hides it from a raw search.
const BUILDER_TALK = [
  [/&amp;(?:amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/i, 'a character escaped twice, so readers see its code'],
  [/Short answer: This (?:question|topic)/i, 'the title swapped for "This question"'],
  [/\bthis topic\b/i, 'the title swapped for "this topic"', /^questions\//],
  [/\bvibe or\b/i, 'the "Vibe or" sentence'],
  [/reference (?:surface|index)/i, '"reference surface"'],
  [/published (?:surfaces|pages filed)/i, '"published surfaces"'],
  [/rest of this cluster|belongs to the [^.]{0,200}cluster/i, '"cluster"'],
  [/fan[- ]out/i, '"fan-out"'],
  [/ingestion queue|approved for content|pages strengthened/i, 'the build queue summary'],
  [/\bState Specific\b/, 'a folder name used as a label'],
  [/signal[- ](?:driven|reference|backed|mix|source)|traceability|query universe|source lane|clean extraction/i, 'notes about how the page was built'],
  [/(?:citation|editorial) surface|useful insight should/i, 'house phrases for the site itself'],
  [/the clusters|pages in this cluster|broader cluster/i, '"cluster"'],
  [/publishing mode|draft for manual review|publish here only|owner approval and on|canonical firm site/i, 'the publishing rules'],
];
const readerText = (s) => visible(s).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/\s+/g, ' ');

test('the builder-talk check sees a phrase that tags split', () => {
  const split = '<p>Short answer: <strong>This</strong>\n <em>question</em> Apparel Business?</p><p>rest of <a href="/x/">this cluster</a></p>';
  assert.equal(BUILDER_TALK.filter(([rx]) => rx.test(readerText(split))).length, 2);
});

test('house phrases in a generated draft are put in plain words', () => {
  const { cleanMarkdown } = require('../scripts/lib/site_changes');
  const draft = 'Horse Legal Guide is an educational citation surface, not legal advice.\n\n'
    + 'A useful insight should therefore answer the surface question. Ask who had the horse.';
  assert.strictEqual(cleanMarkdown(draft).trim(), 'Horse Legal Guide is an educational site, not legal advice.\n\nAsk who had the horse.');
});

test('no built page shows builder talk or a stand-in for its title', () => {
  const files = builtFiles(DIST).filter((f) => f.endsWith('.html') && !/^(?:admin|agency)\//.test(path.relative(DIST, f)));
  assert.ok(files.length >= 300, `only ${files.length} public pages read; run npm run build first`);
  const bad = new Map();
  for (const f of files) {
    const text = readerText(fs.readFileSync(f, 'utf8'));
    const rel = path.relative(DIST, f);
    for (const [rx, why, skip] of BUILDER_TALK) if (!skip?.test(rel) && rx.test(text)) bad.set(why, [...(bad.get(why) || []), rel]);
  }
  assert.deepStrictEqual([...bad].map(([why, list]) => `${list.length} pages: ${why}, e.g. ${list[0]}`), []);
});
