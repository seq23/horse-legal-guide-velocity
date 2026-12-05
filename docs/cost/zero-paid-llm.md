# Zero paid LLM calls

Owner instruction, 11 Oct 2026: "nothing should be paid … cut the probes and make them free."

## What was paid, and what it is now

| Call site | Ran | Model / provider | What it did | Now |
|---|---|---|---|---|
| `scripts/llm_citation_probe.mjs` in `agency-search-monitor.yml` | daily 14:17 UTC | OpenRouter (grounded/web) | asked 25 queries, checked whether answers cite us | **Off.** Probe lane: `paid-citation-probe.yml`, dispatch only, `confirm_paid` |
| `scripts/search/live_query_observer.js` via `npm run search:cycle` (`agency-search-monitor.yml`, `query-intelligence.yml`) | daily + on dispatch | OpenRouter web plugin on `openai/gpt-4o-mini`, then Gemini grounding | watched which sources search answers cite for 30 panel queries | **Off.** Records `DISABLED_BY_OWNER_POLICY` (healthy named stop); runs only in `paid-citation-probe.yml` |
| `scripts/queries/score_discovery_gap.mjs` | daily | none (scores probe output) | scored the probe's window | moved with the probe, so it never scores a stale window |
| `scripts/community/adapters/google_paa_adapter.js` in `public-signal-processing.yml` | weekdays 13:30 UTC | Gemini `gemini-flash-lite-latest` with Google Search grounding | People-Also-Ask-style demand questions | **Free.** $0 models via the free router; rows are labelled `free_model_suggested_query_demand`, not live grounded |

Validators that expected observations: `validate_discovery_gap.js` was brittle (it required the scorer and probe in the scheduled monitor) and was rewritten to follow them into the probe lane, now also requiring the probe to run before the scorer. `validate_live_query_loop.js` was strengthened: it now also requires the observer's owner-policy gate and a healthy blackout report for it.

## How free is enforced

- **The model plan is the only model list.** boss-os `src/shared/models/chains.json` (her yes 4 Dec 2026) names the lanes and models for every repo. This repo reads it at run time through the shared reader `search-loop/free-reader` (dependency `github:seq23/search-loop#v1.22.0`), kind 3 (`reading`, short answers), and runs only its $0 lanes (Gemini free keys from the plan's key pool, Workers AI free allowance, OpenRouter `:free` models with `provider.max_price` 0). To change a model, change the plan; every site picks it up on its next run.
- `config/llm_routing.json`: `policy.max_cost_usd: 0`, `paid_fallback: false`, and the register of probe lanes and free-router consumers. It lists **no models, no pricing snapshot and no endpoint**: one coming back is refused.
- `scripts/llm/free_router.js`: the only code allowed to call a model, a thin call to the reader. It refuses to load on a non-$0 policy. A non-zero `usage.cost`, or an answer from a model that is not on the plan, throws `PaidCostError` (the run fails). Every call prints `FREE_LLM_RECEIPT {...}` with `outcome`, `lane`, `model` and `attempts` (never a key). `node scripts/llm/free_router.js --check` (keyless) proves the plan reads and kind 3's OpenRouter models are still listed at $0.
- Named stops, exit 0: `NO_FREE_MODEL`, `FREE_MODEL_KEY_MISSING`, `MODEL_PLAN_UNREADABLE`. An unreadable plan generates nothing: there is no default model list and no paid fallback.
- Paid probe lanes call `paidProbeGate()` and stop with `PAID_PROBE_DISABLED_BY_OWNER_POLICY` unless `CONFIRM_PAID=true`, which only `.github/workflows/paid-citation-probe.yml` sets, and only when dispatched with `confirm_paid: true` (default false). That workflow has no schedule.
- Guard: `validate_zero_paid_llm.js` (registered in the repo validation chain). It fails on a non-$0 policy, a model list, snapshot or endpoint in the config, a router that stops reading the plan through the shared reader or names a model of its own, any script calling a provider outside the router, a probe lane with a schedule or without `confirm_paid`, a scheduled workflow passing a non-router model key or naming a paid model, or `OPENROUTER_API_KEY` given to a step that runs no registered free-router consumer. It runs the real router on a stub plan and a stubbed provider: every model down must end in `NO_FREE_MODEL`, no key in `FREE_MODEL_KEY_MISSING` with no network call, an unreadable plan in `MODEL_PLAN_UNREADABLE`, and a reported cost or an off-plan model must throw `PaidCostError`.

## Free models

The model plan's, not this repo's: change `models.openrouter_free` or `models.gemini_free` in boss-os `src/shared/models/chains.json`. If a plan model turns paid, `node scripts/llm/free_router.js --check` fails loudly.
