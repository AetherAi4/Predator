# BLU4 incident bundle v2

A receiver uses `blu4.incident-bundle/v2` for episodes containing a swarm response step, a
`blu4.response-budget-breach/v1` record, or a signed stop record (`blu4.ladder-stop/v1`,
`blu4.ladder-resume/v1`; see [stop records v1](blu4-stop-records-v1.md), Lane 113). Historical v1 bundles keep their original signing domains,
record vocabulary, and verification rules.

## Seal and encoding

The v2 outer object keeps exactly `schema`, `items`, and `seal`. The seal has the same fields and
ordering rules as v1. Its statement schema and Ed25519 message domain are both `blu4.incident-seal/v2`.
The signed message is the ASCII domain, a NUL byte, and the ASCII canonical JSON of the statement.
The seal commits to SHA-256 digests of the complete canonical items in order. A wrapper with a
different version from its authenticated seal is refused.

## Swarm

A swarm response is host-wide. Its `source_ref` is null. The standing authority has effect
`swarm-admission`. A swarm apply adds signed `admission` containing `known_set_digest`,
`known_clients`, `firing_sources`, and `per_source_capacity`. The apply requires a nonempty known set
and firing sources above the per-source capacity. A confirm instead carries `known_set_digest`,
`unknown_sources`, `unknown_requests`, and `unknown_served`.

A receiver may journal an apply as `DISPATCH_PENDING` before it calls the adapter. Its
`adapter` phase records `ADAPTER_ACKNOWLEDGED`, `ADAPTER_REFUSED`, or `OUTCOME_UNKNOWN` with the
same effect ID. An observed refusal or a subsequent verified undo closes the proposed effect.
An apply missing terminal evidence remains incomplete even if its seal and all present signatures
verify. A lost acknowledgement stays visible after rollback. Publication contains no client
addresses.

## Response budget breach

The receiver signs the canonical body of `blu4.response-budget-breach/v1` with Ed25519 and
encodes the detached 64-byte signature as padded standard Base64. The body carries its receiver
ID, sequence and prior body digest, signed attempt, projected counts, in-force effect IDs,
owner budget and its canonical digest, breached limit, and timestamp. A breach is local to
the named receiver and host. Counters must substantiate the named limit.

The breach predates dispatch. The source-share allowance is the floor of recent source count
times the configured ppm share divided by one million. The four limit reasons are
`effects_per_hour`, `source_share`, `hosts_in_safe_mode`, and `hosts_host_wide` in the receiver's
check order. Swarm and safe mode both count against the configured host-wide limit. Readers
can see whether per-source steps triggered the breaker before swarm was proposed.

## Stop records

A stop in force at any time during the episode, and a resume made during it, go in. Each must be signed by the
receiver that sealed the bundle, and a resume must lift stops that are verified records in the same bundle. The
timeline marks every step that expired and every safe-mode recovery that happened while a stop was in force. Format,
checks and vectors: [stop records v1](blu4-stop-records-v1.md) and `tools/blu4-stop-vectors`.

## Vectors

The synthetic vectors in `tools/blu4-incident-v2-vectors` use separate public trust files
for swarm and budget. Verify with `predator-verify blu4-incident FILE --trust TRUST` or drop
the bundle and corresponding trust file into the offline page.

## Status

Every claim carries one label: **measured**, **built-not-run** or **design**.

| Piece | Label |
| --- | --- |
| The three verifiers (Python shell, Node shell, offline page) on the 15 pinned cases | **measured**: byte-identical output and matching exit codes, in a development container; the page was also run in Chrome |
| The five `replay-*` bundles | **measured** as files: written by an installed receiver replaying synthetic sensors offline with a counting adapter fixture. No live adapter was called |
| The other vectors | Synthetic, signed with keys made for the vectors |
| A v2 bundle from a receiver on a real host | **built-not-run** |
| Hosted CI | Did not run |

A bundle that verifies shows its records are intact and signed by the keys in the trust file. It does not show
that an adapter changed anything upstream: an `OUTCOME_UNKNOWN` stays unknown.
