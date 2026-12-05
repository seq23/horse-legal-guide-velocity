#!/usr/bin/env node
'use strict';
/**
 * Zero-paid-LLM guard. Owner policy, 11 Oct 2026: "nothing should be paid ...
 * cut the probes and make them free." Fails red when:
 *   A. config/llm_routing.json allows cost / paid fallback, or lists models, a
 *      pricing snapshot or an endpoint of its own (models come only from the
 *      model plan, boss-os chains.json, read by search-loop/free-reader), or the
 *      router stops reading the plan through that reader or names a model;
 *   B. any script talks to a model provider directly instead of through the
 *      free router - unless it is a registered paid probe lane that carries
 *      paidProbeGate / paid_probe_gate;
 *   C. a free-router consumer stops importing the router;
 *   D. a probe lane workflow has a schedule, lacks confirm_paid (default
 *      false), or lacks the refusing named-stop step; any other workflow
 *      invokes a probe script or sets CONFIRM_PAID;
 *   E. a scheduled workflow passes a model key other than OPENROUTER_API_KEY,
 *      or passes OPENROUTER_API_KEY anywhere but a step that runs a registered
 *      free-router consumer;
 *      (One caller is not a step: the shared search-loop engine,
 *      seq23/search-loop, called as a reusable job. Its own model route is
 *      $0-only - max_cost_usd 0, no paid fallback, a non-zero usage.cost fails
 *      loud - so its job may receive OPENROUTER_API_KEY in its secrets: block.
 *      No other model key may reach it.)
 *   F. the real router, on a stub plan and a stubbed provider, does not end in
 *      the named stops (NO_FREE_MODEL, FREE_MODEL_KEY_MISSING,
 *      MODEL_PLAN_UNREADABLE), or does not throw PaidCostError on a reported
 *      cost or an answer from a model off the plan.
 * Usage: node validate_zero_paid_llm.js [repo-root]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || process.cwd());
const problems = [];
const fail = (m) => problems.push(m);
const rel = (p) => path.relative(ROOT, p);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

const PROVIDER_URL = /openrouter\.ai\/api|generativelanguage\.googleapis\.com|api\.openai\.com\/v1|api\.anthropic\.com|api\.perplexity\.ai/;
const PAID_MODEL_SLUG = /\b(anthropic\/claude[\w.-]*|openai\/gpt[\w.-]*|google\/gemini[\w.-]*|perplexity\/[\w.-]+)\b/;
const OTHER_MODEL_KEYS = /\b(GEMINI_API_KEY|GOOGLE_GEMINI_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|PERPLEXITY_API_KEY)\b/;
// The shared search-loop engine as a reusable job (its route is $0-only).
const ENGINE_CALLER = /^\s+uses:\s*seq23\/search-loop\/\.github\/workflows\/search-loop\.yml@v\d+(?:\.\d+\.\d+)?\s*$/m;
const ROUTERS = ['scripts/llm/free_router.js', 'scripts/llm/free_router.py'];

// ---------------------------------------------------------------- A. config
let cfg = null;
try { cfg = JSON.parse(read('config/llm_routing.json')); } catch (e) { fail(`config/llm_routing.json unreadable: ${e.message}`); }
if (cfg) {
  const pol = cfg.policy || {};
  if (pol.max_cost_usd !== 0) fail('policy.max_cost_usd must be exactly 0');
  if (pol.paid_fallback !== false) fail('policy.paid_fallback must be false');
  // Models come only from the model plan (boss-os src/shared/models/chains.json), read by
  // search-loop/free-reader. A model list, pricing snapshot or endpoint here would be a
  // second source of model truth: refused.
  for (const k of ['models', 'free_models', 'pricing_snapshot', 'endpoint']) if (k in cfg) fail(`config/llm_routing.json lists "${k}": the model plan is the only model list; remove it`);
}
const lanes = (cfg && cfg.paid_probe_lanes) || [];
const consumers = (cfg && cfg.free_router_consumers) || [];
for (const r of ROUTERS.filter(exists)) {
  const src = read(r);
  if (!/import\('search-loop\/free-reader'\)|from 'search-loop\/free-reader'|search-loop\/bin\/free-read\.mjs/.test(src)) fail(`${r} does not read the model plan through search-loop/free-reader`);
  if (PROVIDER_URL.test(src) || /['"][\w.-]+\/[\w.-]+:free['"]/.test(src)) fail(`${r} names a provider endpoint or model of its own; the model plan is the only model list`);
}
if (!exists(ROUTERS[0]) && !exists(ROUTERS[1])) fail('no free router found under scripts/llm/');

// ------------------------------------------------------- B/C. script scan
const SCAN_DIRS = ['scripts', 'distribution_scripts', '.github/scripts', '_ops', 'functions'];
const files = [];
const walk = (d) => {
  if (!exists(d)) return;
  for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(c?js|mjs|py|sh|ts)$/.test(e.name)) files.push(p);
  }
};
SCAN_DIRS.forEach(walk);
const laneScripts = new Set(lanes.map((l) => l.script));
for (const f of files) {
  if (ROUTERS.includes(f) || /validate_zero_paid_llm/.test(f) || /(^|\/)tests?\//.test(f) || /test_[^/]*$/.test(f)) continue;
  const src = read(f);
  if (!PROVIDER_URL.test(src)) continue;
  if (laneScripts.has(f)) continue;
  fail(`${f} calls a model provider directly; route it through scripts/llm/free_router or register it as a paid probe lane`);
}
for (const l of lanes) {
  if (!exists(l.script)) { fail(`probe lane script missing: ${l.script}`); continue; }
  if (!/paidProbeGate\(|paid_probe_gate\(/.test(read(l.script))) fail(`probe lane ${l.script} has no paid-probe gate`);
}
for (const c of consumers) {
  if (!exists(c.script)) { fail(`free-router consumer missing: ${c.script}`); continue; }
  const src = read(c.script);
  if (!/free_router/.test(src)) fail(`free-router consumer ${c.script} does not use the free router`);
  if (PROVIDER_URL.test(src)) fail(`free-router consumer ${c.script} also calls a provider directly`);
}

// ------------------------------------------------------------ D/E. workflows
const wfDir = '.github/workflows';
const wfs = exists(wfDir) ? fs.readdirSync(path.join(ROOT, wfDir)).filter((f) => /\.ya?ml$/.test(f)).map((f) => `${wfDir}/${f}`) : [];
const pkgScripts = exists('package.json') ? (JSON.parse(read('package.json')).scripts || {}) : {};
const aliasesFor = (script) => Object.entries(pkgScripts).filter(([, v]) => String(v).includes(script)).map(([k]) => k);
const invokes = (text, script) => text.includes(script) || aliasesFor(script).some((a) => new RegExp(`npm run ${a.replace(/[:.]/g, '\\$&')}(\\s|$|")`, 'm').test(text));
const laneWorkflows = new Set(lanes.map((l) => l.workflow));
const consumerTokens = [...ROUTERS, ...consumers.flatMap((c) => [c.script, ...(c.invoked_by || [])])];

function stepOf(lines, i) {
  const ind = lines[i].search(/\S/);
  let stepsLine = -1;
  for (let j = i; j >= 0; j--) if (/^\s*steps:\s*$/.test(lines[j])) { stepsLine = j; break; }
  if (stepsLine < 0) return null;
  for (let j = i; j > stepsLine; j--) {
    const m = /^(\s*)- /.exec(lines[j]);
    if (m && m[1].length < ind) {
      if (lines.slice(stepsLine + 1, j).some((l) => /^\s{2}\S[^:]*:\s*$/.test(l))) return null;
      let k = j + 1;
      while (k < lines.length && !(lines[k].trim() && lines[k].search(/\S/) <= m[1].length)) k++;
      return lines.slice(j, k).join('\n');
    }
  }
  return null;
}

for (const wf of wfs) {
  const text = read(wf);
  const scheduled = /^\s*schedule:/m.test(text);
  const isLane = laneWorkflows.has(wf);
  if (isLane) {
    if (scheduled) fail(`${wf} is a paid probe lane and has a schedule`);
    const lns = text.split('\n');
    const ci = lns.findIndex((l) => /^\s+confirm_paid:\s*$/.test(l));
    const block = ci < 0 ? [] : lns.slice(ci + 1, ci + 7).filter((l, k, arr) => arr.slice(0, k + 1).every((x) => x.search(/\S/) > lns[ci].search(/\S/) || !x.trim()));
    if (!block.some((l) => /^\s+default:\s*false\s*$/.test(l))) fail(`${wf} lacks a confirm_paid input defaulting to false`);
    if (!/NAMED_STOP: PAID_PROBE_DISABLED_BY_OWNER_POLICY/.test(text) || !/inputs\.confirm_paid/.test(text)) fail(`${wf} lacks the step that refuses with a named stop unless confirm_paid is true`);
    continue;
  }
  for (const l of lanes) if (invokes(text, l.script)) fail(`${wf} invokes probe lane ${l.script}; only its confirm_paid workflow may`);
  if (/CONFIRM_PAID/.test(text)) fail(`${wf} sets CONFIRM_PAID outside a probe lane workflow`);
  if (!scheduled) continue;
  if (PAID_MODEL_SLUG.test(text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n'))) fail(`${wf} is scheduled and names a paid model (${text.match(PAID_MODEL_SLUG)[1]})`);
  // The search-loop engine's Gemini lane is $0 only with the vetted no-billing key: the one line
  // `GEMINI_API_KEY: ${{ secrets.SEARCH_LOOP_GEMINI_API_KEY }}` in an engine caller is that lane.
  // Any other Gemini/OpenAI/Anthropic/Perplexity key, or that line outside an engine caller, fails.
  const engineCaller = /^\s+uses:\s*seq23\/search-loop\/\.github\/workflows\/search-loop\.yml@v\d+(?:\.\d+\.\d+)?\s*$/m.test(text);
  const keyText = engineCaller ? text.split('\n').filter((l) => !/^\s+GEMINI_API_KEY:\s*\$\{\{\s*secrets\.SEARCH_LOOP_GEMINI_API_KEY\s*\}\}\s*$/.test(l)).join('\n') : text;
  if (OTHER_MODEL_KEYS.test(keyText)) fail(`${wf} is scheduled and passes a non-router model key (${keyText.match(OTHER_MODEL_KEYS)[1]})`);
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (!/OPENROUTER_API_KEY/.test(line) || /^\s*#/.test(line)) return;
    const step = stepOf(lines, i);
    if (!step && ENGINE_CALLER.test(text) && /^\s+OPENROUTER_API_KEY:\s*\$\{\{\s*secrets\.OPENROUTER_API_KEY\s*\}\}\s*$/.test(line)) return;
    if (!step) { fail(`${wf}:${i + 1} passes OPENROUTER_API_KEY at job/workflow level; scope it to the free-router step`); return; }
    if (!consumerTokens.some((t) => invokes(step, t) || step.includes(t))) fail(`${wf}:${i + 1} passes OPENROUTER_API_KEY to a step that runs no registered free-router consumer`);
  });
}

// ------------------------------------------------- F. router behaviour
// The real router and the real shared reader, on a stub plan and a stubbed provider, so
// these cases never depend on the network.
async function routerCases() {
  const { freeChat, checkPlan, policyErrors, reader } = require(path.join(ROOT, 'scripts/llm/free_router.js'));
  const { resetFreeReader, PaidCostError } = await reader();
  const FREE = 'test/free-model:free';
  const plan = {
    version: 1, cooldownMinutes: 1, geminiKeyPool: ['ZP_TEST_GEMINI_KEY'],
    models: { gemini_free: ['gemini-test'], openrouter_free: [FREE], workers_ai: '@cf/test' },
    lanes: { gemini_free: { pay: 'free' }, openrouter_free: { pay: 'free' }, claude_api: { pay: 'capped' } },
    kinds: { 3: { name: 'reading', order: [{ lane: 'gemini_free' }, { lane: 'openrouter_free' }, { lane: 'claude_api' }] } },
  };
  const env = { OPENROUTER_API_KEY: 'k' };
  const messages = [{ role: 'user', content: 'x' }];
  const log = () => {};
  const resp = (status, body) => async () => ({ ok: status < 300, status, headers: new Headers(), json: async () => body, text: async () => JSON.stringify(body) });
  const quiet = async (fn) => { const orig = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = orig; } };
  const run = (o) => quiet(() => { resetFreeReader(); return freeChat({ messages, root: ROOT, plan, env, log, ...o }); });
  const calls = [];
  const down = async (url) => { calls.push(String(url)); return { ok: false, status: 503, headers: new Headers(), json: async () => ({ error: { message: 'down' } }), text: async () => '{}' }; };
  const r1 = await run({ fetchImpl: down });
  if (r1.ok !== false || r1.stop !== 'NO_FREE_MODEL') fail(`router: every free model down did not end in NAMED_STOP NO_FREE_MODEL (got ${r1.ok} ${r1.stop})`);
  if (!calls.length || calls.some((u) => new URL(u).hostname !== 'openrouter.ai')) fail(`router: called something other than the plan's $0 OpenRouter lane: ${calls.join(', ') || 'nothing'}`);
  let threw = false;
  try { await run({ fetchImpl: resp(200, { model: FREE, choices: [{ message: { content: 'hi' } }], usage: { cost: 0.0003 } }) }); } catch (e) { threw = e instanceof PaidCostError; }
  if (!threw) fail('router: a non-zero reported cost did not throw PaidCostError');
  threw = false;
  try { await run({ fetchImpl: resp(200, { model: 'openai/gpt-4o-mini', choices: [{ message: { content: 'hi' } }], usage: { cost: 0 } }) }); } catch (e) { threw = e instanceof PaidCostError; }
  if (!threw) fail('router: an answer from a model off the plan did not throw PaidCostError');
  const ok = await run({ fetchImpl: resp(200, { model: FREE, choices: [{ message: { content: 'hi' } }], usage: { cost: 0 } }) });
  if (ok.ok !== true || ok.model !== FREE || ok.lane !== 'openrouter_free' || ok.content !== 'hi') fail('router: a $0 answer from the plan was not returned as ok');
  let fetched = false;
  const nokey = await run({ env: {}, fetchImpl: async () => { fetched = true; return {}; } });
  if (nokey.ok !== false || nokey.stop !== 'FREE_MODEL_KEY_MISSING' || fetched) fail(`router: no key did not end in NAMED_STOP FREE_MODEL_KEY_MISSING without a network call (got ${nokey.stop}, fetched=${fetched})`);
  const noplan = await quiet(() => { resetFreeReader({ plan: true }); return freeChat({ messages, root: ROOT, env, log, fetchImpl: async () => { throw new Error('offline'); } }); });
  if (noplan.ok !== false || noplan.stop !== 'MODEL_PLAN_UNREADABLE') fail(`router: an unreadable model plan did not end in NAMED_STOP MODEL_PLAN_UNREADABLE (got ${noplan.ok} ${noplan.stop})`);
  const priced = await checkPlan({ check: async () => { throw new Error('offline'); } });
  if (priced.state !== 'FAIL') fail('router: an unreadable plan check counted as free');
  for (const bad of [{ policy: { max_cost_usd: 0.01, paid_fallback: false } }, { policy: { max_cost_usd: 0, paid_fallback: true } }, { policy: { max_cost_usd: 0, paid_fallback: false }, free_models: ['openai/gpt-4o-mini'] }]) {
    if (!policyErrors(bad).length) fail(`router: policy ${JSON.stringify(bad)} was accepted`);
  }
  // The real consumer: the PAA adapter must rethrow PaidCostError and read the reader's stop names.
  const routerMod = require(path.join(ROOT, 'scripts/llm/free_router.js'));
  const realChat = routerMod.freeChat;
  let mode = {};
  routerMod.freeChat = (o) => realChat({ ...o, root: ROOT, plan, log, ...mode });
  const adapterPath = path.join(ROOT, 'scripts/community/adapters/google_paa_adapter.js');
  delete require.cache[adapterPath];
  const adapter = require(adapterPath);
  const live = process.env.COLLECT_LIVE_SIGNALS;
  process.env.COLLECT_LIVE_SIGNALS = '1';
  const source = { source_key: 'zero_paid_test', base_url: 'https://example.com/', search_terms: ['horse lease questions'] };
  try {
    threw = false;
    mode = { env, fetchImpl: resp(200, { model: FREE, choices: [{ message: { content: 'Who pays?' } }], usage: { cost: 0.01 } }) };
    try { await quiet(() => { resetFreeReader(); return adapter.collect(source); }); } catch (e) { threw = e instanceof PaidCostError; }
    if (!threw) fail('adapter: google_paa_adapter swallowed a PaidCostError instead of failing the run');
    mode = { env: {}, fetchImpl: async () => { throw new Error('no network expected'); } };
    const nk = await quiet(() => { resetFreeReader(); return adapter.collect(source); });
    mode = { env, fetchImpl: resp(200, { model: FREE, choices: [{ message: { content: 'Who pays the vet bills on a leased horse?' } }], usage: { cost: 0 } }) };
    const good = await quiet(() => { resetFreeReader(); return adapter.collect(source); });
    if (good.status !== 'success_with_data' || !good.rows.length || good.rows[0].model !== FREE || good.rows[0].model_lane !== 'openrouter_free') fail(`adapter: a $0 plan answer did not become rows naming the plan model and lane (got ${good.status}, ${good.rows.length} rows, ${good.rows[0] && good.rows[0].model_lane})`);
    if (nk.status !== 'skipped_not_configured' || nk.error !== 'FREE_MODEL_KEY_MISSING') fail(`adapter: no key did not end skipped_not_configured / FREE_MODEL_KEY_MISSING (got ${nk.status} ${nk.error})`);
  } finally {
    routerMod.freeChat = realChat;
    if (live === undefined) delete process.env.COLLECT_LIVE_SIGNALS; else process.env.COLLECT_LIVE_SIGNALS = live;
  }
  return 11;
}

routerCases().catch((e) => { fail(`router behaviour cases crashed: ${e.message}`); return 0; }).then((cases) => {
  if (problems.length) {
    console.error(`zero-paid-llm: ${problems.length} problem(s)`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`zero-paid-llm OK: models from the model plan (kind 3) via search-loop/free-reader, ${cases} router cases, ${lanes.length} probe lane(s) dispatch-only behind confirm_paid, ${consumers.length} free-router consumer(s), ${files.length} scripts and ${wfs.length} workflows scanned.`);
});
