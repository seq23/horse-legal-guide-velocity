'use strict';
// The six topic hubs, their links to published articles, the consultation box on
// the list page and the repaired questions. Some tests run the writers into a
// temporary folder; the rest read the built site in dist/.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { writeHubPages, linkHubArticles, HUB_COPY } = require('../scripts/build/write_hubs.js');
const { faqItems } = require('../scripts/build/write_pages.js');
const { pageKind, addBox } = require('../scripts/build/send_readers_to_firm.js');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const json = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const read = (route) => fs.readFileSync(path.join(DIST, route.replace(/^\//, ''), 'index.html'), 'utf8');
const clusters = json('data/queries/clusters.json');
const hubs = clusters.filter((c) => HUB_COPY[c.cluster]);
const repairs = json('data/queries/question_repairs.json');
const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&quot;|&#39;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const tag = (html, re) => ((html.match(re) || [])[1] || '').replace(/&amp;/g, '&');

const TITLES = {
  'horse-sale-and-purchase': 'Horse Sale Contract & Purchase Agreement | Horse Legal Guide',
  'horse-lease-and-trial': 'Horse Lease Agreement & Trial Agreement | Horse Legal Guide',
  'boarding-training-and-barn-operations': 'Horse Boarding & Training Agreements | Horse Legal Guide',
  'liability-waivers-insurance': 'Equine Liability Waivers: What They Cover | Horse Legal Guide',
  'equine-business-formation': 'Equine Business Formation: LLCs & Agreements | Horse Legal Guide',
  'demand-letters-and-disputes': 'Horse Disputes & Demand Letters | Horse Legal Guide'
};

function built() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hubs-'));
  writeHubPages(dir, clusters, [{ cluster: 'horse-sale-and-purchase', slug: '/faq/x/', title: 'X?' }]);
  return { dir, of: (c) => fs.readFileSync(path.join(dir, c.slug.replace(/^\//, ''), 'index.html'), 'utf8') };
}

test('the hub writer gives each of the six topics its own description, opening answer and related topics', () => {
  assert.equal(hubs.length, 6);
  const out = built();
  for (const hub of hubs) {
    const copy = HUB_COPY[hub.cluster];
    const html = out.of(hub);
    assert.equal(tag(html, /<meta name="description" content="([^"]*)"/), copy.description, hub.slug);
    const quick = text(tag(html, /data-answer-summary="true"[^>]*>([\s\S]*?)<\/section>/));
    assert.ok(quick.includes(copy.answer), `${hub.slug}: whole opening answer`);
    assert.ok(quick.includes(copy.lead), `${hub.slug}: sentence before the box`);
    assert.equal(copy.related.length, 3);
    for (const id of copy.related) {
      const other = hubs.find((c) => c.cluster === id);
      assert.ok(html.includes(`<li><a href="${other.slug}">`), `${hub.slug} -> ${id}`);
    }
    if (copy.title) assert.equal(tag(html, /<title>([^<]*)<\/title>/), TITLES[hub.cluster]);
  }
  fs.rmSync(out.dir, { recursive: true, force: true });
});

test('a hub lists exactly the published articles of its topic', () => {
  const out = built();
  linkHubArticles(out.dir, clusters, [
    { source_cluster: 'horse-sale-and-purchase', live_slug: '/insights/a/', title: 'A <b>' },
    { source_cluster: 'emotional-am-i-screwed', live_slug: '/insights/b/', title: 'B' }
  ]);
  const sale = out.of(hubs.find((c) => c.cluster === 'horse-sale-and-purchase'));
  assert.ok(sale.includes('<li><a href="/insights/a/">A &lt;b&gt;</a></li>'));
  for (const c of clusters) {
    const html = out.of(c);
    assert.ok(!html.includes('<!--published-articles-->'), c.slug);
    assert.ok(!html.includes('/insights/b/'), c.slug);
    if (c.cluster !== 'horse-sale-and-purchase') assert.ok(!html.includes('Published articles'), c.slug);
  }
  fs.rmSync(out.dir, { recursive: true, force: true });
});

test('built hubs: whole titles, their own descriptions, the box, and answers found on published pages', () => {
  for (const hub of hubs) {
    const html = read(hub.slug);
    const copy = HUB_COPY[hub.cluster];
    assert.equal(tag(html, /<title>([^<]*)<\/title>/), TITLES[hub.cluster]);
    assert.ok(TITLES[hub.cluster].length <= 65, hub.slug);
    const description = tag(html, /<meta name="description" content="([^"]*)"/);
    assert.equal(description, copy.description);
    assert.ok(description.length >= 120 && description.length <= 160, `${hub.slug}: ${description.length}`);
    assert.ok(text(html).includes(copy.answer), hub.slug);
    assert.equal((html.match(/<aside class="firm-consult"/g) || []).length, 1, hub.slug);

    // Every answer sentence is already on a page this hub links to (the sale
    // hub's second sentence shortens "each one" to "each payment").
    const linked = [...new Set([...html.matchAll(/href="(\/[a-z0-9/-]+\/)"/g)].map((m) => m[1]))]
      .filter((r) => !r.startsWith('/hubs/') && r.split('/').length > 3);
    const published = linked.map((r) => text(read(r)).toLowerCase()).join('\n');
    for (const sentence of copy.answer.split(/(?<=\.)\s+/)) {
      const claim = sentence.startsWith('Then find') ? 'refundable, nonrefundable, due or late' : sentence.replace(/\.$/, '');
      assert.ok(published.includes(claim.toLowerCase()), `${hub.slug}: not published: ${sentence}`);
    }
  }
});

test('built site: every published article on a hub topic is linked both ways', () => {
  const state = json('dist/editorial-publishing-state.json').live_entries;
  const cluster = new Map(json('data/system/editorial_backlog.json').map((e) => [e.entry_id, e.source_cluster]));
  let pairs = 0;
  for (const entry of state) {
    const hub = hubs.find((c) => c.cluster === cluster.get(entry.entry_id));
    if (!hub) continue;
    pairs += 1;
    assert.ok(read(hub.slug).includes(`href="${entry.live_slug}"`), `${hub.slug} lists ${entry.live_slug}`);
    assert.ok(read(entry.live_slug).includes(`Topic: <a href="${hub.slug}">`), `${entry.live_slug} links its hub`);
  }
  assert.ok(pairs >= 20, `only ${pairs} published articles checked`);
  const live = new Set(state.map((e) => e.live_slug));
  for (const hub of hubs) {
    const block = tag(read(hub.slug), /<section class="hub-articles">([\s\S]*?)<\/section>/);
    for (const m of block.matchAll(/href="([^"]+)"/g)) assert.ok(live.has(m[1]), `${m[1]} is not published`);
  }
});

test('the /authority/ list page takes the consultation box, and other list pages stay as they were', () => {
  const page = '<html><head></head><body><header class="content-header"><h1>Authority</h1></header><p>x</p></body></html>';
  assert.equal(pageKind('authority/index.html', page), 'list');
  assert.match(addBox('authority/index.html', page), /<\/header><aside class="firm-consult"/);
  assert.equal(addBox('articles/index.html', page), page);
  assert.equal((read('/authority/').match(/<aside class="firm-consult"/g) || []).length, 1);
});

test('a stored title fragment is printed as its written question, or not at all', () => {
  const out = faqItems({}, ['Training fees. — what should I know?', 'Never written up — what should I know?', 'Is a waiver enough?']);
  assert.deepEqual(out.map((i) => i.question), ['What should I look at if training fees are disputed?', 'Is a waiver enough?']);
});

test('leaving a fragment off never pulls a later question on or changes another answer', () => {
  const queries = ['q1?', 'Never written up — what should I know?', 'q3?', 'q4?', 'q5?', 'q6?'];
  const out = faqItems({}, queries);
  assert.deepEqual(out.map((i) => i.question), ['q1?', 'q3?', 'q4?', 'q5?']);
  assert.match(out[0].answer, /^Start with the documents/);
  assert.match(out[1].answer, /^Look at the exact agreement/);
  const first = faqItems({}, ['Never written up — what should I know?', 'q2?']);
  assert.match(first[0].answer, /^Look at the exact agreement/);
});

const FRAGMENT_PAGES = {
  '/compare/facility-lease-vs-pasture-lease/': 'Lease pasture for horses',
  '/compare/horse-owner-liability-vs-trainer-liability/': 'Equine Liability: What Horse Business Owners Need to Know',
  '/compare/llc-vs-insurance-for-horse-business-liability/': 'Equine Liability, Equine Contracts and business LLC',
  '/compare/training-fee-agreement-vs-commission-agreement/': 'Training fees.',
  '/leases/can-i-run-a-horse-business-under-my-lease/': 'Run Your Barn Like A Business',
  '/liability/what-does-equine-liability-law-actually-protect-me-from/': 'Equine liability laws: who they protect and where they stop',
  '/scenario/a-trainer-wants-commission-after-a-sale-what-should-be-checked/': 'Sales Commission Question'
};

test('the seven FAQ fragments are questions, on the page and in its structured data', () => {
  assert.equal(Object.keys(repairs).length, 7);
  for (const [route, stem] of Object.entries(FRAGMENT_PAGES)) {
    const html = read(route);
    const question = repairs[`${stem} — what should I know?`];
    const shown = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .flatMap((m) => { const d = JSON.parse(m[1]); return d['@graph'] || [d]; })
      .filter((n) => n['@type'] === 'FAQPage')
      .flatMap((n) => n.mainEntity.map((q) => q.name));
    assert.ok(shown.includes(question), `${route} shows: ${question}`);
    assert.deepEqual(data, shown, `${route}: structured data matches what is shown`);
  }
});

test('no built page asks a fragment question', () => {
  let summaries = 0;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return walk(full);
    if (!e.name.endsWith('.html')) return;
    for (const m of fs.readFileSync(full, 'utf8').matchAll(/<summary>([\s\S]*?)<\/summary>/g)) {
      summaries += 1;
      assert.ok(!m[1].endsWith(' — what should I know?'), `${path.relative(DIST, full)}: ${m[1]}`);
    }
  });
  walk(DIST);
  assert.ok(summaries > 100, `only ${summaries} questions found`);
});
