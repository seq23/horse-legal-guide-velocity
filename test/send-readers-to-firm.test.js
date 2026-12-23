'use strict';
// Every article points readers to the firm: the consultation box near the top,
// and every link to the firm tagged so its own analytics shows the page.
// scripts/build/send_readers_to_firm.js does it at the end of `npm run build`;
// these read the built site.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const firm = require('../scripts/build/send_readers_to_firm.js');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
// Listed here on purpose, apart from the build step's own rule, so a section the
// step misses still fails.
const ARTICLE_SECTIONS = ['articles', 'boarding', 'business', 'compare', 'disputes', 'faq', 'guides', 'insights', 'ip', 'leases', 'liability', 'questions', 'reference', 'scenario', 'state', 'therapeutic', 'whitepapers'];

function pages(dir = DIST, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) pages(full, out);
    else if (entry.name.endsWith('.html')) out.push(path.relative(DIST, full).split(path.sep).join('/'));
  }
  return out;
}
const publicPages = pages().filter((rel) => !/^(admin|agency)\//.test(rel));
const read = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const boxes = (html) => html.match(/<aside class="firm-consult"[\s\S]*?<\/aside>/g) || [];

test('every article carries the consultation box once, right after its first answer', () => {
  const articles = publicPages.filter((rel) => {
    const parts = rel.split('/');
    return ARTICLE_SECTIONS.includes(parts[0]) && parts.length >= 3 && parts[parts.length - 1] === 'index.html';
  });
  assert.ok(articles.length >= 500, `only ${articles.length} articles found in dist`);
  const without = articles.filter((rel) => boxes(read(rel)).length !== 1);
  console.log(`articles built: ${articles.length}; carrying the box: ${articles.length - without.length}`);
  assert.deepEqual(without, []);

  const low = articles.filter((rel) => {
    const html = read(rel);
    const h1 = html.indexOf('<h1');
    const box = html.indexOf('<aside class="firm-consult"');
    // Between the title and the box there is at most one section heading (the short answer).
    return h1 < 0 || box < h1 || (html.slice(h1, box).match(/<h2\b/g) || []).length > 1;
  });
  assert.deepEqual(low, []);

  // Any page with a short answer, in whatever section, has the box too (topic hubs included).
  const answered = publicPages.filter((rel) => /<[^>]+data-answer-summary="true"/.test(read(rel)));
  assert.deepEqual(answered.filter((rel) => boxes(read(rel)).length !== 1), []);
});

test('the box says what the firm offers, and nothing it has not confirmed', () => {
  const box = boxes(read('boarding/can-a-boarding-barn-sell-a-horse-for-unpaid-bills/index.html'))[0] || '';
  const text = box.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(text, 'Attorney advertising Have a horse deal or dispute like this? Wise Covington PLLC is an equine law firm. Schedule a free consultation');
  assert.match(box, /href="https:\/\/www\.wisecovington\.com\/contact\?utm_source=horselegalguide&amp;utm_medium=referral&amp;utm_campaign=can-a-boarding-barn-sell-a-horse-for-unpaid-bills"/);
  assert.doesNotMatch(box, /<script/);
});

test('every link to the firm is tagged with the page it was on', () => {
  let links = 0;
  const wrong = [];
  for (const rel of publicPages) {
    for (const [, href] of read(rel).matchAll(/<a\b[^>]*?\shref="([^"]*wisecovington\.com[^"]*)"/g)) {
      if (href.startsWith('mailto:')) continue;
      links += 1;
      const url = new URL(href.replace(/&amp;/g, '&'));
      const page = rel.replace(/(index)?\.html$/, '').split('/').filter(Boolean).pop() || 'home';
      // wisecovington.com without www redirects and drops the tag, so it must be www.
      if (url.hostname !== 'www.wisecovington.com'
        || url.searchParams.get('utm_source') !== 'horselegalguide'
        || url.searchParams.get('utm_medium') !== 'referral'
        || url.searchParams.get('utm_campaign') !== page) wrong.push(`${rel} ${href}`);
    }
  }
  assert.ok(links >= 1500, `only ${links} links to the firm found`);
  assert.deepEqual(wrong.slice(0, 5), [], `${wrong.length} of ${links} firm links are not tagged`);
});

test('the step is safe to run twice and leaves structured data alone', () => {
  const page = '<html><head></head><body><h1>T</h1><section data-answer-summary="true"><p>a</p></section>'
    + '<p><a href="https://wisecovington.com">W</a></p><script type="application/ld+json">{"url":"https://wisecovington.com"}</script></body></html>';
  const run = (html) => firm.tagFirmLinks('boarding/x/index.html', firm.addBox('boarding/x/index.html', html));
  const once = run(page);
  assert.equal(run(once), once);
  assert.equal(boxes(once).length, 1);
  assert.ok(once.includes('{"url":"https://wisecovington.com"}'));
  assert.equal(firm.campaignFor('index.html'), 'home');
  assert.equal(firm.addBox('admin/drafts/x/index.html', page), page);
  // A page with nowhere to put the box stops the build; it is never skipped in silence.
  assert.throws(() => firm.addBox('questions/x/index.html', '<html><head></head><body></body></html>'), /no place for the consultation box/);
});

test('the box does not stand in for the link that ends the page', () => {
  const rel = 'boarding/can-a-boarding-barn-sell-a-horse-for-unpaid-bills/index.html';
  const run = (html) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'footer-'));
    fs.mkdirSync(path.join(tmp, 'dist/x'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'data/site_changes'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'data/site_changes/queue.json'), path.join(tmp, 'data/site_changes/queue.json'));
    fs.copyFileSync(path.join(ROOT, 'search-loop.config.json'), path.join(tmp, 'search-loop.config.json'));
    fs.writeFileSync(path.join(tmp, 'dist/x/index.html'), html);
    const out = spawnSync(process.execPath, [path.join(ROOT, '_ops/validators/validate_footer_links.js')], { cwd: tmp, encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    return out;
  };
  const whole = run(read(rel));
  assert.equal(whole.status, 0, whole.stdout + whole.stderr);
  const noEndLink = read(rel).replace(/<a href="https:\/\/www\.wisecovington\.com\/contact[^"]*">Contact Wise Covington PLLC about your situation<\/a>/, '');
  assert.equal(boxes(noEndLink).length, 1);
  const out = run(noEndLink);
  assert.notEqual(out.status, 0, 'a page whose only contact link is the box must fail');
  assert.match(out.stdout + out.stderr, /x\/index\.html/, 'it must fail for that page, not for a missing file');
});

test('question pages keep a side gutter on a phone', () => {
  // They have no .page-shell wrapper; without this rule their text touched the screen edge.
  assert.match(fs.readFileSync(path.join(DIST, 'assets/questions.css'), 'utf8'), /body>main\{[^}]*padding-left:16px;padding-right:16px\}/);
});
