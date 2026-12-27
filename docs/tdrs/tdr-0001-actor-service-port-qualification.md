# TDR0001: Actor service implementation and qualification

Task153 / Story site2614 / Feature2606. Implements ADR0022. The services flag
remains stored off; runtime/knowledge/world-continuity stay off too.

1. Confirm ownership and flags before edits. Reuse current qualified main and
   preserve other owners' worktrees. Baseline0.6.18 has85 passing tests and strict
   type checks. Record the design before source.
2. Adopt only the qualified registry game-runtime0.4.0 dependency. Its main/CD,
   sealed registry bytes, signed main-workflow provenance, current npm signatures,
   strict/module/browser/legacy consumers and actual game/native SDK fixtures
   passed. No private imports, source aliases or copied core implementation.
3. Add failing tests for the optional service entry, bounded cognitive context
   assembled from actual core projections, text/transcript equivalence and
   periodic/event/interrupt requests. Keep transport provenance outside semantic
   dispatch choices. Exercise observations and previous outcomes without a
   bell-specific handled-state rule.
4. Test Analyst wait/typed proposals, safe Chat and Learning proposals, current
   available actions/evidence and absence of any actor/world mutation. Reuse core
   typed-plan preparation and its authenticated qualification; do not dispatch
   actions from keyword hints or self-reported model confidence. Supply the actual
   immutable parsed binding to host qualification; test rejection of a changed
   action even when both actions are currently offered.
5. Test absent/disabled/rollback and missing/failed/replaced/cancelled services.
   Hold noncooperative work against the existing bounded port capacity. Include
   context acquisition inside the same timeout/cancellation lifetime.
6. Bind Analyst work to original host receipt/clock; inject slow context, a late
   response, stale control, focus-away-and-return and a renewed lease. Rejection
   must preserve actor/FIFO/history. Confidence>=0.90 and complete250ms are fixed;
   no test-only extension or easier accuracy assertion.
7. Run full tests and>=80% every coverage metric, with every changed executable
   source in LCOV. Run strict types/lint/build/full audit and package/privacy
   checks. Actual installed ESM/CJS/strict.mts/.cts/browser/legacy tests must cover
   the optional entry and its declaration dependency graph.
8. Qualify pinned actual game composition in isolated fixtures, preserving private
   System/history/renderer work and live configuration. Record source/version,
   original request timing, accepted proposals/outcomes and replay purity. State
   clearly which world/knowledge policies are synthetic.
9. Review/freeze/push, verify exact-head CI, its combined coverage gates, all
   configured external checks and main CI. The current repository CI publishes no
   external coverage status; do not claim an external pass. Preserve every
   configured check and the >=80% internal gates and changed-source LCOV. Use only
   main/cd.yml/production for publication. Verify registry bytes, artifacts,
   provenance, signatures and consumers before host adoption or Task completion.

No paid provider/voice or GPU work is necessary for these adapter gates. They do
not qualify the semantic specialist, production world admission, full journals,
MCC discovery/mastery policy or independently configurable activity scheduler.
