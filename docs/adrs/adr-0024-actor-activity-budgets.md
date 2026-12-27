# ADR0024: Independent actor simulation and reasoning budgets

Status: Accepted for isolated implementation; Task ai-game161, host integration
remains site2623.

## Context and reuse

Story site2615 / Feature2606 / Epic2602 requires V23–V24/C12: a persistent
population larger than the actors currently simulating or reasoning, independent
configurable caps, game-defined policy per actor/activity, and bounded overload.
The released game-runtime0.4.0 Control owns action FIFO and reconciliation.
Its `createActorPorts` already owns timeout, cancellation, replacement and actual
settlement accounting. ai-game0.8.0 composes per-actor proposal services but has
no cross-actor admission budget. Reuse these primitives, adding no scheduler,
second action queue, persistence engine, inference client or dependencies.

## Decision

Add `createAiGameActorActivityBudget` to the existing optional `actors` entry.
One host/shard instance shares two independently configured port pools across
actors: simulation uses the Control port and reasoning the Analyst port. This
names resource lanes only; it cannot invoke or replace either actor system.
Each lane has explicit maxActive (zero allowed) and timeoutMs; positive bounds
retain the existing port limits of256 calls and300000ms per shard. These are
implementation bounds, not agreed production capacity. The host chooses shard
ownership and any distributed coordination; creating instances does not create
a global limit or establish exclusive authority.

Accept bounded plain JSON activity request metadata, never player text/history.
Before any callback, the host must supply an exact owner/lane/activity-bound
decision with policy revision, generation, reference and detailed/background/
dormant tier. Only literal ready=true and current=true permit work. Dormancy
performs no callback; overload returns defer/busy immediately. There is no
pending request queue, caching, coalescing, retry or automatic fallback. Two
identical explicit calls are distinct opportunities; admitted action occurrences
and intentional repetitions remain exclusively in canonical Control order.

Recheck stored flag, host decision and local lifetime immediately before and
after callback and delivery. Freeze detached metadata. Foreign, stale, malformed,
throwing, cancelled or disabled admission cannot start work. The callback
receives its original identity-bound decision and AbortSignal. It must still
use current game authority, native revision guards and stable operation IDs
before any world effect. A budget decision is neither consent nor a capability,
knowledge grant, model confidence, request authority or world receipt.

Reuse core ports to retain slots until real callback settlement even after
timeout, rollback, cancellation and resume. Expose only aggregate callback and
outcome counters, never character IDs or private decision references. A
pause aborts/detaches both pools; resume reattaches the same pools and cannot
free outstanding work. Caps remain immutable for an instance. Drain outstanding
callbacks before replacing the instance; the host must not use recreation or
restart to evade distributed/native work reconciliation.

Feature `harmony.actor.services.enabled` remains default off. Host isEnabled
reads its stored evaluator. Rollback stops new optional work and calls pause;
it does not freeze the world clock, discard pending effect receipts, release
safe-body protection or prevent the separate authorised recovery path.

## Validation and limits

TDR0003 defines requirements-first tests and synthetic sweeps. Exercise real
released port/core/service composition, overload, tier/owner changes, failed
services, aborts, timeouts and late settlement. No actual model or GPU is needed.
The >=.90 calibrated complete binding/full250ms/zero-wrong action gates remain
in the existing service/plan boundary. Budget timing is not that full deadline.
This public helper does not qualify native game policies, production capacity,
fairness, persistent recovery, hosted storage, hidden-knowledge isolation,
semantic understanding, voice or accessible UI. Those remain site2623 and
their owning tasks; no feature flag, live host or private assets change here.
