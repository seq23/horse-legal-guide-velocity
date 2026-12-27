const fs = require('fs');
const path = require('path');
const { renderLayout } = require('../lib/render_page');
const { referralNote } = require('../lib/referral_note');
const { fitDescription, withSubject } = require('../lib/meta_text');
const { loadPageContent } = require('../lib/content_loader');
const { renderModule, quickAnswerForPage, plainQuestion, lensFaq } = require('../lib/answer_shape');
const { lensesFor, joinLabels, definitionFor } = require('../lib/topic_lenses');
const { changeApproved } = require('../lib/site_changes');
const { SHAPE, SHAPE_REVISED, CHECKLIST_POINTER, credit } = require('../lib/search_quality_draft');
const { validatePostRenderPage } = require('./validate_page_contract_post_render');
const { findManifest, loadPatchForManifest, loadPatchForSlug, applyZoneOperations } = require('../lib/page_patch_utils');
const { breadcrumbNav, clusterHub, pickSiblings, rotate, siblingBlock, wayfindingNav } = require('../lib/site_navigation');

function ensureDir(dirPath) { fs.mkdirSync(dirPath, { recursive: true }); }
function esc(value) { return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function titleCase(value) { return String(value || '').replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()); }
function readJson(rel, fallback) { try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')); } catch { return fallback; } }
function unique(list) { return [...new Set((list || []).filter(Boolean))]; }

// The cap was six, and the six were the same six for every page in the cluster:
// a 65-page cluster pointed all of its internal links at six destinations and
// left the other 58 on one inbound link from the hub. The window now rotates by
// slug and runs to twelve, which is what carries a page to the 18 unique
// internal links the most-cited property in the estate measures at.
const RELATED_LINK_CAP = 12;

function formatRelatedLinks(relatedPages = [], fallbackPages = []) {
  const combined = [...relatedPages];
  for (const page of fallbackPages) combined.push(`${page.title} (${page.slug})`);
  const clean = unique(combined).slice(0, RELATED_LINK_CAP);
  if (!clean.length) return '';
  const items = clean.map((item) => {
    const alt = String(item).match(/^(.*)\s+\((\/.*\/?)\)$/);
    if (!alt) return `<li>${esc(item)}</li>`;
    return `<li><a href="${esc(alt[2])}">${esc(alt[1])}</a></li>`;
  }).join('\n');
  return `<section data-editable-zone="related_links_block"><h2>Which pages are related?</h2><ul>${items}</ul></section>`;
}

function applyPersistedPatchIfPresent(page, html) {
  const manifest = findManifest(page.slug);
  const patch = manifest ? loadPatchForManifest(manifest) : loadPatchForSlug(page.slug, page.slug && page.slug.startsWith('/reference/') ? 'reference' : 'page');
  if (!patch || !Array.isArray(patch.operations) || !patch.operations.length) return html;
  return applyZoneOperations(html, patch.operations);
}

// The checklist every query page shared word for word. One source: the query
// template uses it, and once search-shape-2026w45 is approved it lives once on
// /guides/before-you-act/ (write_shared_checklist.js) instead of on every page.
const TRIAGE = `<section><h2>Fast triage framework</h2><table><thead><tr><th>Question</th><th>Why it matters</th></tr></thead><tbody><tr><td>What document controls this?</td><td>If there is a signed agreement, invoice, waiver, policy, text chain, bill of sale, or notice, that usually matters more than memory.</td></tr><tr><td>What changed hands?</td><td>Money, possession, care, transport, emergency authority, and title transfer often determine which side carries the immediate risk.</td></tr><tr><td>What happened first?</td><td>Sequence matters. The timeline often decides whether this is a misunderstanding, a contract problem, a care issue, or an escalation problem.</td></tr><tr><td>What state rules may change the answer?</td><td>Venue, warning language, lien rights, waiver rules, and equine activity statutes can change the practical analysis fast.</td></tr></tbody></table></section>`;
const GATHER = `<section><h2>What to gather before you act</h2><ul><li>the controlling agreement, form, waiver, invoice, or bill of sale</li><li>texts, emails, screenshots, and payment records</li><li>photos, vet records, boarding logs, or incident notes if care or injury is involved</li><li>a short dated timeline of what happened and when</li><li>the exact demand, threat, refusal, or deadline now on the table</li></ul></section>`;
const NOT_TO_DO = `<section><h2>What not to do</h2><ul><li>do not post accusations publicly before you preserve the private record</li><li>do not make a new promise just to calm the situation down</li><li>do not treat a horse-world custom like a written legal rule</li><li>do not assume the loudest issue is the real issue</li></ul></section>`;
const NEXT_MOVE = `<section><h2>Practical next move</h2><p>The next move is usually to stabilize the record, identify the governing lane, and respond in writing with a cleaner factual position. If the other side is escalating fast, your job is to get organized first, not dramatic first.</p></section>`;
const FAQ_DECIDES = `<section><h2>What usually decides the answer</h2><ul><li>what the signed document, bill of sale, waiver, lease, invoice, text chain, or policy actually says</li><li>whether the written record matches what each side says was promised</li><li>who had control of the horse, property, business decision, or emergency call when the issue arose</li><li>whether state law changes warning language, waiver scope, notice requirements, venue, or lien rights</li></ul></section>`;
const COMMON_MISTAKES = `<section>
  <h2>Common mistakes</h2>
  <ul><li>treating a text-message understanding like a complete contract</li><li>ignoring state-specific rules, warning language, or venue issues</li><li>copying a template without matching it to the real horse, barn, sale, lease, sponsor, or business arrangement</li><li>posting accusations publicly before preserving the private record</li></ul>
</section>`;
const WHAT_NEXT = `<section>
  <h2>What to do next</h2>
  <p>Collect the contract, messages, invoices, payment records, registration or transfer records, vet records if relevant, insurance documents if relevant, and a short timeline. Then evaluate the next move with the exact state and facts in mind.</p>
</section>`;
const SHARED_CHECKLIST = { TRIAGE, GATHER, NOT_TO_DO, NEXT_MOVE, COMMON_MISTAKES, WHAT_NEXT, FAQ_DECIDES };

function loadSignalIndexes() {
  const normBySlug = new Map();
  for (const n of readJson('data/community/normalized_signals.json', [])) {
    if (!n.mapped_slug) continue;
    if (!normBySlug.has(n.mapped_slug)) normBySlug.set(n.mapped_slug, []);
    normBySlug.get(n.mapped_slug).push(n);
  }
  return normBySlug;
}

// Some stored queries are a title with " — what should I know?" glued on
// (scripts/community/signal_utils.js). Each one that reaches a page has a written
// question and its own answer; an unwritten one is left off.
const QUESTION_REPAIRS = require('../../data/queries/question_repairs.json');
const QUESTION_ANSWERS = require('../../data/queries/question_answers.json');

function querySet(page, norms) {
  return unique([page.primary_query, ...(page.supporting_queries || []), ...(norms || []).map((n) => n.normalized_query)]).slice(0, 7);
}

function writtenQuestions(queries) {
  return queries.slice(0, 5).map((q) => QUESTION_REPAIRS[q]).filter(Boolean)
    .map((question) => ({ question, answer: QUESTION_ANSWERS[question] }));
}

// Open <details>, so every answer is on screen; the question is an H3 so it reads
// as a heading. No accordion marker: nothing here is collapsed.
function faqSection(items) {
  const details = items.map((item) => `<details open><summary><h3>${esc(item.question)}</h3></summary><p>${esc(item.answer)}</p></details>`).join('\n');
  return `<section class="faq-accordion" data-editable-zone="faq_block"><h2>Frequently asked questions: what should you check?</h2>${details}</section>`;
}

function pageDefinition(page) {
  const lenses = lensesFor(page);
  const kind = { comparison: 'comparison', scenario: 'scenario' }[page.page_type] || 'guide';
  return definitionFor(lenses, [
    `This ${kind} page sets out ${joinLabels(lenses.slice(0, 2).map((l) => l.label))}, and which records to gather.`,
    'It is general education for horse owners and equine businesses.',
    'It is not advice on a specific matter.',
  ]);
}

function routingBlock() {
  return referralNote({ zone: 'routing_block' });
}

/** Reference surfaces, filed by the cluster the candidate record already carries. */
function loadReferenceByCluster() {
  const candidates = readJson('data/reference/incoming_candidates.json', []) || [];
  const bySlug = new Map();
  for (const c of candidates) {
    const slug = c.slug || String(c.query || c.raw_phrasing || c.candidate_id || '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) continue;
    const cluster = c.cluster || 'general';
    if (!bySlug.has(cluster)) bySlug.set(cluster, []);
    bySlug.get(cluster).push({ slug: `/reference/${slug}/`, title: plainQuestion(c.query || c.raw_phrasing || slug) });
  }
  return bySlug;
}

function otherHubs(cluster) {
  return (readJson('data/queries/clusters.json', []) || [])
    .filter((c) => c.cluster !== cluster)
    .map((c) => ({ slug: c.slug, title: c.title || titleCase(c.cluster) }));
}

function writeApprovedPages(distDir, approvedPages) {
  const referenceByCluster = loadReferenceByCluster();
  const byCluster = approvedPages.reduce((acc, p) => { (acc[p.cluster] ||= []).push(p); return acc; }, {});
  const normBySlug = loadSignalIndexes();
  const results = [];
  approvedPages.forEach((page) => {
    const finalDir = path.join(distDir, page.slug.replace(/^\//, ''));
    ensureDir(finalDir);
    const content = loadPageContent(page.slug) || {};
    const clusterPeers = (byCluster[page.cluster] || []).filter((p) => p.slug !== page.slug && p.review_status === 'approved');
    // The five this page already linked stay first and stay linked: widening a
    // published block must be a superset, never a reshuffle that silently drops
    // a live internal link. The rotated remainder fills the rest, so a 65-page
    // cluster stops pointing every one of its pages at the same six.
    const related = [...clusterPeers.slice(0, 5), ...rotate(clusterPeers, page.slug)]
      .filter((p, i, arr) => arr.findIndex((q) => q.slug === p.slug) === i)
      .slice(0, RELATED_LINK_CAP);
    const answerShape = renderModule(page, { records: true });
    const rawQuick = String(content.quick_answer || page.quick_answer || '').trim();
    const normalizedQuick = rawQuick.replace(/^short answer:\s*/i, '');
    const hedgedQuick = /^(generally|usually|it depends|depends|often)\b/i.test(normalizedQuick);
    // 87 scenario and 78 comparison .md files carry one stock quick answer each.
    const stockQuick = /not just semantic|usually turns on documents, timing, state context/i.test(normalizedQuick);
    const quick = (!rawQuick || hedgedQuick || stockQuick)
      ? quickAnswerForPage(page)
      : rawQuick;
    let body = `
${breadcrumbNav(page.slug, page.title)}
<header class="content-header">
  <span class="eyebrow">${esc(titleCase(page.page_type))} page</span>
  <h1>${esc(page.title)}</h1>
  <p class="site-definition">${esc(pageDefinition(page))}</p>
  ${credit(SHAPE_REVISED)}
</header>
<section class="quick-answer-block" data-answer-summary="true" data-editable-zone="quick_answer_block">
  <h2>Quick answer</h2>
  <p><strong>Short answer:</strong> ${esc(quick.replace(/^short answer:\s*/i, ''))}</p>
</section>
${answerShape.html.replace('<section class="answer-shape-module"', '<section class="answer-shape-module" data-editable-zone="top_answer_module"')}
${changeApproved(SHAPE) ? CHECKLIST_POINTER : ''}
${faqSection([...lensFaq(page), ...writtenQuestions(querySet(page, normBySlug.get(page.slug)))])}
${formatRelatedLinks(content.related_pages, related)}
${wayfindingNav(page.cluster)}
${routingBlock()}`;
    // Page patches written for the old accordion still carry its marker.
    body = applyPersistedPatchIfPresent(page, body).replace(/ data-accordion(?:-purpose)?="[^"]*"/g, '');
    // Patches replace whole zones, related_links_block among them, so the
    // top-up is measured after they run. A cluster of four pages cannot fill a
    // block from its own members; the reference surfaces mapped to the same
    // cluster and then the other topic hubs are the next-nearest real pages,
    // both already published and both filed under the taxonomy this repo keeps.
    const topUp = pickSiblings(body, page.slug, [
      ...rotate(clusterPeers, `${page.slug}-topup`).map((p) => ({ slug: p.slug, title: p.title })),
      ...rotate(referenceByCluster.get(page.cluster) || [], page.slug)
        .map((r) => ({ slug: r.slug, title: r.title })),
      ...otherHubs(page.cluster).map((h) => ({ slug: h.slug, title: h.title })),
    ]);
    const topUpHtml = siblingBlock({
      heading: `What else covers ${clusterHub(page.cluster).title}?`,
      intro: 'Related questions, and other topics on the site.',
      items: topUp,
    });
    if (topUpHtml) {
      // Before the routing block, not after it: the routing block carries the
      // not-legal-advice line and stays the last thing on the page.
      const routingIdx = body.lastIndexOf('<section class="routing-block"');
      body = routingIdx >= 0
        ? `${body.slice(0, routingIdx)}${topUpHtml}\n${body.slice(routingIdx)}`
        : `${body}\n${topUpHtml}`;
    }
    const html = renderLayout({
      title: page.title,
      // The quick answer alone was the description, cut at 155. Scenario
      // content shares one template quick answer, so 87 pages carried the same
      // description; leading with the page's own title makes each one its own.
      description: fitDescription([
        withSubject(page.title, quick),
        `A general guide for horse owners, barns and equine businesses, from our ${clusterHub(page.cluster).title} pages.`
      ], page.slug),
      url: page.slug,
      body,
      schemaOptions: { dateModified: SHAPE_REVISED },
      schemaType: page.page_type === 'faq' ? 'FAQPage' : 'Article'
    });
    const filePath = path.join(finalDir, 'index.html');
    fs.writeFileSync(filePath, html);
    results.push({
      page,
      filePath,
      html,
      queryFamily: answerShape.queryFamily,
      moduleType: answerShape.moduleType,
      validation: validatePostRenderPage({ page, filePath, html })
    });
  });
  return results;
}

module.exports = { writeApprovedPages, SHARED_CHECKLIST, writtenQuestions };
