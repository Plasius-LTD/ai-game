# ADR0025: Reject ambiguous actor service JSON members

Status: Accepted design for Task ai-game154 / Story site2614 / Feature2606 /
Epic2602. The inherited `harmony.actor.services.enabled` flag remains off.

The proposal transport is JSON text. Native JSON.parse keeps the last value of
a repeated object member; the exact-key and typed binding checks see only that
value. Ambiguous raw action, target or request identities must not become a
single seemingly valid proposal by silent overwrite, even when both values
are identical. Do not change semantic resolution, host qualification, target
selection or native admission.

After the existing byte bound and JSON syntax validation, scan the validated
wire text once using an iterative object/array stack. Decode only object member
name strings using native JSON string semantics; reject repeats within the
same object, including escape-equivalent names. String values, nested arrays,
separate objects and case-distinct names are not duplicates. Memory and work
remain proportional to the already bounded wire input; no recursive traversal,
provider call, new dependency, coercion or output rewriting. Reject without
recording raw text or member values. The same activation/proposal wire boundary
returns its existing invalid-request/invalid-output results. Valid input reaches
the unchanged exact shape, deadline (250 ms from original receipt), calibrated
confidence (>=0.90), host context/qualification and native checks.

Test raw paired accept/reject cases, escapes, nested target arrays, identical
duplicates, harmless quoted content and valid sibling members. Verify the
actual packed ESM/CJS entry with the released game-runtime dependency. No
actor mutation, score fusion, model promotion or flag changes.
