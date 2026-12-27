# ADR0022: Actor services propose through the released actor boundary

Status: Accepted for Task153; implementation qualification/release is tracked in
the owning Task.
Design was committed before implementation.
Parent Story site2614 / Feature2606 / Epic2602. Inherit the stored
`harmony.actor.services.enabled` flag, disabled/default-disabled/0%.

## Ownership and reuse

Add an optional `@plasius/ai-game/actors` entry. Preserve the existing root and
workload policies. Use released game-runtime0.4.0 actor ports, knowledge
projections and typed-plan preparation. Do not add an actor, controller, FIFO,
learner, journal, scheduler, model client or world commit. The site supplies
model/voice routing, budgets, identity, current authoritative context and the
stored rollout decision. Credentials and private content never enter this package.

The existing work classifier supplies a routing hint only. Its keyword labels
are not semantic resolution, action permission or a reason to reject an unknown
phrase. Existing root workload classification behaviour remains unchanged.

## Context and activation

Support text, authorised voice transcripts and periodic/event/interrupt
activation. Speech capture/transcription stays outside. Text and transcripts
share the semantic path; transport provenance remains available for recording.
Include bounded previous actions and actual outcomes, actor-visible observations
of immediate surroundings/local vicinity and current available action offers.
The host selects its current character and authenticates every source before
providing it; client/model claims cannot select another character's context.

Use the released memory/concept/behaviour projections, not raw pages or journal
addresses, in provider context. A host supplies exact committed page references
and revisions; numeric equality alone is not storage authentication. Explicit
recall/detail policy selects which memory candidates reach consciousness. Do not
send zero-recall raw fragments automatically or duplicate concept understanding
inside memory. Protected origins, full raw histories and hidden world facts stay
outside Analyst, Chat and Learning prompts. Private quest-planner privileges are
a separate host concern.

Freeze the newly projected provider DTO. Capture available-action and accessible
evidence identities privately before calling an adapter; never rederive authority
from a prompt object the adapter can edit. Require literal boolean `true` from
host rollout/activation decisions, not a truthy configuration string.
Keep provider identity, control mode and generation/revision fences outside the
cognitive DTO; retain them privately for admission and delivery checks. A current
goal reference and known focus can be projected without revealing those controls.
Return the captured control fences only in the host proposal envelope, not the
provider input. Native admission and speech/learning delivery recheck them; a
returned fence is freshness metadata, never authentication or world permission.

Context limits, observation/action/history windows, service duration and concurrent
work limits are explicit host configuration. They are qualification limits, not
production capacity or game balancing constants. Reject malformed/oversized
requests and outputs with bounded reasons; never silently trim action identity or
rewrite a plan. Use bounded JSON wire DTOs and existing core parsers/projections
instead of copying its private serialization or learning implementation.

## Proposal-only results

Analyst may wait or return a host-assembled typed binding. Reuse
`prepareActorPlanBinding` with fresh host context and authenticated calibration.
Pass the actual immutable parsed binding to the host qualification callback so
it can verify that exact action/target and digest against authoritative evidence;
do not rely on an out-of-band mutable latest result.
The model cannot supply its own authoritative confidence, consent or knowledge.
An accepted proposal is not an accepted world action: final native admission and
execution still check all current actions, targets, knowledge, revocations,
control/focus/consent generations, deadline and durable transaction rules.

Chat produces bounded utterance proposals with accessible evidence references;
Learning proposes evidence-linked investigation, including hypotheses for new
compositions. Neither writes understanding, grants an ability, instigates a quest
or changes inventory/world laws. Structural context isolation does not prove a
model's prose is factually faithful; host output policy and model qualification
remain required. Automatic intent registration/promotion retains its separate
authoritative evidence gates; no player confirmation loop is added here.

## Lifetime and original deadline

Use the released ports for attachment, replacement, cancellation, finite service
timeouts and bounded outstanding invocations. An uncooperative call keeps its slot
until it settles. Context acquisition and provider work run inside that lifetime;
there are no retries or independent background model requests.

For Analyst, bind the activation to the original host receipt and monotonic clock
identity. The complete deadline stays250ms; time spent acquiring context counts.
Preserve fractional monotonic timestamps instead of rounding or requiring an
integer clock; counts and configured limits remain integer-valued.
Never renew that receipt, decision lease or deadline after a slow call, focus
change or retry. Recheck actor revision and independent authority/focus/task/
consent generations and rollout at delivery. Delayed results cannot become fresh
when focus returns to the same body. Keep calibrated confidence>=0.90 and every
accuracy/zero-wrong gate unchanged. Low-confidence interaction policy remains in
the resolver/host; this service layer does not turn an unqualified result into a
world action or force clarification for every unfamiliar phrase.

The host disables the persisted flag through the governed control plane and
detaches active services on rollback. Stop new requests, discard pending proposals
and retain actor continuity and accepted-outcome reconciliation. No production
environment variable selects rollout, and the library has no remote flag client.

## Qualification

Requirements-first tests cover transport equivalence, autonomous activation,
private-origin invariance, explicit recall selection, current action limits,
wait/typed/investigation proposals, missing/failing/replaced/uncooperative services,
context acquisition time, original deadline, stale-focus return and rollback.
Compose actual released core actors and replay with zero provider calls. Qualify
ESM/CJS, strict all-entry types, browser/legacy consumers, coverage/LCOV, security,
exact source/main CI and approved production CD/registry artifacts. Real model,
full30K semantic/latency, native world, journals and activity-tier delivery remain
separately tracked; mocks cannot close those gates.
