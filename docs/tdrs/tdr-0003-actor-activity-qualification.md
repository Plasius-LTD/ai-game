# TDR0003: Actor activity admission qualification

Design precedes source; ADR0024, Story site2615 / Feature2606 / Epic2602.
Implementation Task: ai-game161. Local results: [qualification](../design/actor-activity-results.md).
Inherit stored harmony.actor.services.enabled, verified disabled/0% before work.

## Public contract and requirements-first cases

- Strict bounded JSON metadata: actorId/worldId/activityId; exact fields,
 64-character IDs, total1024 UTF8 bytes; no executing getters/objects. Lane
 simulation/reasoning only. Immutable policy has an explicit maxActive0–256 and
 timeoutMs1–300000 per lane, no default capacity or private data.
- Trusted synchronous host admission returns ready, the same owner/activity/lane,
 tier(detailed/background/dormant), policyRevision, nonnegative safe generation,
 reference. Exact fields, bounded IDs; literal ready/current booleans required.
 Reject before callback on malformed/foreign/stale evidence or absent flag.
- Distinct simulation/reasoning concurrency across many actors; large persistent
 population is external and never registered/stored in the helper. No queue.
 Busy/dormant/zero-capacity responses make no callback or replacement action.
- Pause/resume, caller cancellation and timeout retain uncooperative callbacks
 against the original pool until actual resolve/reject. No parallel replacement
 capacity or hidden retries. Failed and late results cannot become completed.
- Host policy/owner/generation/flag changes before invoke, during work and before
 delivery stop stale results. No synthetic metadata becomes real world authority.
- Aggregate immutable metrics expose no identities/history. Repeated identical
 requests are separate; canonical actor action queues remain unchanged.
- Compose the helper with actual game-runtime0.4.0 actors and existing ai-game
 service stubs. Exercise independent tiers, overload and normal FIFO replay.
 Model/voice callbacks remain explicit stubs and cannot qualify semantic/SLA
 accuracy. Preserve all existing service, knowledge and behaviour regressions.

## Delivery gates

Freeze a reproducible synthetic sweep across multiple population/cap pairs;
measure admitted/deferred counts and maximum callbacks, no production promise.
Run all tests, source and changed-test strict types, lint, ESM/CJS build, public
pack validation, full audit, >=80% coverage/all changed sources in LCOV. README,
Unreleased and ADR index updated. Verify pushed source CI, review, approved
main merge and production cd.yml package release; verify exact public artifact,
attestation/signatures and installed ESM/CJS/browser consumers before closure.
No local publish, main protection bypass or live game dependency change.
