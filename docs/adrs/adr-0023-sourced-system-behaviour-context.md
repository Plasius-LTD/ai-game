# ADR0023: Source-backed character behaviour in System context

Status: Accepted for Task156 implementation; delivery remains tracked in the Task.
Parent Story site2683 / Feature2606 / Epic2602. Inherit
`harmony.actor.services.enabled`, stored disabled/default-disabled/0%.

## Scope and reuse

Consume released game-runtime0.4.0 restore/projectActorBehaviour and existing
Player System preference-kind/confidence contracts. Add no learner, model,
controller, queue, archive, receipt authority or world mutation. Preserve the
root API and extend only the optional actors entry. Site-owned routing, keys,
voices, budget, confidence calibration and game laws stay with the host.

System belongs to a Player Character, not a browser or login. Its service actor
can differ from its owner character. The host supplies a ready character admission
binding, the exact current committed behaviour root/page and authenticated source
availability. The library checks structural scope/revision/policy/generation/cursor
coherence; it cannot authenticate storage or admission from an identifier. Missing
or stale evidence does not fall back to another character or a cached profile.
Offline delegation still requires valid durable character ownership/admission and
existing consent; a live player browser is not required.

## Context and attribution

Use the core projection for character or player-emulation purpose. Human choices
and approved proposals remain distinct; delegated AI, NPC, script, reflex and
simulation never become human-preference evidence. Core withdrawal/rebuild rules
remain canonical. Preserve private input/outcome/context/source/controller lineage
in the existing page/journal/manifest; do not send raw histories or lineage into
prompts or create a second profile history here.

For each projected dimension, accept a host-qualified confidence assessment tied
to the current classification method and exact eligible active source evidence.
Confidence is not calculated from a trait score or invented sample heuristic.
Reuse Player System confidence state/kind types, keep signed trait scores and
chooser counts, and expose no calibration/source addresses in cognitive context.
Generic dimension IDs permit communication style as well as gameplay preferences;
optional preference kinds are host mappings, never keyword inference or abilities.
Missing/withdrawn evidence must be resolved in the authoritative source before
projection. Bounds and omission/partial metadata stay explicit.

## Lifetime and authority

Expose a host-only immutable System behaviour fence containing current owner
admission, profile-root and qualified assessment/method identities. When a service request includes this
context, require a literal-true host freshness callback before provider invocation
and again through final delivery. A selection switch, source withdrawal, erasure,
root replacement or readiness loss rejects an old response even when the System
actor's own control revision has not changed. The final host rechecks the returned
fence before speech or action admission. A fence is metadata, not permission.

All context work remains inside the existing service lifetime and Analyst's
original host-receipt250ms. Profile confidence never replaces calibrated complete
action-and-target confidence>=0.90. The bridge adds no actions, targets, hidden
quest-planner knowledge, resources, inventory, mastery or consent. Existing
available-action/private-permission, control and native admission gates still run.

## Qualification and delivery

Freeze independent synthetic bridge requirements before implementation, including
unseen dimension/action/target IDs, per-character isolation, all chooser classes,
correction/withdrawal, stale owner-only changes, source absence and bounded output.
Test pure projections and real released-core service composition without model or
world side effects. Actual linguistic/style inference, full30K accuracy/latency,
canonical hosted identity and complete journal capture remain their owning Tasks;
synthetic bridge cases cannot qualify or conceal those failures.

Require >=80% all coverage metrics and every changed executable in combined LCOV,
strict source/test and installed module/declaration/browser/legacy consumers,
full audit, docs, review and exact CI/main/cd.yml/production/registry qualification.
No live rollout or game dependency adoption is implied by package publication.
