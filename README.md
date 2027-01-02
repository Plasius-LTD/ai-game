# @plasius/ai-game

`@plasius/ai-game/actors` exports `createAiGameActorActivityBudget` for separate
shared simulation and reasoning limits across actors in a host/shard. Supply
explicit `{simulation:{maxActive,timeoutMs},reasoning:{maxActive,timeoutMs}}`
and host `isEnabled`, `decide(request,lane)` and `isCurrent(decision)` callbacks.
The host reads stored `harmony.actor.services.enabled` (default off), authenticates
the owner/activity and selects detailed, background or dormant policy. Neither
the callback metadata nor a completed value grants world authority or NPC consent.

`run(lane, JSON.stringify({actorId,worldId,activityId}), work, signal?)` returns
completed, deferred(busy/dormant) or unavailable. Deferred work has no queue or
automatic retry; the host reassesses it under current policy. Call `run` around
the actual simulation/model callback, **not a wrapper that returns on timeout
while its underlying work continues**. Existing core ports retain each slot until
that actual callback settles. Keep the original Analyst receipt/deadline through
all prework and final admission; these resource timeouts do not extend250ms.

On rollback call `pause`; `resume` reuses the pools and retains late work against
their original caps. `metrics()` returns frozen aggregate callback counters with
no character identifiers. Do not replace an instance until it drains, or use a
new process/instance to evade native/distributed work reconciliation. Caps are
per instance,0–256; timeoutMs1–300000. A zero cap disables its lane. Persistent
population and production/distributed capacity are external. World-clock advance,
safe-body enforcement, ordered Control and accepted-effect recovery remain
their existing owners. [ADR0024](docs/adrs/adr-0024-actor-activity-budgets.md) and
[qualification](docs/tdrs/tdr-0003-actor-activity-qualification.md) define the scope.

The optional actor service entry follows
[ADR0022](docs/adrs/adr-0022-actor-service-proposal-boundary.md) and
[TDR0001](docs/tdrs/tdr-0001-actor-service-port-qualification.md). It composes
released actor ports and knowledge/plan helpers, with no actor or world writes.
Model/voice selection, secrets, current authority and stored rollout stay with
the host. The existing root API remains unchanged.

The sourced System behaviour bridge follows
[ADR0023](docs/adrs/adr-0023-sourced-system-behaviour-context.md) and
[TDR0002](docs/tdrs/tdr-0002-system-behaviour-qualification.md).

`projectAiGameSystemBehaviour` projects an admitted Player Character owner's
released core profile for their distinct System actor. Supply authenticated
`owner`, exact committed `root`/`page`, core `options`, explicit `purpose` and
host-qualified `assessments` with their reference/revision/method and exact active
evidence IDs. The function validates structural coherence; identifiers and numeric
revisions never authenticate ownership/storage. No browser/login fallback exists.

Scores, counts and chooser attribution come from the existing core projection.
Player-emulation includes human choices and distinctly attributed approvals,
excluding AI/NPC/script/reflex/simulation decisions. Confidence uses the existing
Player System contract and independent host assessment; score or approval counts
cannot invent confidence. Optional host preference-kind mappings coexist with
generic style dimensions. Signed trait scores remain explicit. Core withdrawal
and journal rebuild own correction history; no second learner/archive is added.

Set `systemBehaviour` on the actor context source to include this bounded context.
Then `isSystemBehaviourCurrent(fence)` must synchronously return literal `true`
for the current owner admission, profile root, assessment/method and source
availability. The service rechecks throughout the original request lifetime;
owner-only changes reject late results even without a System control change.
Final native delivery/admission must recheck returned `systemBehaviourFence` too.
Fences/raw evidence/calibration addresses stay outside prompts and are not
permission proofs. Missing source approval rejects; a malformed configured source
is not treated as optional absence. An absent optional source supplies no profile.

The host remains responsible for ready owned character admission while the player
is offline and for current delegation consent. Context cannot grant actions,
targets, inventory, mastery or hidden quest-planner facts. Profile confidence never
replaces authenticated action-and-target confidence>=0.90 or the original250ms.
Fresh deterministic bridge fixtures exercise new identities and withdrawal;
they do not qualify actual linguistic/style inference, model accuracy/latency,
canonical hosted ownership or complete source-journal capture.

## Actor service composition

`parseAiGameActorRecipientProposal(raw, { recipientIds, topicIds, maxReplyBytes })`
checks an optional conversational recipient/topic reply against the host's
current offered scope. It rejects duplicate/escaped-equivalent JSON members,
unoffered or repeated recipients and invalid topics, rather than selecting
the final duplicate. At most two distinct recipients retain their order;
a valid empty list means no response. The host still owns current earshot,
authorization, checked speech and TTS admission. This helper never calls a
provider or dispatches a world action.

Import `@plasius/ai-game/actors` for `createAiGameActorServices`,
`projectAiGameActorContext` and `parseAiGameActorActivation`. The optional entry
uses qualified `@plasius/game-runtime`0.4.0; existing root imports do not load it.

The host provides its stored rollout decision, current selected actor, activation
authority, monotonic clock, authenticated context sources and current plan
qualification. Attach site-owned Analyst, Chat and Learning callbacks. Every
callback receives detached character-visible context and an abort signal, and
returns a bounded JSON proposal. The service object exposes attachment,
detachment and `call`; it cannot apply actor commands or commit a world effect.

Activations carry their original request/character/world/clock identities,
`receivedAtMs`, trigger, input method and text. Triggers support interactive,
periodic, event and interrupt work. Text and authorised transcripts follow the
same semantic path. The existing work classifier is a hint for the host router;
an unknown phrase still reaches its selected adapter. There is no keyword-based
action dispatch or automatic clarification loop.

Knowledge uses current core memory/concept/behaviour projections. The host must
authenticate exact committed manifests before supplying pages/revisions; this
library does not authenticate storage from a revision number. Explicit limits
bound every context window. `detailRecallMin` filters automatic detail recall,
and zero-recall fragments stay out of provider context while concept understanding
persists. Other data must already be authorised actor-visible observations,
current action offers and recent actual outcomes. No raw journals, hidden world
facts or protected memory origins are included. Provider context is frozen; the
private action/evidence permission snapshot is never derived from model edits.
Control-provider identity, mode, revisions and authority/focus/task/consent fences
stay private to the service lifetime checks, outside the cognitive context.
Proposed results carry `controlFence` as host delivery metadata, allowing a final
check before displaying speech or admitting work. It is not a permission proof.

Analyst may propose waiting or a host-assembled typed plan. Existing core plan
preparation checks fresh context and authenticated calibration>=0.90. The host
receives the actual immutable parsed binding in `planContext(activation, binding,
signal)` and qualifies that exact action/target and digest; a mutable latest-result
cache is not an authority source. The full
250ms deadline begins at the original host receipt and includes synchronous authority checks, context loading,
provider work, validation and proposal delivery. It is not renewed after a slow
call or focus change. High-resolution monotonic timestamps retain their original
fractional precision. Final native admission/execution still checks current
knowledge/actions, targets, control/consent, revocations, expiry and the durable
transaction before effects. Repeated transport deliveries retain the original
request/plan/control identities; the host owns durable idempotency and journals.
Raw activations and proposals are private experience data for those scoped
journals, never general telemetry.

Chat returns an utterance proposal; Learning returns an evidence-linked
investigation hypothesis, including possible new compositions. Neither grants
abilities, inventory, quests, mastery or world-law changes. Evidence identifiers
include accessible recent-outcome references without requiring duplicate memory
or observations. They must be accessible to this character; structural validation does not prove a
model's narrative is factually faithful. Host output policy and independent model
qualification remain required. Confidence for behaviour/profile interpretation
does not replace action-and-target admission confidence.

The host evaluates `harmony.actor.services.enabled` through its stored control
plane. On rollback, disable that flag and call `detachAll` to cancel active
adapters; new requests fail closed and pending proposals are discarded. Actor
identity, knowledge and accepted-outcome reconciliation remain with the core.
An uncooperative invocation keeps its capacity slot until it settles. All budgets
are explicit host policy; the library contains no production env toggle, model
selection, credentials, retries or hidden provider calls.

The package fixtures use synthetic policies and adapters. They do not qualify
full-catalogue interpretation, live model/250ms performance, native world
authority, complete source journals or production activity tiers. No rollout
activation is part of this entry's release.

[![npm version](https://img.shields.io/npm/v/@plasius/ai-game.svg)](https://www.npmjs.com/package/@plasius/ai-game)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/ai-game/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/ai-game/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/codecov/c/github/Plasius-LTD/ai-game)](https://codecov.io/gh/Plasius-LTD/ai-game)
[![License](https://img.shields.io/github/license/Plasius-LTD/ai-game)](./LICENSE)
[![Code of Conduct](https://img.shields.io/badge/code%20of%20conduct-yes-blue.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security%20policy-yes-orange.svg)](./SECURITY.md)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Game-domain AI contracts for player action validation, adaptive System missions, NPC actions, gossip, observed event logs, Quiet Measure mission probes, Judgment disclosure surfaces, MCC guidance, and Player System-readable training recommendations.

## Scope

This package is part of the layered `@plasius/ai-*` package family. It exports canonical public contracts for adaptive System missions, world events, world-event ingestion, incident impact state, gossip topic projection, Quiet Measure hidden-runtime integration surfaces, and the Player System bridge layer that consumes `@plasius/training`.

## Install

```bash
npm install @plasius/ai-game
```

## Exports

```ts
import {
  AI_GAME_PACKAGE,
  AI_GAME_FEATURE_FLAG_ID,
  AI_GAME_TRAINING_INSTITUTIONS_FEATURE_FLAG_ID,
  aiGameFeatureFlags,
  packageDescriptor,
  AI_GAME_QUIET_MEASURE_FEATURE_FLAG_ID,
  type AiGameTrainingState,
  type AiGameInstitutionEligibility,
  type AiGameSpecializationRecommendation,
  type GameWorldEvent,
  type WorldEventIngestionPort,
  type WorldIncidentThread,
  type GossipTopic,
  type GossipPerspectiveProjection,
  type QuietMeasureAxisSummary,
  type QuietMeasureMissionProbe,
  type QuietMeasureJudgmentResponse
} from "@plasius/ai-game";
```

## Training bridge contracts

The training surface intentionally reuses `@plasius/training` as the authority for institutions, trust tiers, and specialization tracks.

The bridge consumes `@plasius/training` 1.x while retaining AI-game’s published
`isekai.training.*` rollout keys. Direct training consumers use that package’s
`harmony.training.*` keys. Updating this dependency does not migrate existing
AI-game rollout configuration; see [ADR 0021](docs/adrs/adr-0021-training-upgrade-rollout-compatibility.md).

- `AiGameTrainingState` re-exports the canonical progression record from `@plasius/training`.
- `AiGameInstitutionEligibility` makes stage-gated institutional availability explicit for Player System consumers.
- `AiGameTrainingTrustMarker` carries trust evidence without copying broader profile state.
- `AiGameTrainingAcademicMissionPrerequisite`, `AiGameTrainingSchoolProgression`, `AiGameTrainingAcademyAdmission`, and `AiGameTrainingTrackSelection` re-export the academy authority contracts from `@plasius/training`.
- `AiGameSpecializationRecommendation` keeps leaning and recommended-track output inside the canonical `internalized` / `externalized` / `hybrid` MCC doctrine.
- `createAiGameTrainingStateSnapshot` freezes a Player System-readable bundle of progression, institution, eligibility, trust-marker, and recommendation data.
- `createAiGameAcademicTrainingSnapshot` packages school-stage progress, academy admissions, track-selection authority, and Player System recommendations into one frozen bridge payload.

## Martial training bridge contracts

The martial slice remains a bridge surface over the published
`@plasius/training` authority package rather than a second source of truth.

- `AI_GAME_TRAINING_MARTIAL_FEATURE_FLAG_ID` re-exports the inherited
  `isekai.training.martial.enabled` rollout key.
- `AI_GAME_TRAINING_BARRACKS_DRILL_DELIVERY_MODES`,
  `AI_GAME_TRAINING_MARTIAL_TECHNIQUE_FAMILIES`, and
  `AI_GAME_TRAINING_ANTI_SPELL_FIELDCRAFT_FAMILIES` expose the canonical
  barracks and bounded anti-spell vocabulary to ai-game consumers.
- `AiGameTrainingBarracksDrill`, `AiGameTrainingMissionTechniqueUnlock`,
  `AiGameTrainingMartialTechnique`, and
  `AiGameTrainingAntiSpellFieldcraftDiscipline` re-export the authoritative
  training contracts directly.
- `createAiGameMartialTrainingSnapshot` freezes a Player System-readable bundle
  of barracks drills, mission-earned unlocks, martial techniques, and bounded
  anti-spell fieldcraft without redefining those authority models locally.

## Player System core contracts

The Player System core contracts are dependency-free shared boundaries under
`isekai.player-system.core.enabled`. They provide:

- versioned ambient, focused, and combat-safe focus-mode contracts;
- module descriptors for identity, missions, guild quests, event logs, MCC,
  tutorials, and the points store;
- alert priorities with combat-safe delivery filtering that preserves critical
  and high-priority alerts; and
- privacy-safe preference-learning inputs with bounded confidence scores,
  confidence bands, and immutable session profiles.

Use `createAiGamePlayerSystemSession()`,
`createAiGamePlayerSystemPreferenceProfile()`, and
`selectAiGamePlayerSystemAlertsForFocusMode()` at package boundaries. The
contracts intentionally contain no account identifiers, credentials, or raw
player telemetry.

### Guidance cue contracts

Guidance cues reuse the core alert-priority vocabulary while adding explicit
multimodal fallback identifiers and bounded delivery assumptions under
`isekai.player-system.guidance-nfr.enabled`:

- `createAiGamePlayerSystemGuidanceCue()` validates cue source/fallback pairs.
- `maxPayloadBytes` is capped at 4,096 bytes and
  `maxOccurrencesPerMinute` is capped at 30 to make client performance
  assumptions machine-checkable.
- Voice, narration, and speech-capture failures map to touch/text summaries,
  live-region status copy, and visible manual actions respectively.

## Adaptive mission contracts

Adaptive System missions are versioned, dependency-free shared contracts under
`isekai.player-system.missions.enabled`. They keep the Player System's internal
mission vocabulary portable while preserving progression safety.

- `AiGameMissionDefinition` captures bootstrap, short-term, medium-term, and
  long-horizon mission guidance with explicit readiness context, nearby
  opportunity codes, world-pressure codes, and dual `audio` / `visual`
  feedback channels.
- `AiGameMissionObjectiveState` freezes bounded progress snapshots for mission
  objectives without leaking host runtime internals.
- `AiGameMissionPlayerResponse` explicitly models acceptance, refusal,
  ignored or declined outcomes, pinning, completion, failure, and abandonment
  so those events can feed the player model safely.
- `AiGameMissionPlayerModelInfluenceInput` carries preference dimensions,
  bounded confidence, evidence metadata, repeated-signal handling, MCC focus
  influence, and readiness or gate context.
- `AiGameMissionRewardEnvelope` encodes progression-safe accelerants only:
  bounded currencies, items, recipes, temporary modifiers, and knowledge
  unlocks with minimum, maximum, cap, cap semantic, readiness context, stage
  gates, and explicit `cannotSkipReasonCodes`.

Use `createAiGameMissionDefinition()`,
`createAiGameMissionPlayerResponse()`, and
`createAiGameMissionRewardEnvelope()` at package boundaries. The mission
surface intentionally avoids raw telemetry, progression writes, and
authority-owned tuning data.

## MCC guidance contracts

MCC guidance contracts provide a bounded Player System bridge under
`isekai.player-system.mcc-guidance.enabled`:

- `AiGameMccFocusTarget` carries a declared `internalized`, `externalized`, or
  `hybrid` growth direction with bounded mission influence.
- `AiGameMccReadinessState` exposes `stable`, `pressured`, or `restricted`
  readiness plus explicit thermal, fatigue, chaos-pressure, target-burden,
  stage-gate, and death-impairment warnings.
- `AiGameSpellcraftRecommendation` describes training, material,
  social-prerequisite, or refinement guidance without becoming an authority
  write.
- `AiGameSpellcraftAdvisory` is explicitly `preview-only` and points to the
  `spellcraft-system` as the authoritative owner for feasibility and authoring.
- `createAiGameMccGuidanceSnapshot()` validates references, bounds collection
  sizes, and freezes the complete payload for transport.

The growth-direction vocabulary is validated through the published
`@plasius/training` authority package. MCC feasibility, spell grammar, risk
validation, and state mutation remain outside `@plasius/ai-game`.

## Tutorial contracts

Tutorial contracts provide dormant, contextual Player System coaching under
`isekai.player-system.tutorial.enabled`:

- `AiGameTutorialStep` describes a per-action capability, canonical evolution
  stage, trigger kinds, prerequisite markers, replayability, and combat-safe
  presentation.
- `AiGameTutorialProgressionState` records active, dormant, completed, and
  declined state together with completed steps, refusal count, replay count,
  and trigger/replay timestamps.
- `AiGameTutorialPrerequisite` defines bounded markers for school access,
  apprenticeship, academy admission, guild standing, divine progression, and
  spellcraft readiness without becoming the authority for those systems.
- `AiGameTutorialTrigger` supports awakening, first-action, explicit-request,
  and progression-gated resurfacing.
- `createAiGameTutorialTrack()` validates all step, prerequisite, trigger, and
  progression references and freezes the complete transport payload.

Tutorial tracks are foregrounded for first contact, dormant by default after
onboarding, replayable after unlock, and reduced to safe cues during active
combat unless the player explicitly enters a safe tutorial scenario.
## Guild-quest synchronization contracts

Guild quests are externally authored by guild authorities and synchronized
into the Player System under `isekai.player-system.guild-quests.enabled`.

- `AiGameGuildQuestContract.guildTruth` owns the guild contract identity,
  status, objective progress, failure details, authority revision, and
  preview-only reward data.
- `AiGameGuildQuestContract.systemAnnotations` is advisory only. It contains
  recommendation, synergy, linked-mission, and reason-code metadata without
  guild authority fields or reward grants.
- `AiGameGuildQuestSyncPayload` carries revisioned quest upserts and explicit
  tombstones so consumers can remove quests without treating a partial sync as
  an authoritative empty set.
- Reward previews are not grants. The guild remains the authority for claim
  eligibility, rewards, rank gates, consequences, and final resolution.

Use `createAiGameGuildQuest()` and
`createAiGameGuildQuestSyncPayload()` at package boundaries. The factories
validate progress bounds, failure-state requirements, unique identifiers,
guild ownership, and sync revision metadata, and return frozen payloads.

## Quiet Measure contracts

The Quiet Measure surface is intentionally structured as a hidden-runtime contract, not a turnkey morality meter.

- Axis and derived-read contracts expose bounded summaries, confidence bands, evidence windows, and perspective scope without publishing host-specific raw score storage.
- Mission probe contracts model `Clarify`, `Tempt`, and `Reinforce` modes plus `Restorative`, `Dominant`, `Detached`, and optional `Performative` resolution shapes.
- Judgment contracts model request, eligibility, insufficient-evidence, and verdict responses with `title-and-verdict-only` disclosure as the default public output.
- Runtime helpers validate and defensively copy public Quiet Measure request, title, dominant-read, and reason-code payloads so malformed host input fails closed without leaking hidden-score internals.
- Evaluation fixtures for hero, villain, counterfeit, tyrant, and redemption regression cases belong in `@plasius/ai-evals`, not this package.

## Identity projection contracts

Identity projections are versioned, projection-only payloads under
`isekai.player-system.identity.enabled`. The identity-card boundary remains the
authority of record; `@plasius/ai-game` only defines portable consumer
contracts.

- Self projections are full reads.
- Visible targets are full only when both line of sight and full knowledge are
  present; otherwise fields are redacted into a partial read.
- Occluded targets always become partial reads with `Withheld` field values.
- Target categories are `allied`, `neutral`, `unknown`, and `unfriendly`.

Use `createAiGameIdentityProjectionContract()` to build an immutable payload
and `selectAiGameVisibleIdentityTargets()` before rendering line-of-sight
surfaces. The contract does not carry hidden truth or authority-owned mutation
data.

## Observed event log and gossip export contracts

Observed event contracts provide a shared, privacy-safe basis for Player System
logs and gossip transport under `isekai.player-system.logs.enabled`:

- `AiGameObservedEvent` carries bounded domain references, summaries, visibility,
  significance, and tags without raw player telemetry or account identifiers.
- `AiGameObservedEventRecencyWindow` validates that events fall inside a single
  time-bounded window.
- `AiGameObservedEventHighlightSummary` references event IDs from its source
  window rather than copying event truth.
- `AiGameGossipExport` packages one recency window and validated highlights for
  a declared player, NPC, or public audience.

Use `createAiGameObservedEvent()`,
`createAiGameObservedEventRecencyWindow()`,
`createAiGameObservedEventHighlightSummary()`, and
`createAiGameGossipExport()` at package boundaries. Audience authorization,
feature-flag evaluation, persistence, and gossip generation remain the
responsibility of consuming services.

## Development

```bash
npm install
npm run build
npm test
npm run test:coverage
npm run pack:check
```

## Apprenticeship handoff contracts

The apprenticeship bridge is enabled by `isekai.training.apprenticeship.enabled`
and keeps authority separated across the Player System, training, and crafting
contexts.

- `createAiGameApprenticeshipSponsorship` models the institution and sponsor
  relationship using opaque subject identifiers and bounded scope codes.
- `createAiGameApprenticeshipSupervision` models direct, delegated, or milestone
  supervision and its checkpoints.
- `createAiGameApprenticeshipReadiness` carries trust, MCC track, and prerequisite
  evidence. A `ready` record cannot contain unmet prerequisites.
- `createAiGameApprenticeshipHandoff` emits request-only payloads for
  `spellcraft-system`, `item-crafting-system`, or `dungeon-crafting-system`,
  and only accepts a `ready` readiness state.

The Player System may guide and route a request, but the target system remains
authoritative for validation, authorization, execution, and outcome. Handoff
payloads contain no secrets or hidden System state. See
[ADR-0018](./docs/adrs/adr-0018-apprenticeship-handoff-contract-boundary.md)
for the boundary and rollback rules.

## Feature flags

- `ai.game.event-recorder.contracts.enabled`
- `ai.game.event-recorder.ingestion.enabled`
- `ai.game.event-recorder.impact.enabled`
- `ai.game.npc-gossip.topics.enabled`
- `ai.game.npc-gossip.perspective.enabled`
- `ai.game.npc-gossip.lifecycle.enabled`
- `isekai.player-system.quiet-measure.enabled`
- `isekai.player-system.core.enabled`
- `isekai.player-system.guidance-nfr.enabled`
- `isekai.player-system.mcc-guidance.enabled`
- `isekai.player-system.tutorial.enabled`
- `isekai.player-system.identity.enabled`
- `isekai.player-system.logs.enabled`
 - `isekai.player-system.guild-quests.enabled`
- `isekai.training.institutions.enabled`
- `isekai.training.academies.enabled`
- `isekai.training.martial.enabled`
- `isekai.training.apprenticeship.enabled`

## Governance

- Security policy: [SECURITY.md](./SECURITY.md)
- Code of conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- ADRs: [docs/adrs](./docs/adrs)
- CLA and legal docs: [legal](./legal)

## License

Apache-2.0
<!-- BEGIN PLASIUS RELEASE INTEGRITY -->
## Release integrity

Production package publication runs only from `.github/workflows/cd.yml` on
protected `main`. The job verifies that the prepared commit is still the
current main commit and has an exact successful `ci.yml` push result before it
mutates release state. Public package CI runs on GitHub-hosted capacity so it
cannot execute on company-managed runners. npm publication runs on
GitHub-hosted Node.js 24 with pinned npm 11.6.2, uses the protected `production` environment and
short-lived npm OIDC with provenance, and has no long-lived npm write-token
fallback. Rollback disables CD; it never rewrites published package history.
<!-- END PLASIUS RELEASE INTEGRITY -->

Actor service activations and raw proposals must use unambiguous JSON: repeated
member names within any object, including equivalent escaped names in a nested
binding, are rejected before host qualification. Valid JSON object members in
separate scopes remain valid. The byte limits, original 250 ms deadline,
calibrated confidence threshold, and proposal-only/native admission boundary
are unchanged. See [ADR0025](docs/adrs/adr-0025-unambiguous-actor-json-wire.md).
