'use strict';
// Search Readiness q1 (24 Dec 2026): a comparison or scenario page answers its
// own checks as a visible FAQ, and names that FAQ and its opening as speakable.
const test = require('node:test');
const assert = require('node:assert');
const { renderModule, lensFaq } = require('../scripts/lib/answer_shape');
const { renderLayout } = require('../scripts/lib/render_page');

const page = { page_type: 'scenario', title: 'A boarding agreement does not mention emergency care. What now?', slug: '/scenario/x/', cluster: 'boarding-training-and-barn-operations' };

test('the FAQ holds at least three questions and the top module lists them without repeating the answers', () => {
  const faq = lensFaq(page);
  assert.ok(faq.length >= 3, `only ${faq.length} questions`);
  const short = renderModule(page, { questionsOnly: true }).html;
  for (const f of faq) {
    assert.ok(short.includes(f.question));
    assert.ok(!short.includes(f.answer), 'answer printed twice');
  }
});

test('a page with only two checks of its own still answers three', () => {
  const two = lensFaq({ page_type: 'scenario', title: 'A minor was involved', slug: '/scenario/y/', cluster: 'boarding-training-and-barn-operations' });
  assert.strictEqual(two.length, 3);
});

test('a caller that prints no FAQ keeps the answers in the module', () => {
  assert.ok(renderModule(page).html.includes(lensFaq(page)[0].answer));
});

test('speakable names only the parts the page has', () => {
  const selectors = (body) => JSON.parse(renderLayout({ title: 'T', description: 'D', url: '/x/', body }).match(/"cssSelector":(\[[^\]]*\])/)?.[1] || '[]');
  assert.deepStrictEqual(selectors('<h1>T</h1><p class="site-definition">D</p><section class="accordion-section faq-accordion"></section>'), ['.site-definition', '.faq-accordion']);
  assert.deepStrictEqual(selectors('<h1>T</h1><section class="quick-answer-block"><p>A</p></section>'), ['.quick-answer-block p']);
  assert.deepStrictEqual(selectors('<h1>T</h1><p>A</p>'), []);
});
