const fs = require('fs');
const path = require('path');
const { renderLayout } = require('../lib/render_page');
const { fitDescription } = require('../lib/meta_text');
const { clusterHub, clusterIndex, siblingBlock } = require('../lib/site_navigation');
const { changeApproved } = require('../lib/site_changes');
const { toAbsoluteUrl } = require('../lib/write_canonical_tag');
const { plainQuestion } = require('../lib/answer_shape');
function dir(p) { fs.mkdirSync(p, { recursive: true }); }
function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;'); }
function tit(s) { return String(s || '').replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()); }
function rslug(c) { return '/reference/' + (c.slug || String(c.query || c.raw_phrasing || c.candidate_id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) + '/'; }
function readJson(rel, fallback) { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch { return fallback; } }
function writeJson(dist, rel, payload) {
  fs.writeFileSync(path.join(dist, rel), JSON.stringify(payload, null, 2));
}
function idx(dist, { slug, title, metaTitle, description, items }) {
  const d = path.join(dist, slug.replace(/^\//, ''));
  dir(d);
  const list = items.length ? items.map((i) => '<li><a href="' + i.slug + '">' + esc(i.title) + '</a>' + (i.cluster ? ' <span class="muted">— ' + esc(clusterHub(i.cluster).title) + '</span>' : '') + '</li>').join('\n') : '<li>No approved pages are currently available in this index.</li>';
  const body = '<header class="content-header"><span class="eyebrow">All pages</span><h1>' + esc(title) + '</h1><p class="muted">' + esc(description) + '</p></header>' +
    '<nav><p><a href="/">Home</a> · <a href="/hubs/">Topic hubs</a> · <a href="/faq/">Questions</a> · <a href="/scenario/">Scenarios</a> · <a href="/compare/">Comparisons</a> · <a href="/state/">State pages</a> · <a href="/coverage/">All topics</a> · <a href="/reference/">More questions</a> · <a href="/sitemap.xml">Sitemap</a></p></nav>' +
    '<section><h2>Pages</h2><ul>' + list + '</ul></section>' +
    // An index page's job is navigation, and none of them could reach a topic
    // hub before this. /state/ in particular lists six pages and nothing else.
    siblingBlock({
      heading: 'Topic hubs',
      intro: 'The topics this guide covers, each with its own page of guides.',
      items: [...clusterIndex().values()].map((h) => ({ slug: h.slug, title: h.title })),
    });
  const collection = changeApproved('public-index-itemlist') && items.length ? '<script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org', '@type': 'ItemList',
    '@id': toAbsoluteUrl(slug) + '#items', url: toAbsoluteUrl(slug), name: title,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.title, url: toAbsoluteUrl(item.slug) }))
  }).replace(/</g, '\\u003c') + '</script>' : '';
  fs.writeFileSync(path.join(d, 'index.html'), renderLayout({ title: metaTitle || title, description: fitDescription([description], slug), url: slug, body: body + collection }));
}
function coveragePage(dist, targets, clusters, cands) {
  const groupedTargets = targets.reduce((acc, p) => { (acc[p.page_type] ||= []).push(p); return acc; }, {});
  const typeSections = Object.entries(groupedTargets).sort().map(([type, pages]) => {
    const items = pages.sort((a,b) => (a.title || '').localeCompare(b.title || '')).map((p) => '<li><a href="' + p.slug + '">' + esc(p.title) + '</a> <span class="muted">— ' + esc(clusterHub(p.cluster).title) + '</span></li>').join('\n');
    return '<section><h2>' + esc(tit(type)) + '</h2><ul>' + items + '</ul></section>';
  }).join('\n');
  const clusterItems = clusters.map((c) => '<li><a href="' + c.slug + '">' + esc(c.title || tit(c.cluster)) + '</a></li>').join('\n');
  const referenceItems = cands.slice(0, 300).map((c) => '<li><a href="' + rslug(c) + '">' + esc(plainQuestion(c.query || c.raw_phrasing || c.candidate_id)) + '</a> <span class="muted">— ' + esc(clusterHub(c.cluster).title) + '</span></li>').join('\n');
  const body = '<header class="content-header"><span class="eyebrow">All pages</span><h1>All Topics and Pages</h1><p class="muted">Every topic, guide and question on Horse Legal Guide in one list.</p></header>' +
    '<nav><p><a href="/">Home</a> · <a href="/faq/">FAQ</a> · <a href="/scenario/">Scenarios</a> · <a href="/compare/">Comparisons</a> · <a href="/reference/">More questions</a></p></nav>' +
    '<section><h2>Topics</h2><ul>' + clusterItems + '</ul></section>' + typeSections +
    '<section><h2>More questions</h2><ul>' + referenceItems + '</ul></section>';
  const d = path.join(dist, 'coverage');
  dir(d);
  fs.writeFileSync(path.join(d, 'index.html'), renderLayout({ title: 'All Topics and Pages | Horse Legal Guide', description: fitDescription([`Every page on Horse Legal Guide: ${targets.length} equine law guides and ${cands.length} short questions across ${clusters.length} topics.`], '/coverage/'), url: '/coverage/', body }));
}
function writeExports(dist, targets, clusters, cands) {
  const answers = targets.map((page) => ({
    slug: page.slug,
    title: page.title,
    page_type: page.page_type,
    cluster: page.cluster,
    primary_query: page.primary_query,
    answer_surface_type: 'educational_velocity_page',
    canonical_site_url: toAbsoluteUrl(page.slug)
  }));
  const coverage = {
    cluster_count: clusters.length,
    approved_page_count: targets.length,
    reference_candidate_count: cands.length,
    clusters: clusters.map((cluster) => ({ cluster: cluster.cluster, title: cluster.title, slug: cluster.slug })),
    pages: targets.map((page) => ({ slug: page.slug, page_type: page.page_type, cluster: page.cluster, title: page.title }))
  };
  writeJson(dist, 'answers.json', answers);
  writeJson(dist, 'coverage.json', coverage);
}
function writePublicIndexes(dist, targets, clusters, cands) {
  const a = targets.filter((p) => p.review_status === 'approved');
  // Titles and descriptions were 15-19 and 41-61 characters ("FAQ Index",
  // "Approved scenario-based equine-law pages."); Bing flagged /hubs/ for both.
  // The visible H1 keeps the short name; the counts come from the build.
  const faq = a.filter((p) => p.page_type === 'faq');
  const scen = a.filter((p) => p.page_type === 'scenario');
  const comp = a.filter((p) => p.page_type === 'comparison');
  const state = a.filter((p) => p.page_type === 'state');
  idx(dist, { slug: '/faq/', title: 'FAQ Index', metaTitle: 'Equine Law FAQ: Every Question Answered | Horse Legal Guide', description: `All ${faq.length} frequently asked equine law questions on Horse Legal Guide, from horse sale contracts to boarding disputes, each with a short plain-English answer.`, items: faq });
  idx(dist, { slug: '/scenario/', title: 'Scenario Index', metaTitle: 'Horse Law Scenarios: What To Do Next | Horse Legal Guide', description: `${scen.length} real-world equine law scenarios, from a boarder who stopped paying to a horse sold with an undisclosed injury, and what to check before you act.`, items: scen });
  idx(dist, { slug: '/compare/', title: 'Comparison Index', metaTitle: 'Equine Law Comparisons Side by Side | Horse Legal Guide', description: `${comp.length} side-by-side comparisons of equine legal options, such as a horse lease versus a purchase or a demand letter versus a lawsuit, and when each fits.`, items: comp });
  idx(dist, { slug: '/state/', title: 'State Index', metaTitle: 'State-Specific Equine Law Questions | Horse Legal Guide', description: `${state.length} state-specific equine law pages covering how equine activity liability acts, warning signs and state rules change the answer for horse owners and barns.`, items: state });
  idx(dist, { slug: '/hubs/', title: 'Topic Hub Index', metaTitle: 'Equine Law Topic Hubs | Horse Legal Guide', description: `Browse ${clusters.length} equine law topic hubs: horse sales, leases, boarding and barn operations, liability waivers, business formation, brands, disputes and therapy.`, items: clusters.map((c) => ({ slug: c.slug, title: c.title || tit(c.cluster), cluster: c.cluster })) });
  idx(dist, { slug: '/reference/', title: 'More Questions', metaTitle: 'Equine Law Questions Horse Owners Ask | Horse Legal Guide', description: `${cands.length} equine law questions horse owners ask, each with a link to the Horse Legal Guide page that answers it, grouped by topic.`, items: cands.map((c) => ({ slug: rslug(c), title: plainQuestion(c.query || c.raw_phrasing || c.candidate_id), cluster: c.cluster })) });
  coveragePage(dist, a, clusters, cands);
  writeExports(dist, a, clusters, cands);
}
module.exports = { writePublicIndexes };
