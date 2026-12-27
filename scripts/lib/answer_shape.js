const fs = require('fs');
const path = require('path');

function readJson(rel, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'));
  } catch {
    return fallback;
  }
}

const familyMap = readJson('data/system/query_family_to_shape_map.json', {});
const { lensesFor, CLUSTER_LENS, DEFAULT_LENS } = require('./topic_lenses');

// Every query page's rows come from its own lenses (scripts/lib/topic_lenses.js),
// so no two pages share one paragraph set with only the names swapped in (Search
// Readiness q1: comparison and scenario pages 17 Nov 2026, the rest 26 Dec 2026).
function lensRows(page) {
  return lensesFor(page).map((l) => [l.ask, l.check]);
}
function isComparison(page) {
  return String(page.page_type || '').toLowerCase() === 'comparison';
}

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sentenceCase(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function normalizeText(text) {
  return sentenceCase(text).toLowerCase();
}

function detectQueryFamily(page) {
  const pageType = String(page.page_type || '').toLowerCase();
  if (pageType === 'comparison') return 'comparison';
  const text = normalizeText([page.primary_query, ...(page.supporting_queries || []), page.title].join(' | '));
  for (const [family, config] of Object.entries(familyMap)) {
    const patterns = (config.query_patterns || []).map(normalizeText);
    if (patterns.some((pattern) => pattern && text.includes(pattern))) return family;
  }
  if (pageType === 'scenario') return 'eligibility_or_claim';
  return 'choose_or_best';
}

function requiredTopModuleForFamily(family) {
  return familyMap[family]?.required_top_module || 'top_checklist';
}

// The title ("Demand Letter vs Lawsuit") names the two sides cleanly; the
// primary query wraps them in a question ("How should someone compare demand
// letter vs lawsuit in an equine legal situation?"), and splitting that on "vs"
// put the whole question into the published answer: "How should someone
// compare demand letter and lawsuit in an equine legal situation? are not
// interchangeable." Try the title first and strip the question frame.
function comparisonSides(page) {
  for (const source of [page.title, page.primary_query]) {
    const raw = String(source || '')
      .replace(/^\s*how (?:should|do|can) (?:someone|i|you|we) compare\s+/i, '')
      .replace(/\s+(?:in|for) an? [^?]*\?*\s*$/i, '')
      .replace(/[?.!]+\s*$/, '')
      .trim();
    const match = raw.split(/\s+vs\.?\s+/i);
    if (match.length >= 2 && match[0] && match[1]) {
      return { left: sentenceCase(match[0]), right: sentenceCase(match.slice(1).join(' vs ')) };
    }
    // "Do I need both a waiver and insurance ..." published "option one and
    // option two are not interchangeable" before this.
    const both = raw.match(/\bboth\s+(.+?)\s+and\s+(.+)$/i);
    if (both) return { left: sentenceCase(both[1]).replace(/^\w/, (c) => c.toUpperCase()), right: sentenceCase(both[2]) };
  }
  return { left: 'option one', right: 'option two' };
}

function comparisonRows(page) {
  const sides = comparisonSides(page);
  const lenses = lensesFor(page);
  return [
    ...lenses.map((l) => [l.ask, l.check]),
    ['What should you check before choosing?', `Check whether ${sides.left} or ${sides.right}, as written, answers each of these questions for the real arrangement.`]
  ];
}

// The visible FAQ of a query page: the page's own checks, each asked as a
// question and answered in 40 to 60 words (Search Readiness b5).
function lensFaq(page) {
  const lenses = [...lensesFor(page)];
  const cluster = CLUSTER_LENS[page.cluster] || DEFAULT_LENS;
  for (const extra of [cluster, DEFAULT_LENS]) {
    if (lenses.length + (isComparison(page) ? 1 : 0) < 3 && !lenses.some((l) => l.ask === extra.ask)) lenses.push(extra);
  }
  const faq = lenses.map((l) => ({ question: l.ask, answer: `${l.check} ${l.more}` }));
  if (isComparison(page)) {
    const [question, answer] = comparisonRows(page).at(-1);
    faq.push({ question, answer: `${answer} Put the two side by side, mark which of the points above each one covers in writing, and list every point that neither one answers before anything is signed or paid.` });
  }
  return faq;
}

// Some stored queries wrap a page's own question in a second one ("What equine
// legal issues should someone consider in Do I Need ...?"). Readers get the
// question itself.
function plainQuestion(query) {
  return String(query || '').replace(/^what equine legal issues should someone consider in\s+(?=(?:do|does|can|what|is|are|should|how|who|when|am|will)\b.*\?\s*$)/i, '');
}

function quickAnswerForPage(page) {
  const pageType = String(page.page_type || '').toLowerCase();
  if (pageType === 'comparison') {
    const { left, right } = comparisonSides(page);
    return `Short answer: ${left} and ${right} are not interchangeable. ${lensesFor(page)[0].check}`;
  }
  if (pageType === 'scenario') {
    return `Short answer: Do not guess; start from the record. ${lensesFor(page)[0].check}`;
  }
  const stem = sentenceCase(plainQuestion(page.primary_query || page.title));
  // The next sentence stands on its own: a title or a question cannot be its subject.
  // It ends on the page's own check; the which-state check is the last resort,
  // because it opens every state page the same way.
  const lenses = lensesFor(page);
  const own = lenses.find((l) => l.id !== 'state') || lenses[0];
  const opening = `${/[.?!]$/.test(stem) ? stem : `${stem}.`} Custom or a verbal understanding alone usually does not settle this.`;
  return `Short answer: ${opening} ${own.check}`;
}

// records: the caller prints the checks itself, as the page's FAQ, so the module
// lists what to gather for them instead of repeating the questions.
function renderModule(page, { records = false } = {}) {
  const family = detectQueryFamily(page);
  const moduleType = requiredTopModuleForFamily(family);
  const titleMap = {
    top_checklist: 'What should you check before deciding?',
    top_red_flags_block: 'Which red flags should you look for first?',
    top_comparison_table: 'How do the two compare?',
    top_cost_table: 'What drives the cost and value?',
    top_timeline: 'What happens, and in what order?',
    top_decision_tree: 'Is the answer yes, no or it depends?',
    top_question_script: 'What should you ask before acting?',
    top_verdict_block: 'What is the bottom line?'
  };
  // The marker stays the family's module type; the rows are the page's own, so
  // only a comparison keeps the family's heading.
  const scenario = String(page.page_type || '').toLowerCase() === 'scenario';
  const heading = isComparison(page) ? (titleMap[moduleType] || 'How do the two compare?')
    : scenario ? 'Which questions settle this situation?' : 'Which questions settle this?';
  let inner;
  let title = heading;
  const table = (head, rows) => `<table><thead><tr><th>${head[0]}</th><th>${head[1]}</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
  if (records) {
    title = isComparison(page) ? 'Which records do you need to compare the two?' : 'Which records should you gather?';
    const rows = [...new Map(lensesFor(page).flatMap((l) => l.records))];
    inner = table(['Record to gather', 'What to look for'], rows);
  } else {
    inner = table(isComparison(page) ? ['Decision lens', 'What to check'] : ['Question to settle', 'What to check'],
      isComparison(page) ? comparisonRows(page) : lensRows(page));
  }
  return {
    queryFamily: family,
    moduleType,
    html: `<section class="answer-shape-module" data-answer-shape="${esc(moduleType)}" data-query-family="${esc(family)}" data-checks="${esc(lensesFor(page).map((l) => l.label).join('|'))}"><span class="eyebrow">At a glance</span><h2>${esc(title)}</h2>${inner}</section>`
  };
}

module.exports = { detectQueryFamily, requiredTopModuleForFamily, renderModule, comparisonSides, quickAnswerForPage, plainQuestion, lensFaq };
