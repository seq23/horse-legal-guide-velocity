'use strict';
/**
 * The only door a model call may go through in this repo.
 *
 * Owner policy, 11 Oct 2026: "nothing should be paid". Which models run is the
 * model plan (boss-os src/shared/models/chains.json, her yes 4 Dec 2026), read
 * by the shared free reader (search-loop/free-reader): kind 3 (reading, short
 * answers: the demand-question lane), its $0 lanes only, first to last. This
 * file lists no models and no provider endpoint of its own, and
 * config/llm_routing.json may not either (the validator refuses one coming back).
 *
 * - It refuses to load unless config/llm_routing.json keeps max_cost_usd 0 and
 *   no paid fallback.
 * - When no free model answers it returns the reader's named stop
 *   (NO_FREE_MODEL, FREE_MODEL_KEY_MISSING, MODEL_PLAN_UNREADABLE) and nothing
 *   is generated. There is no default model list to fall back on.
 * - A non-zero reported cost, or an answer from a model off the plan, throws
 *   PaidCostError and the run fails loudly.
 *
 * Paid observation lanes (citation probes, live search observers) are off by
 * owner policy; paidProbeGate() is the single switch that lets one run only
 * when a human dispatches it with confirm_paid=true.
 *
 * CLI:
 *   node scripts/llm/free_router.js --check      keyless: the plan reads and kind 3's OpenRouter models are still $0
 *   node scripts/llm/free_router.js --selftest   one marked TEST read through the plan (exit 1 only on a paid cost)
 */
const fs = require('fs');
const path = require('path');

const CONFIG_REL = 'config/llm_routing.json';
const PLAN_KIND = 3;
// Keys that would make this repo a second source of model truth beside the plan.
const OWN_MODEL_KEYS = ['models', 'free_models', 'pricing_snapshot', 'endpoint'];

// The shared reader is an ES module; this repo is CommonJS.
let readerP = null;
function reader() {
  if (!readerP) readerP = import('search-loop/free-reader');
  return readerP;
}

function loadConfig(root) {
  const base = root || path.resolve(__dirname, '..', '..');
  return JSON.parse(fs.readFileSync(path.join(base, CONFIG_REL), 'utf8'));
}

/** Every reason the routing config is not a $0-only policy with no models of its own. Empty means it is. */
function policyErrors(cfg) {
  const e = [];
  if (!cfg || typeof cfg !== 'object') return [`${CONFIG_REL} is missing or not an object`];
  if (!cfg.policy || cfg.policy.max_cost_usd !== 0) e.push(`policy.max_cost_usd must be exactly 0 (found ${JSON.stringify(cfg.policy && cfg.policy.max_cost_usd)})`);
  if (!cfg.policy || cfg.policy.paid_fallback !== false) e.push('policy.paid_fallback must be false');
  for (const k of OWN_MODEL_KEYS) if (k in cfg) e.push(`config lists "${k}": the model plan (boss-os chains.json) is the only model list; remove it`);
  return e;
}

function assertFreeConfig(cfg) {
  const e = policyErrors(cfg);
  if (e.length) throw Object.assign(new Error(`ROUTING_POLICY_REFUSED: ${e.join('; ')}`), { code: 'ROUTING_POLICY_REFUSED' });
}

function emit(receipt) {
  console.log(`FREE_LLM_RECEIPT ${JSON.stringify(receipt)}`);
  if (receipt.stop) console.log(`NAMED_STOP: ${receipt.stop} - ${receipt.stop_detail}`);
}

/**
 * Ask the plan's kind 3, $0 lanes only. Returns
 *   { ok: true, content, model, lane, receipt } or { ok: false, stop, reason, receipt }.
 * Throws PaidCostError on any reported cost or an answer from a model off the plan.
 */
async function freeChat({ messages, max_tokens = 1500, temperature = 0.2, purpose = 'unspecified', timeoutMs = 120000, env = process.env, root, fetchImpl = globalThis.fetch, plan, read, log } = {}) {
  assertFreeConfig(loadConfig(root));
  const { freeRead, PaidCostError } = await reader();
  const receipt = { purpose, policy: 'free_only', max_cost_usd: 0, kind: PLAN_KIND, at: new Date().toISOString(), outcome: null, lane: null, model: null, cost_usd: 0, attempts: [] };
  let r;
  try {
    r = await (read || freeRead)({ kind: PLAN_KIND, messages, maxTokens: max_tokens, temperature, env, timeoutMs, fetchImpl, plan, ...(log ? { log } : {}) });
  } catch (err) {
    if (err instanceof PaidCostError) { receipt.outcome = 'paid_cost_refused'; receipt.error = err.message; emit(receipt); }
    throw err;
  }
  receipt.attempts = (r && r.attempts) || [];
  if (!r || !r.ok) {
    receipt.outcome = 'named_stop';
    receipt.stop = (r && r.stop) || 'NO_FREE_MODEL';
    receipt.stop_detail = (r && r.reason) || 'the free reader returned no answer; nothing was generated';
    emit(receipt);
    return { ok: false, stop: receipt.stop, reason: receipt.stop_detail, receipt };
  }
  receipt.outcome = 'free_model_answered';
  receipt.lane = r.lane;
  receipt.model = r.model;
  emit(receipt);
  return { ok: true, content: r.text, model: r.model, lane: r.lane, receipt };
}

/**
 * Keyless: the plan reads, kind 3 is known, and every OpenRouter model it runs is
 * still listed at $0. A plan that cannot be read, or a model that now costs money,
 * is FAIL; nothing here ever counts as free by default.
 */
async function checkPlan({ env = process.env, fetchImpl = globalThis.fetch, check } = {}) {
  let r;
  try { r = await (check || (await reader()).checkFree)({ kind: PLAN_KIND, env, fetchImpl }); } catch (err) { return { state: 'FAIL', problems: [String((err && err.message) || err)], notes: [] }; }
  return { state: r && r.ok ? 'OK' : 'FAIL', problems: (r && r.problems) || ['checkFree returned nothing'], notes: (r && r.notes) || [] };
}

function paidProbeGate(lane, env = process.env) {
  if (String(env.CONFIRM_PAID || '').toLowerCase() === 'true') {
    console.log(`PAID_PROBE_CONFIRMED: ${lane} runs because a human dispatched it with confirm_paid=true`);
    return true;
  }
  console.log(`NAMED_STOP: PAID_PROBE_DISABLED_BY_OWNER_POLICY - ${lane} calls a paid model to observe this loop's own output; off by owner policy (11 Oct 2026). Dispatch its workflow with confirm_paid=true to run it once.`);
  return false;
}

module.exports = { freeChat, checkPlan, paidProbeGate, loadConfig, policyErrors, assertFreeConfig, reader, PLAN_KIND };

if (require.main === module) {
  (async () => {
    if (process.argv.includes('--check')) {
      assertFreeConfig(loadConfig());
      const r = await checkPlan();
      for (const n of r.notes) console.log(`note: ${n}`);
      console.log(`FREE_LLM_CHECK ${JSON.stringify({ kind: PLAN_KIND, ...r })}`);
      if (r.state !== 'OK') { console.error(`NAMED_STOP: FREE_MODEL_CHECK - ${r.problems.join('; ')}`); process.exit(1); }
      console.log(`model plan kind ${PLAN_KIND} reads; its OpenRouter models are $0`);
    } else if (process.argv.includes('--selftest')) {
      try {
        await freeChat({ messages: [{ role: 'user', content: 'TEST router health ping (an automated check, not a real request). Reply with the single word OK.' }], max_tokens: 64, temperature: 0, purpose: 'selftest' });
      } catch (e) { console.error(e.message); process.exit(1); }
    } else {
      console.error('usage: free_router.js --check | --selftest');
      process.exit(2);
    }
  })();
}
