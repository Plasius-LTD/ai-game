# Actor activity public-helper results

Task [ai-game161](https://github.com/Plasius-LTD/ai-game/issues/161),
Story site2615 / Feature2606. Design8664814 precedes implementation.
These are CPU-only public-helper and installed-package tests. No live game,
model, voice, GPU, player history, remote flag or deployment changed in them.

## Observations

153 Vitest tests plus two native build-tooling checks pass. Strict source and
changed-test TypeScript, lint, dual ESM/CJS build, public package integrity and
full npm audit pass (zero vulnerabilities). Combined LCOV:1386/1402 lines
(98.86%),1212/1242 branches(97.58%),381/383 functions(99.48%). Both changed
executable source files appear; new helper59/59 lines,25/25 functions,
100/103 branches. Existing actor-service/profile and runtime0.4.0 regressions
remain enabled. No threshold, accuracy oracle or source exclusion was weakened.

Requirements-first cases failed before implementation. Two additional lifecycle
regressions then failed before their fixes: a pause/resume during admission could
cross to the replacement lifetime, and a freshness read could change rollout
without a following flag check. Both are retained passing regression tests.
The initial concurrency tests also detected their own50ms polling interval
crossing a50ms timeout; causal readiness is now polled at1ms, preserving all
timeouts and expected results.

Installed ESM and CJS consumers execute the same deterministic synthetic sweep
in `tests/fixtures/actor-activity-sweep.mjs`. For each lane, completed callbacks
equal its configured cap and deferred requests equal population minus cap;
no queue or replacement action is created. Maximum concurrent callbacks equal
the cap and final inFlight is zero. Each format tests these nine pairs:

| Population | Simulation/reasoning caps |
| --- | --- |
|29|1/0,3/1,16/4|
|257|1/0,3/1,16/4|
|1000|1/0,3/1,16/4|

Other tests prove detailed/background/dormant host decisions, zero-capacity
admission, stale/foreign/invalid evidence, no accessor execution, literal
booleans, deadline/abort/rollback retention through late resolve/reject,
immutable private-free counters and separate repeated requests. A real released
core/service composition admits the original authenticated>=.90 typed plan to
canonical Control exactly once and reproduces it through replay. This is supplied
plan evidence; no language-understanding or confidence fit is implied.

## Remaining host qualification

V23/V24/C12 are partly supported by this reusable helper. Native activity policy,
distributed shard ownership, fairness/starvation policy, production targets,
current body protection, world authority, accepted-outcome reconciliation,
character ownership, complete journals and accessible UI remain site2623 and
their owning tasks. Do not wrap a timeout-returning proxy instead of the actual
long-lived callback. Recreating a pool cannot establish that old remote work
stopped. World time remains outside this optional budget and continues2:1.

Source CI, review, exact main CI, approved main/cd.yml/production publication and
exact public artifact/provenance consumers remain separate delivery gates. This
document records local qualification, not a release or full Digital Actor claim.
