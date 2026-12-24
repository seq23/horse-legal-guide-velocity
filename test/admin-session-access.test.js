// The client admin's login and access control, as behaviour (restored 10 Nov
// 2026 from the cut validate_assisted_operations_e2e.mjs, hostile review):
// a signed session verifies, a wrong secret is rejected, actionPlan only
// dispatches allowlisted workflows, and empty or stale selections are refused.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.resolve(__dirname, '..', 'functions/_shared/github_admin.js')).href);
const session = { login: 'fixture-owner' };

test('a signed admin session verifies only with its own secret', async () => {
  const admin = await load();
  const signed = await admin.signPayload('fixture-secret', { purpose: 'session', exp: Math.floor(Date.now() / 1000) + 60 });
  assert.equal((await admin.verifyPayload('fixture-secret', signed))?.purpose, 'session');
  assert.equal(await admin.verifyPayload('wrong-secret', signed), null);
});

test('actionPlan dispatches only allowlisted workflows and refuses bad input', async () => {
  const admin = await load();
  const plan = admin.actionPlan('approve_selected', { ids: ['draft-fixture'] }, session);
  assert.equal(plan.workflow, 'admin-bulk-content-actions.yml');
  assert.equal(plan.inputs.action, 'approve_many');
  assert.throws(() => admin.actionPlan('approve_selected', { ids: [] }, session));
  assert.throws(() => admin.actionPlan('not_a_real_action', { ids: ['draft-fixture'] }, session));
  assert.throws(() => admin.actionPlan('set_publish_date_selected', { ids: ['draft-fixture'], publish_date: 'tomorrow' }, session));
});

test('only ids in the current editorial manifest can be dispatched', async () => {
  const admin = await load();
  const ctx = { request: new Request('https://horselegalguide.com/api/admin/action'), env: { ASSETS: { fetch: async (req) => {
    if (new URL(req.url).pathname === '/admin/editorial_manifest.json') return new Response(JSON.stringify({ items: [{ entry_id: 'draft-fixture' }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('{}', { status: 404 });
  } } } };
  assert.equal((await admin.validateSelectedIds(ctx, 'approve_selected', ['draft-fixture'])).length, 1);
  await assert.rejects(() => admin.validateSelectedIds(ctx, 'approve_selected', ['draft-stale']));
});

// 23 Dec 2026: the live sign-in answered a raw Cloudflare 500 (Error 1101).
// The route handlers are async, so an error only reaches handleAdminRoute's
// catch when they are awaited there.
test('an admin route that fails answers a readable error, never a crash', async () => {
  const admin = await load();
  const call = (segments, env = {}, init = {}) => admin.handleAdminRoute(
    { request: new Request(`https://horselegalguide.com/api/admin/${segments.join('/')}`, init), env }, segments);

  for (const route of ['login', 'callback']) {
    const response = await call(['github', route]);
    assert.equal(response.status, 503, `${route} without its settings`);
    assert.equal((await response.json()).ok, false);
  }

  const secret = 'fixture-secret';
  const signed = await admin.signPayload(secret, { login: 'fixture-owner', csrf: 'fixture-csrf', exp: Math.floor(Date.now() / 1000) + 60 });
  const headers = { cookie: `hlg_github_admin_session=${signed}`, 'x-hlg-admin-csrf': 'fixture-csrf', 'content-type': 'application/json' };
  const refused = await call(['action'], { ADMIN_SESSION_SECRET: secret, GITHUB_ADMIN_LOGINS: 'fixture-owner' },
    { method: 'POST', headers, body: JSON.stringify({ action: 'not_a_real_action' }) });
  assert.equal(refused.status, 400);
  assert.match((await refused.json()).error, /Unknown admin action/);
});

test('a configured sign-in still sends the visitor to GitHub', async () => {
  const admin = await load();
  const response = await admin.handleAdminRoute({
    request: new Request('https://horselegalguide.com/api/admin/github/login?return_to=/agency/'),
    env: { GITHUB_OAUTH_CLIENT_ID: 'fixture-id', GITHUB_OAUTH_CLIENT_SECRET: 'fixture', ADMIN_SESSION_SECRET: 'fixture-secret' },
  }, ['github', 'login']);
  assert.equal(response.status, 302);
  assert.equal(new URL(response.headers.get('location')).host, 'github.com');
});
