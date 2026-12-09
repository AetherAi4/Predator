# BLU4 signed stop records v1

Status: **draft**, Lane 113. Every claim carries one label: **measured**, **built-not-run** or **design**.

Two stops used to leave no signed trace.

- The promotion ladder's stop switch was a row in the receiver's ledger. Nothing signed it. So an effect that ran out
  while the switch was down read as `expiry` in every decision outcome and incident bundle, as if it had simply been
  left to lapse.
- A route sensor that shut down cleanly sent nothing. It looked the same as one that crashed or was cut off.

This note adds three records. None changes a byte of the [BLU4 contract v1](blu4-contract-v1.md), what the stop
switch does, or who may resume. They only record.

## `blu4.ladder-stop/v1`

The receiver signs one in the same transaction as each pull of the stop switch. Ed25519 by the receiver key, with
the contract's byte rules: the signed message is the ASCII schema, a NUL byte, and the canonical JSON of the
statement. The envelope is `{"signatures": {"Ed25519": ...}, "statement": ...}`.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | as for any receiver-signed contract object |
| `parent`, `generation` | the stop trace is one chain per receiver: `null` and `1` for the first record, then the digest of the record before it and a generation one higher |
| `stop` | digest of the switch's own record (`predator.defense.blu4-autonomy-stop.v1`) in the ledger |
| `set_by` | `owner`, `breaker` or `operator` |
| `by` | the owner's id, the receiver's own id for the breaker, or the operator id given to the switch |
| `by_key_fingerprint` | the owner's key fingerprint when `set_by` is `owner`; otherwise `null` |
| `limit`, `breach` | for the breaker only: the response budget limit breached and the digest of the `blu4.response-budget-breach/v1` record (as an incident bundle lists it); otherwise `null` |
| `in_force` | the digests of the records that applied each effect in force at that moment, sorted, at most 256: a response step's `apply` record and a safe-mode `blu4.action/v1` with no recovery yet. `null` when the receiver had no view of its effects or there were more than 256. Never guessed as empty |
| `at_ms` | when the switch was pulled |

The switch needs no signature to pull: anyone who can run a command on the receiver may lower authority. So
`set_by` `operator` means only that: someone with access gave that id. `owner` is used when the id given is the
owner's, and names the owner's key. A switch that cannot be signed still stops: the record is best effort, the stop
is not. **built-not-run** on a real receiver; **measured** in AETHER-PREDATOR-M tests.

## `blu4.ladder-resume/v1`

The owner resumes with a hybrid-signed `predator.defense.blu4-autonomy-resume.v1`, exactly as before. When the
ledger accepts it, the receiver signs one resume record in the same transaction.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint`, `parent`, `generation` | as above; `parent` is the newest stop, which the owner's resume named |
| `owner_resume` | digest of the owner's signed resume |
| `issuer`, `issuer_key_fingerprint` | the owner who signed it |
| `lifts` | the stop records lifted, sorted; never empty |
| `in_force` | as above, at the moment of the resume |
| `at_ms` | when the ledger accepted it |

A stop pulled before Lane 113 has no signed record, so a resume that only lifts such stops signs nothing.

## The sensor stop: `blu4.sensor-stop`

Not a new schema. A sensor that shuts down cleanly signs one last ordinary `blu4.observation/v1` in its own chain,
like the [heartbeat](blu4-sensor-kit-v1.md):

| Member | Value |
| --- | --- |
| `rule_id` | `blu4.sensor-stop` |
| `state` | `quiet` (never `healthy`, so it can never become recovery evidence; no receiver agrees on this rule) |
| `parent`, `generation` | the next link in the sensor's chain |
| `facts_digest` | digest of `blu4.sensor-stop-facts/v1`: sensor, asset, reason `clean-shutdown`; the facts stay on the host |

The AntiFlock route agent writes one per capture origin when it is told to stop and its loop returns. A coverage map
shows that cell `stopped`, with the time. A sensor that goes silent with no stop record stays `blind`.

Removing the last record of a chain cannot be seen by anyone reading the chain alone, and the stop record is the
last one. Removing it makes the cell read `blind`, never `stopped`, which is the safe direction. Changing it breaks
its signature.

## How readers use them

- **Incident bundles** (`blu4.incident-bundle/v2`) carry every stop in force at some time during the episode and
  every resume made during it. A bundle with either is v2. The checks: signed by the receiver that sealed the bundle;
  member bounds as above; a link inside the bundle must hold; a resume must lift stops that are verified records in
  the same bundle. The timeline prints the stop (who, how many effects in force) and the resume, and every step that
  expired and every safe-mode recovery that happened while a stop was in force reads
  `... under the stop switch (stop sha256:...)`. A stop with no resume in the bundle is listed under
  "Still in force".
- **Decision outcomes** ([v1](blu4-decision-outcome-v1.md)): an effect that ran out (`expiry`, or a safe-mode
  `recovery`) while a verified stop was in force and not yet lifted ends `stop-switch`, citing the stop record. A
  response step ran out at its not-after, so that is the time compared, not when the undo was written. A breach that
  lists the effect still reads `breaker`. A stop or resume that does not verify, or a resume that lifts a stop the
  bundle does not hold, makes that ending `unverified`.
- **`predator-verify blu4`** takes the exported trace (`blu4-ladder export-stops`) like any chain: each record must
  follow the one before it, and a resume must lift earlier stops by the same receiver. A route sensor's chain prints
  `sensor stopped cleanly` on its stop record.

## Vectors

`tools/blu4-stop-vectors`, written by AETHER-PREDATOR-M `scripts/blu4_lane113_vectors.py` from the Lane 89 episode
with the real ledger's stop switch, signed with the published fixture keys. Two valid bundles (a stop then the owner's
resume; a stop still in force at close), five refused bundles (the stop or the resume changed or removed; the stop
removed and the seal re-signed by the receiver itself), the stop trace, and a route chain ending in its stop.
`node tools/blu4-stop-vectors/crosscheck.mjs --check` runs every case through the Python shell, the Node shell and the
browser core and fails on any difference in output or exit code.

## Status

| Piece | Label |
| --- | --- |
| Ladder records, bundle and outcome readers, coverage `stopped` cell | **measured** in AETHER-PREDATOR-M tests, in a development container |
| The three verifiers on the pinned cases | **measured**: identical output and exit codes, Python 3.13 and Node 24.23, in a development container |
| AntiFlock route stop record | **measured** in AntiFlock unit tests; **built-not-run** on a guest |
| On a real receiver or host | **built-not-run** |
| Hosted CI | Did not run |

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
