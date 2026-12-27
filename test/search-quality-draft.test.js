'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const q = require('../scripts/lib/search_quality_draft');
const queue = require('../scripts/search_loop/owner_queue');

test('quality repair is inert until the same admin queue approves it, and revoke restores the original', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hlg-quality-'));
  const cwd = process.cwd();
  const forced = process.env.PREVIEW_SITE_CHANGES;
  delete process.env.PREVIEW_SITE_CHANGES;
  fs.mkdirSync(path.join(root, 'data/site_changes'), {recursive:true});
  fs.writeFileSync(path.join(root, 'data/site_changes/queue.json'), JSON.stringify({changes:[{id:q.CHANGE,status:'pending',queued_at:'2026-11-03'}]}));
  process.chdir(root);
  try {
    for (const p of q.intents) {
      const title = ({'purchase-contract':'Do I need a contract to buy a horse?', 'lease-unsoundness':'A leased horse became unsound. Who pays?', 'demand-letter':'I received a demand letter. What should I do first?', 'trainer-owner-liability':'Trainer Liability vs Owner Liability'})[p.id];
      assert.equal(q.profileFor(title), p);
      const body = `<header><h1>${title}</h1><p>Old generic copy.</p></header><section class="answer-shape-module" data-query-family="comparison" data-answer-shape="top_comparison_table"><p>generic</p></section><a href="/leases/">Lease guides</a><a href="/leases/">Lease guides again</a><section class="routing-block" data-editable-zone="routing_block"><p>Educational only; not legal advice.</p></section>`;
      const input = {body,title,url:'/some-other-route/'};
      assert.equal(q.improveBody(input).body,body,'pending changes nothing, including unlisted URLs');
      const preview = q.improveBody({...input,preview:true}).body;
      assert.ok(preview.includes(p.lead));
      assert.ok(!preview.includes('Old generic copy'));
      assert.ok(preview.includes('data-answer-shape="top_comparison_table"'));
      assert.ok(preview.includes('data-editable-zone="routing_block"'), 'the original routing and disclaimer survive');
      assert.equal((preview.match(/href="\/leases\/"/g)||[]).length,1,'navigation destination survives once');
      assert.equal((preview.match(/<h1>/g)||[]).length,1);
    }
    queue.decide([`change:${q.CHANGE}`],'approve');
    const body='<h1>A leased horse became unsound. Who pays?</h1>';
    const after=q.improveBody({body,url:'/not-a-sample/'});
    assert.notEqual(after.body,body);
    const decided=JSON.parse(fs.readFileSync('data/site_changes/queue.json')).changes[0].decided_at;
    assert.equal(after.dateModified,decided,'actual approval date, not queued date or a rolling freshness claim');
    queue.decide([`change:${q.CHANGE}`],'reject');
    assert.equal(q.improveBody({body,url:'/not-a-sample/'}).body,body);
    assert.equal(q.improveBody({body:'<h1>Unrelated question</h1>',url:'/unrelated/'}).body,'<h1>Unrelated question</h1>');
  } finally { if (forced === undefined) delete process.env.PREVIEW_SITE_CHANGES; else process.env.PREVIEW_SITE_CHANGES = forced; process.chdir(cwd); fs.rmSync(root,{recursive:true,force:true}); }
});


test('an actual modification date does not invent an original publication date', () => {
  const {writeJsonLd} = require('../scripts/lib/write_jsonld');
  const doc = JSON.parse(writeJsonLd('article','Example','Example description','/example/',{dateModified:'2026-11-03'}));
  const nodes=doc['@graph'].filter(n=>n['@type']==='Article'||n['@type']==='WebPage');
  assert.equal(nodes.length,2);
  for(const node of nodes){
    assert.equal(node.dateModified,'2026-11-03');
    assert.equal('datePublished' in node,false);
  }
});

test('editorial, hub and section pages get the publisher line and keep the real title in every sentence, only once approved', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hlg-quality-ed-'));
  const cwd = process.cwd();
  const forced = process.env.PREVIEW_SITE_CHANGES;
  delete process.env.PREVIEW_SITE_CHANGES;
  fs.mkdirSync(path.join(root, 'data/site_changes'), {recursive:true});
  fs.writeFileSync(path.join(root, 'data/site_changes/queue.json'), JSON.stringify({changes:[{id:q.SHAPE,status:'pending',queued_at:'2026-11-03'}]}));
  process.chdir(root);
  try {
    const t = 'What Happens If a Horse Sale Goes Wrong';
    const body = `<nav><a href="/">Home</a> · <span>${t}</span></nav><header class="content-header"><span class="eyebrow">Insight · 2026-05-07</span><h1>Money, possession, and risk transfer for ${t}</h1></header>
<section class="quick-answer-block"><h2>Quick answer</h2><p><strong>The practical question behind ${t} is not answered safely by repeating a general overview.</strong></p></section>
<article><p>&lt;!-- UNIQUE_SELF_HEAL_START --&gt;</p> <h2>Decision sequence</h2><ol><li>Define the narrow decision: what must be decided about <strong>${t}</strong> before anyone acts?</li></ol>
<p>Imagine one operational detail tied to <strong>${t}</strong>.</p><table><tr><td>Names and signature authority tied to ${t}</td></tr></table>
<ul><li><a href="/insights/x/">${t}</a></li></ul></article>`;
    const input = {body, title: t, url: '/insights/2026-05-07/a-plain-english-note/'};
    assert.equal(q.improveBody(input).body, body, 'pending: byte-identical');
    const out = q.improveBody({...input, preview: true});
    const visible = out.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.equal((visible.match(new RegExp(t, 'gi')) || []).length, (body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(new RegExp(t, 'gi')) || []).length, 'the real title stays everywhere it was');
    assert.doesNotMatch(visible, /\bthis (topic|question)\b/i, 'no stand-in replaces the title');
    assert.match(out.body, /<h1>Money, possession, and risk transfer for What Happens If a Horse Sale Goes Wrong<\/h1>/, 'the H1 is kept');
    assert.match(out.body, /<a href="\/insights\/x\/">What Happens If a Horse Sale Goes Wrong<\/a>/, 'link labels are kept');
    assert.match(out.body, /rel="author">Wise Covington PLLC<\/a> · Updated <time datetime="2026-12-27">/);
    assert.ok(!out.body.includes('UNIQUE_SELF_HEAL'), 'the leaked marker is gone');
    assert.equal(out.dateModified, q.SHAPE_REVISED);
    // Negative: a page outside the content sections is untouched.
    assert.equal(q.improveBody({...input, url: '/about/', preview: true}).body.includes('rel="author"'), false);
    assert.equal(q.dedupeTopic, undefined, "the repeat trimmer is gone");
  } finally { if (forced === undefined) delete process.env.PREVIEW_SITE_CHANGES; else process.env.PREVIEW_SITE_CHANGES = forced; process.chdir(cwd); fs.rmSync(root,{recursive:true,force:true}); }
});

test('the reshape goes live on its own; the new topic writing waits for the owners', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hlg-quality-split-'));
  const cwd = process.cwd();
  const forced = process.env.PREVIEW_SITE_CHANGES;
  delete process.env.PREVIEW_SITE_CHANGES;
  fs.mkdirSync(path.join(root, 'data/site_changes'), {recursive:true});
  fs.writeFileSync(path.join(root, 'data/site_changes/queue.json'), JSON.stringify({changes:[
    {id:q.SHAPE,status:'approved',queued_at:'2026-11-03',decided_at:'2026-11-07',approved_by:'Sequoia Taylor (site manager)'},
    {id:q.CHANGE,status:'pending',queued_at:'2026-11-03'}]}));
  process.chdir(root);
  try {
    const title = 'A leased horse became unsound. Who pays?';
    const lease = q.intents.find(p => p.id === 'lease-unsoundness');
    const body = `<header class="content-header"><span class="eyebrow">Scenario page</span><h1>${title}</h1><p class="muted">General educational information for equestrians.</p></header>`;
    const live = q.improveBody({body, title, url:'/scenario/a-leased-horse-became-unsound-who-pays/'});
    assert.match(live.body, /rel="author">Wise Covington PLLC<\/a> · Updated <time datetime="2026-11-07">/, 'dated the day it went live');
    assert.equal(live.dateModified, '2026-11-07');
    for (const p of q.intents) {
      assert.ok(!live.body.includes(p.lead), 'no new topic writing while the owners have not approved it');
      assert.ok(!live.body.includes(p.source.replace(/&/g, '&amp;')) || p.source === 'https://wisecovington.com', 'no new legal source while pending');
    }
    assert.ok(!/ncleg\.gov/.test(live.body));
    // The owners approve the topic writing through the same queue: it then replaces the template.
    queue.decide([`change:${q.CHANGE}`], 'approve');
    const after = q.improveBody({body, title, url:'/scenario/a-leased-horse-became-unsound-who-pays/'});
    assert.ok(after.body.includes(lease.lead));
    // Revoking the reshape alone leaves an unrelated page byte-identical.
    const sc = JSON.parse(fs.readFileSync('data/site_changes/queue.json'));
    sc.changes[0].status = 'declined';
    fs.writeFileSync('data/site_changes/queue.json', JSON.stringify(sc));
    const other = body.replace(title, 'Can a barn keep a horse for unpaid board?');
    assert.equal(q.improveBody({body: other, title: 'x', url:'/scenario/other/'}).body, other);
  } finally { if (forced === undefined) delete process.env.PREVIEW_SITE_CHANGES; else process.env.PREVIEW_SITE_CHANGES = forced; process.chdir(cwd); fs.rmSync(root,{recursive:true,force:true}); }
});

test('new claims never go live on the site manager\'s approval: only the owners approve the topic writing', () => {
  const {readQueue} = require('../scripts/lib/site_changes');
  const changes = readQueue(path.join(__dirname, '..')).changes;
  const topics = changes.find(c => c.id === q.CHANGE);
  const shape = changes.find(c => c.id === q.SHAPE);
  assert.ok(topics && shape, 'both rows are in the real queue');
  assert.ok(!(topics.status === 'approved' && /site manager/i.test(topics.approved_by || '')), 'the topic writing is approved only by the owners in /admin/');
  if (shape.status === 'approved') assert.match(shape.decided_at || '', /^\d{4}-\d{2}-\d{2}$/, 'the reshape carries its real go-live date');
});

test('the shared checklist lives on one page once the reshape is approved, and the insight opening grows from its own paragraph', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hlg-quality-checklist-'));
  const cwd = process.cwd();
  const forced = process.env.PREVIEW_SITE_CHANGES;
  delete process.env.PREVIEW_SITE_CHANGES;
  fs.mkdirSync(path.join(root, 'data/site_changes'), {recursive:true});
  const setQueue = (status) => fs.writeFileSync(path.join(root, 'data/site_changes/queue.json'), JSON.stringify({changes:[{id:q.SHAPE,status,queued_at:'2026-11-03',decided_at:'2026-11-07'}]}));
  setQueue('pending');
  // renderLayout reads the site config, templates and the one action from cwd.
  for (const rel of ['data/system/config.json', 'data/entities', 'data/firm', 'search-loop.config.json', 'templates', 'config']) fs.cpSync(path.join(cwd, rel), path.join(root, rel), {recursive: true});
  // write_pages.js reads repo data relative to cwd only at build time; requiring it here is side-effect free.
  const { SHARED_CHECKLIST } = require('../scripts/build/write_pages');
  const { writeSharedChecklist } = require('../scripts/build/write_shared_checklist');
  process.chdir(root);
  try {
    const dist = path.join(root, 'dist');
    assert.equal(writeSharedChecklist(dist), null, 'no shared page while pending');
    setQueue('approved');
    // The shared page holds each checklist section's text exactly once.
    const html = fs.readFileSync(path.join(writeSharedChecklist(dist), 'index.html'), 'utf8');
    for (const sec of Object.values(SHARED_CHECKLIST)) {
      const firstItem = sec.match(/<(?:td|li|p)>([^<]{20,})</)[1];
      assert.equal(html.split(firstItem).length - 1, 1, `on the shared page once: ${firstItem.slice(0, 40)}`);
    }
    // Insight opening: the quick answer takes the next sentences of the page's own first paragraph, up to 60 words.
    const para = 'The practical question here is not answered by a general overview. This version focuses on risk. A responsible first pass separates the parties, documents, timing, money, possession, communications, and state-specific facts before anyone treats a generic answer as a legal conclusion. A fourth sentence that would take the opening well past sixty words, because it keeps going about records, timelines, invoices, messages and every other document a reader might gather, is never added.';
    const ed = `<header class="content-header"><h1>Do I need a contract?</h1></header><section class="quick-answer-block" data-answer-summary="true"><h2>Quick answer</h2><p><strong>The practical question here is not answered by a general overview. This version focuses on risk.</strong></p></section><article><h2>Citation-ready answer</h2>\n<p>${para}</p></article>`;
    const opened = q.improveBody({body: ed, title: 'Do I need a contract?', url: '/insights/2026-04-25/x/'}).body;
    const qa = opened.match(/quick-answer-block[\s\S]*?<strong>([\s\S]*?)<\/strong>/)[1];
    const n = qa.split(/\s+/).length;
    assert.ok(n >= 40 && n <= 60, `opening is 40-60 words (${n})`);
    assert.ok(para.startsWith(qa), 'only the page\'s own sentences, in order: ' + qa);
    const other = ed.replace(para, 'A different paragraph that does not begin with the quick answer.');
    assert.equal(q.improveBody({body: other, title: 'Do I need a contract?', url: '/insights/2026-04-25/x/'}).body.includes('A responsible first pass'), false, 'nothing borrowed from elsewhere');
  } finally { if (forced === undefined) delete process.env.PREVIEW_SITE_CHANGES; else process.env.PREVIEW_SITE_CHANGES = forced; process.chdir(cwd); fs.rmSync(root,{recursive:true,force:true}); }
});

test('built query pages link the shared checklist once and repeat none of its sections', () => {
  for (const route of ['scenario/a-boarding-agreement-does-not-mention-emergency-care-what-now', 'compare/trademark-vs-llc-name-horse-business', 'state/north-carolina/do-i-need-warning-signs']) {
    const html = fs.readFileSync(path.join(__dirname, '..', 'dist', route, 'index.html'), 'utf8');
    assert.equal(html.split(`href="${q.CHECKLIST_URL}"`).length - 1, 1, route);
    assert.ok(!/<h2>(Fast triage framework|What to gather before you act|What not to do|Common mistakes)<\/h2>/.test(html), route);
    assert.ok(!html.includes('class="signal-block"'), route);
  }
});

test('a dated editorial page opens on the definition of the subject its title names, and nothing else changes', () => {
  const body = '<header class="content-header"><h1>Do I Need a Contract to Sell a Horse?</h1></header><p>Own words.</p>';
  const out = q.improveBody({body, title: 'x', url: '/insights/2026-04-24/x/'});
  const def = out.body.match(/<\/h1><p class="site-definition">([^<]*)<\/p>/)[1];
  const n = def.split(/\s+/).length;
  assert.ok(n >= 40 && n <= 60 && /\bis\b/.test(def), `${n}: ${def}`);
  assert.ok(out.body.endsWith('<p>Own words.</p>'));
  assert.equal(out.dateModified, q.SHAPE_REVISED);
  assert.ok(!q.improveBody({body, title: 'x', url: '/about/'}).body.includes('site-definition'));
});
