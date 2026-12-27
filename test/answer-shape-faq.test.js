'use strict';
// Search Readiness q1 (24 and 26 Dec 2026): a query page answers its
// own checks as a visible FAQ, and names that FAQ and its opening as speakable.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { renderModule, lensFaq, quickAnswerForPage } = require('../scripts/lib/answer_shape');
const { renderLayout } = require('../scripts/lib/render_page');

const page = { page_type: 'scenario', title: 'A boarding agreement does not mention emergency care. What now?', slug: '/scenario/x/', cluster: 'boarding-training-and-barn-operations' };

test('the FAQ holds at least three questions and the top module lists records without repeating them', () => {
  const faq = lensFaq(page);
  assert.ok(faq.length >= 3, `only ${faq.length} questions`);
  const short = renderModule(page, { records: true }).html;
  assert.match(short, /Record to gather/);
  for (const f of faq) {
    assert.ok(!short.includes(f.question), 'question printed twice');
    assert.ok(!short.includes(f.answer), 'answer printed twice');
  }
});

test('a page with only two checks of its own still answers three', () => {
  const two = lensFaq({ page_type: 'scenario', title: 'A minor was involved', slug: '/scenario/y/', cluster: 'boarding-training-and-barn-operations' });
  assert.strictEqual(two.length, 3);
});

test('a caller that prints no FAQ keeps the answers in the module', () => {
  assert.ok(renderModule(page).html.includes(lensFaq(page)[0].question));
});

test('speakable names only the parts the page has', () => {
  const selectors = (body) => JSON.parse(renderLayout({ title: 'T', description: 'D', url: '/x/', body }).match(/"cssSelector":(\[[^\]]*\])/)?.[1] || '[]');
  assert.deepStrictEqual(selectors('<h1>T</h1><p class="site-definition">D</p><section class="accordion-section faq-accordion"></section>'), ['.site-definition', '.faq-accordion']);
  assert.deepStrictEqual(selectors('<h1>T</h1><section class="quick-answer-block"><p>A</p></section>'), ['.quick-answer-block p']);
  assert.deepStrictEqual(selectors('<h1>T</h1><p>A</p>'), []);
});

test('a state page answers its own checks, not the shared red-flag list', () => {
  const state = { page_type: 'state', title: 'Do I Need Warning Signs in North Carolina?', slug: '/state/north-carolina/do-i-need-warning-signs/', cluster: 'state-specific' };
  const module_ = renderModule(state, { records: true }).html;
  assert.ok(lensFaq(state).some((f) => f.question.startsWith('Does the state have an equine activity statute')), 'the page’s own question is missing');
  assert.ok(!module_.includes('Red flag'), 'the shared list is back');
  assert.ok(module_.includes('data-checks="which state’s rules apply|what the state’s equine activity statute asks for"'));
  const quick = quickAnswerForPage(state);
  assert.ok(quick.endsWith('use that wording.'), quick);
});

test('the built state page shows that FAQ', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'state', 'north-carolina', 'do-i-need-warning-signs', 'index.html'), 'utf8');
  assert.match(html, /faq-accordion[\s\S]*<summary><h3>Does the state have an equine activity statute/);
});
