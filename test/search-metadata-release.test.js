const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const repo = path.resolve(__dirname, '..');
const { fitTitle, fitDescription, TITLE_MIN, TITLE_MAX, DESC_MIN, DESC_MAX } = require('../scripts/lib/meta_text');
const { softMin } = require('../scripts/lib/limits');

test('long article titles retain the site name inside the search title limit', () => {
  for (const title of [
    'How to Start an Equine-Assisted Therapy Business',
    'Purchase deposit agreement vs refundable trial payment',
    'A lease-to-own arrangement is unclear. What problems can appear?',
    'How to Think About Can a Seller Refuse to Take a Horse Back Before You Act',
    'Equine Law Advice & Answers for Horse Owners | Horse Legal Guide',
    'About Horse Legal Guide: Who Writes It',
  ]) {
    const result = fitTitle(title);
    assert.ok(result.includes('Horse Legal Guide'), result);
    assert.ok(result.length <= TITLE_MAX, `generator must trim to fit: ${result}`);
    assert.ok(result.trim().length > 0, result);
    softMin(result.length, Math.floor(TITLE_MIN * 0.9), `title ${result}`);
    assert.equal(fitTitle(result), result, 'repeated formatting must not duplicate the brand');
  }
});

test('a length never fails: fitTitle trims any title, fitDescription fails only when it has no text', () => {
  // Titles that used to throw (no sentence, colon or word break that fits).
  for (const title of [
    'Supercalifragilisticexpialidociousequinecontractualobligationsandmore-andevenmorewithoutspaces',
    'Short words then Averyveryverylongunbrokenequinewordthatrunsonandonpastthesixtyfivecharacterlimit',
  ]) {
    const result = fitTitle(title);
    assert.ok(result.length <= TITLE_MAX, result);
    assert.ok(result.length > 0);
  }
  // A description under the floor ships with a SOFT LIMIT warning; only an empty one fails.
  const short = 'Too short to describe a page.';
  assert.equal(fitDescription([short]), short);
  assert.throws(() => fitDescription([]), /is empty/);
  assert.throws(() => fitDescription(['   ']), /is empty/);
  // Over the ceiling is trimmed, never thrown.
  assert.ok(fitDescription(['word '.repeat(80)]).length <= DESC_MAX);
});

test('search strengthening keeps the brand on all three title tags', () => {
  const { applyEntry } = require('../scripts/search_intelligence/apply_strengthening');
  const title = 'Start an Equestrian Business Legally: Barn & Lesson Checklist';
  const source = '<head><title>Old</title><meta property="og:title" content="Old"><meta name="twitter:title" content="Old"></head><main><header><h1>Full original heading</h1></header></main>';
  const html = applyEntry(source, { title, route: '/business/example/', sections: [], facts: [], faq: [] });
  const actual = html.match(/<title>(.*?)<\/title>/)[1].replace(/&amp;/g, '&');
  assert.ok(actual.includes('Horse Legal Guide'));
  assert.ok(actual.startsWith('Start an Equestrian Business'));
  assert.ok(actual.length <= 65);
  const escaped = actual.replace(/&/g, '&amp;');
  assert.ok(html.includes(`property="og:title" content="${escaped}"`));
  assert.ok(html.includes(`name="twitter:title" content="${escaped}"`));
  assert.ok(html.includes('<h1>Full original heading</h1>'));
});

/** Write a target_query_set.json in a fixture root that measures exactly these queries. */
function measure(root, queries) {
  const norm = (q) => String(q).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  fs.mkdirSync(path.join(root, 'data/search_intelligence'), { recursive: true });
  fs.writeFileSync(path.join(root, 'data/search_intelligence/target_query_set.json'), JSON.stringify({
    targets: queries.map((q) => ({ query: q, query_norm: norm(q), source: 'gsc_export', number: 3, unit: 'google_impressions_28d' }))
  }));
}

test('editorial renderer distinguishes two formats sharing a source topic and opening', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'horse-meta-release-'));
  try {
    for (const rel of ['scripts', 'templates', 'data/system', 'data/queries', 'data/reference', 'data/firm', 'data/entities']) {
      fs.cpSync(path.join(repo, rel), path.join(root, rel), { recursive: true });
    }
    const topic = 'What Happens If a Horse Sale Goes Wrong?';
    const opening = 'The practical question behind What Happens If a Horse Sale Goes Wrong is not answered by a label alone. Documents, payment, possession, and risk need separate attention.';
    const rows = [
      { entry_id: 'fixture-insight', title: 'Money, possession, and risk transfer for What Happens If a Horse Sale Goes Wrong', content_type: 'insight' },
      { entry_id: 'fixture-whitepaper', title: 'White Paper: Horse Sale & Purchase - Documentation, Risk Allocation, and Plain-English Guardrails', search_title: 'Horse Sale & Purchase: Contract Guardrails', content_type: 'whitepaper' },
    ].map((row, i) => ({ ...row, source_query_title: topic, source_cluster: 'horse-sale-purchase', slug: `fixture-${i}`, status: 'approved', publish_date: '2026-04-30', github_path: `fixture-${i}.md` }));
    for (let i = 0; i < rows.length; i++) fs.writeFileSync(path.join(root, `fixture-${i}.md`), opening);
    fs.writeFileSync(path.join(root, 'data/system/editorial_backlog.json'), JSON.stringify(rows));
    // The fixture's query carries a measured number, so it publishes whether or
    // not the (now off) publishing freeze is switched on.
    measure(root, [topic]);
    const result = spawnSync(process.execPath, ['-e', "require('./scripts/build/write_editorial_pages').writeEditorialPages('dist')"], { cwd: root, env: { ...process.env, PUBLISH_TODAY: '2026-09-29' }, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const descriptions = rows.map((row) => {
      const slug = require('../scripts/build/write_editorial_pages').liveSlug(row);
      const html = fs.readFileSync(path.join(root, 'dist', slug, 'index.html'), 'utf8');
      assert.ok(html.includes(row.title.replace(/&/g, '&amp;')));
      if (row.search_title) assert.ok(html.includes(`<title>${fitTitle(row.search_title).replace(/&/g, '&amp;')}</title>`));
      const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
      const plain = description.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      assert.ok(plain.length <= DESC_MAX, `generator must trim to fit: ${plain}`);
      assert.ok(plain.trim().length > 0, 'every page has a description');
      softMin(plain.length, Math.floor(DESC_MIN * 0.9), `description ${slug}`);
      // The generator gives every editorial page a labelled answer block from its lead.
      assert.match(html, /<section class="quick-answer-block" data-answer-summary="true"[^>]*><h2>Quick answer<\/h2><p><strong>The practical question behind/);
      return description;
    });
    assert.notEqual(...descriptions);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('dashboard accepts noindex 404 but still flags an indexable missing canonical', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'horse-meta-dashboard-'));
  try {
    fs.cpSync(path.join(repo, 'scripts'), path.join(root, 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist/404.html'), '<title>Page not found</title><meta name="robots" content="noindex, follow"><meta name="description" content="An error page.">');
    fs.writeFileSync(path.join(root, 'dist/index.html'), '<title>Horse Legal Guide</title><meta name="description" content="Educational horse law guidance."><link rel="canonical" href="https://horselegalguide.com/">');
    const run = () => {
      const r = spawnSync(process.execPath, ['scripts/quality/generate_seo_dashboard.js'], { cwd: root, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      return JSON.parse(fs.readFileSync(path.join(root, 'data/admin/seo_dashboard.json')));
    };
    for (let i = 0; i < 2; i++) {
      const report = run();
      assert.equal(report.metrics.rendered_public_pages, 1);
      assert.equal(report.issues.filter((x) => x.severity === 'hard_fail').length, 0);
    }
    fs.writeFileSync(path.join(root, 'dist/index.html'), '<title>Horse Legal Guide</title>');
    assert.ok(run().issues.some((x) => x.issue === 'Rendered pages missing canonical URLs' && x.severity === 'hard_fail'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('freeze off (owner 1 Nov 2026): an approved unmeasured entry publishes straight away; switched on, the freeze still holds it until measured', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'horse-freeze-'));
  try {
    for (const rel of ['scripts', 'templates', 'data/system', 'data/queries', 'data/reference', 'data/firm', 'data/entities']) {
      fs.cpSync(path.join(repo, rel), path.join(root, rel), { recursive: true });
    }
    const config = JSON.parse(fs.readFileSync(path.join(root, 'data/system/config.json'), 'utf8'));
    assert.equal(config.search_publishing_freeze, false, 'the freeze flag is off in the committed config (new pages publish straight away)');
    const topic = 'Can a Horse Freeze Fixture Be Measured?';
    const row = { entry_id: 'fixture-freeze', title: 'Freeze fixture: what equestrians miss about measured demand', content_type: 'insight', source_query_title: topic, source_cluster: 'horse-sale-purchase', slug: 'fixture-freeze', status: 'approved', publish_date: '2026-04-30', github_path: 'fixture-freeze.md' };
    fs.writeFileSync(path.join(root, 'fixture-freeze.md'), 'Measured demand decides what publishes. Documents, payment, possession, and risk need separate attention.');
    fs.writeFileSync(path.join(root, 'data/system/editorial_backlog.json'), JSON.stringify([row]));
    const build = () => {
      fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
      const r = spawnSync(process.execPath, ['-e', "require('./scripts/build/write_editorial_pages').writeEditorialPages('dist')"], { cwd: root, env: { ...process.env, PUBLISH_TODAY: '2026-09-29' }, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      const live = JSON.parse(fs.readFileSync(path.join(root, 'dist/editorial-publishing-state.json'), 'utf8')).live_entries.map((e) => e.entry_id);
      const holds = JSON.parse(fs.readFileSync(path.join(root, 'data/search_intelligence/publish_holds.json'), 'utf8')).lanes.editorial.held.map((h) => h.entry_id);
      return { live, holds };
    };
    measure(root, ['an unrelated measured query']);
    let state = build();
    assert.deepEqual(state.live, ['fixture-freeze'], 'with the freeze off, an approved, due, unmeasured new entry publishes straight away');
    assert.deepEqual(state.holds, []);
    fs.writeFileSync(path.join(root, 'data/system/config.json'), JSON.stringify({ ...config, search_publishing_freeze: true }));
    state = build();
    assert.deepEqual(state.live, [], 'switched back on, the freeze holds an approved, due, unmeasured new entry');
    assert.deepEqual(state.holds, ['fixture-freeze'], 'the held entry is listed with its reason');
    measure(root, [topic]);
    state = build();
    assert.deepEqual(state.live, ['fixture-freeze'], 'the held entry publishes on the first build after its query is measured');
    assert.deepEqual(state.holds, []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

// Search Readiness b2 (17 Nov 2026): the checklist floor is 120, and a scenario
// description whose first sentence break fell at 119 shipped at 119 when the
// generator's own floor was 110.
test('the description floor is the checklist floor of 120, and a sentence cut never lands under it', () => {
  assert.ok(DESC_MIN >= 120, `DESC_MIN is ${DESC_MIN}`);
  const lead = 'A horse was transported before paperwork was complete. What risk does that create? Do not guess; start from the record. Note the exact day the horse moved, who arranged the trailer and what paperwork had been signed.';
  const result = fitDescription([lead, 'A general guide to horse sale and purchase questions for horse owners, barns and equine businesses.']);
  assert.ok(result.length >= 120 && result.length <= DESC_MAX, `${result.length}: ${result}`);
});
