const fs = require('fs');
const path = require('path');
const { renderLayout, renderQuickAnswer } = require('../lib/render_page');
const { referralNote } = require('../lib/referral_note');
const { fitDescription } = require('../lib/meta_text');
function clean(v) { return String(v || '').replace(/\s+/g, ' ').trim(); }
const { breadcrumbNav, pickSiblings, rotate, siblingBlock, wayfindingNav } = require('../lib/site_navigation');
const { plainQuestion } = require('../lib/answer_shape');
// The six topic hubs people search for: their description, opening answer,
// the sentence that leads into the consultation box, and the related topics.
// Every answer sentence is taken from a page already published on this site.
const HUB_COPY = require('../../data/queries/hub_copy.json');
const ARTICLES_SLOT = '<!--published-articles-->';

/**
 * Runs after the editorial writer, which alone decides what is published: each
 * hub lists the published articles filed under its topic, or nothing.
 */
function linkHubArticles(distDir, clusters, live) {
  for (const cluster of clusters) {
    const file = path.join(distDir, cluster.slug.replace(/^\//, ''), 'index.html');
    const mine = HUB_COPY[cluster.cluster] ? live.filter((e) => e.source_cluster === cluster.cluster) : [];
    const block = mine.length
      ? `<section class="hub-articles">\n  <h2>Published articles</h2>\n  <ul>${mine.map((e) => `<li><a href="${e.live_slug}">${escapeHtml(e.title)}</a></li>`).join('\n')}</ul>\n</section>`
      : '';
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(ARTICLES_SLOT, () => block));
  }
}

function escapeHtml(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openingAnswer(cluster, clusterPages) {
  const copy = HUB_COPY[cluster.cluster];
  if (!copy) return renderQuickAnswer(hubDescription(cluster, clusterPages));
  return renderQuickAnswer(copy.answer).replace('</section>', `<p class="firm-lead">${escapeHtml(copy.lead)}</p></section>`);
}

function relatedTopics(cluster, clusters) {
  const items = ((HUB_COPY[cluster.cluster] || {}).related || [])
    .map((id) => clusters.find((c) => c.cluster === id))
    .filter(Boolean)
    .map((c) => `<li><a href="${c.slug}">${escapeHtml(c.title || titleize(c.cluster))}</a></li>`);
  return items.length ? `<section class="hub-related">\n  <h2>Related topics</h2>\n  <ul>${items.join('\n')}</ul>\n</section>` : '';
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function titleize(slug) {
  return slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function readJson(rel, fallback) {
  try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch { return fallback; }
}

/** Reference surfaces filed under a cluster, from the candidate records. */
function referenceSurfacesByCluster() {
  const out = new Map();
  for (const c of readJson('data/reference/incoming_candidates.json', []) || []) {
    const slug = c.slug || String(c.query || c.raw_phrasing || c.candidate_id || '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) continue;
    const key = c.cluster || 'general';
    if (!out.has(key)) out.set(key, []);
    out.get(key).push({ slug: `/reference/${slug}/`, title: plainQuestion(c.query || c.raw_phrasing || slug) });
  }
  return out;
}

function hubDescription(cluster, clusterPages) {
  const name = cluster.title || titleize(cluster.cluster);
  const count = clusterPages.length;
  const examples = clusterPages.slice(0, 2).map((p) => clean(p.title).replace(/[?.!]$/, ''));
  return fitDescription([
    `${count} plain-English equine law ${count === 1 ? 'guide' : 'guides'} on ${name}, written for horse owners, buyers, sellers, barns and equine businesses.`,
    examples.length ? `Includes ${examples.join(' and ')}.` : '',
    `Start with the question closest to your situation, then read the related ${name.toLowerCase()} pages.`
  ], cluster.slug);
}

function writeHubPages(distDir, clusters, approvedPages) {
  // A hub for a four-page cluster carried six internal links and no route back
  // to the homepage, the hub index, or the reference layer. The wayfinding row
  // and the top-up below fix that from pages that already exist.
  const referenceByCluster = referenceSurfacesByCluster();
  for (const cluster of clusters) {
    const clusterPages = approvedPages.filter((page) => page.cluster === cluster.cluster);
    const targetDir = path.join(distDir, cluster.slug.replace(/^\//, ''));
    ensureDir(targetDir);
    const list = clusterPages.map((page) => `<li><a href="${page.slug}">${page.title}</a></li>`).join('\n');
    const copy = HUB_COPY[cluster.cluster] || {};
    let body = `
${breadcrumbNav(cluster.slug, cluster.title || titleize(cluster.cluster))}
<header class="content-header">
  <h1>${cluster.title || titleize(cluster.cluster)}</h1>
  <p class="muted">The main guides on ${cluster.title || titleize(cluster.cluster)}, from broad questions to more specific ones.</p>
</header>
${openingAnswer(cluster, clusterPages)}
<section>
  <h2>Guides in this section</h2>
  <ul>${list}</ul>
</section>
${HUB_COPY[cluster.cluster] ? `${ARTICLES_SLOT}\n${relatedTopics(cluster, clusters)}\n` : ''}<section>
  <h2>Why these pages sit together</h2>
  <p>Horse Legal Guide groups common horse questions by topic so people can understand the landscape before a problem gets more expensive or more personal. <strong>Wise Covington</strong> approaches these issues as a law firm built for the horse world, not as a generic legal brand.</p>
  <p>People rarely arrive with the whole legal map in mind. They arrive with one urgent question. Reading the questions that tend to travel together shows what else may belong nearby.</p>
</section>
<section>
  <h2>How to use these pages</h2>
  <p>Start with the narrow page that matches your immediate concern, then read the related pages to understand nearby risks, assumptions, and decision points. A sale question may connect to liability, a lease question may overlap with boarding or insurance, and a business question may reach into branding, sponsorship, or state-specific compliance.</p>
  <p>For many visitors, the value of a topic page is not just navigation. It is perspective. Seeing the neighboring questions often helps people recognize what they have not yet asked, which is exactly where avoidable horse-world problems tend to begin.</p>
</section>
${referralNote()}`;
    const wayfinding = `\n${wayfindingNav(cluster.cluster)}`;
    const topUp = pickSiblings(body + wayfinding, cluster.slug, [
      ...rotate(referenceByCluster.get(cluster.cluster) || [], cluster.cluster),
      ...clusters.filter((c) => c.cluster !== cluster.cluster)
        .map((c) => ({ slug: c.slug, title: c.title || titleize(c.cluster) })),
    ]);
    const routingIdx = body.lastIndexOf('<section class="routing-block"');
    const block = siblingBlock({
      heading: 'Related questions and other topics',
      intro: 'More questions like these, and the other topics on the site.',
      items: topUp,
    });
    body = routingIdx >= 0
      ? `${body.slice(0, routingIdx)}${wayfinding}\n${block}\n${body.slice(routingIdx)}`
      : `${body}${wayfinding}\n${block}`;
    const html = renderLayout({
      title: copy.title || `${cluster.title || titleize(cluster.cluster)}: Equine Legal Questions`,
      // Was "Hub page for <title> questions." (41-60 characters). Built from
      // this hub's own pages so each hub describes what it actually holds.
      description: copy.description || hubDescription(cluster, clusterPages),
      url: cluster.slug,
      body,
      schemaType: 'Article'
    });
    fs.writeFileSync(path.join(targetDir, 'index.html'), html);
  }
}

module.exports = { writeHubPages, linkHubArticles, HUB_COPY };
