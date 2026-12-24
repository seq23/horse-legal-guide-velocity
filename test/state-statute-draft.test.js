'use strict';
// New legal writing for state pages stays invisible until the owners approve it.
const test = require('node:test');
const assert = require('node:assert');
const { improveBody, profileFor } = require('../scripts/lib/search_quality_draft');
const { intents, CHANGE } = require('../scripts/lib/state_statute_intents');
const queue = require('../data/site_changes/queue.json');

const titles = {
  'nc-warning-signs': 'Do I Need Warning Signs in North Carolina?',
  'nc-liability-law': 'What Does North Carolina Equine Liability Law Cover?',
  'sc-waiver': 'Do I Need a Liability Waiver in South Carolina?',
  'sc-sued-with-waiver': 'Can I Be Sued in South Carolina If I Have a Waiver?'
};

test('each state intent matches only its own page, shows in the owners\u2019 preview and stays off the site while pending', () => {
  assert.strictEqual(intents.length, 4);
  const pending = queue.changes.find((c) => c.id === CHANGE).status === 'pending';
  for (const p of intents) {
    const title = titles[p.id];
    assert.strictEqual(profileFor(title), p);
    const body = `<header class="content-header"><h1>${title}</h1><p class="muted">x</p></header>`;
    const url = '/state/x/y/';
    assert.ok(improveBody({ body, title, url, preview: true }).body.includes(p.source));
    if (pending) assert.ok(!improveBody({ body, title, url }).body.includes(p.source), `${p.id} published without approval`);
  }
});
