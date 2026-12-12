# Console approvals and task starts v1

Status: **draft**, Lane 134 (records) and Lane 134b (this note, the verifiers, a run inside an agent). Every claim
carries one label: **measured**, **built-not-run** or **design**.

The Predator console can now answer a question an agent or a receiver asked, and start a preregistered range task.
Each of those is one record signed with the operator's key by a local signer on the operator's machine. The page
never holds the key, the agent never signs, and a chat message is never an answer.

This note adds one unsigned format and two signed ones. None changes a byte of the
[BLU4 contract v1](blu4-contract-v1.md). Both signed records use the contract's byte rules and are signed by an
operator enrolled in the same `blu4.trust/v1` file that already enrols operators for
[BLU4 answers](blu4-answer-queue-v1.md). It says nothing here about thresholds, lapse times chosen in deployment,
or which calls a gate holds: those stay private.

A routine class of gate holds can be answered once with a signed, expiring rule: see
[standing approvals v1](standing-approvals-v1.md) (Lane 170).

## `predator.approval-card/v1` (unsigned)

A question, written by whatever asked: the execution gate (`gate-hold`), the BLU4 answer queue (`blu4-answer`), the
R4D waiver step (`waiver`) or the promotion ladder (`promotion`).

| Member | Value |
| --- | --- |
| `schema` | `predator.approval-card/v1` |
| `card_id` | 1 to 128 characters: a letter or digit, then letters, digits and `. _ : / @ -` |
| `kind` | `gate-hold`, `blu4-answer`, `waiver`, `promotion` or, from Lane 185, `standing-draft` |
| `asked_by`, `action`, `rule` | who asks (at most 128), the action in words (512), the rule that stopped it (256). Each is not only spaces and has no C0 or C1 control character |
| `argument_digest` | `sha256:` digest of exactly what would run (for a gate hold, the tool and its arguments) |
| `scope` | `null`, or `{engagement_id, receipt_digest}` naming the scope receipt the action falls under |
| `asked_at_ms`, `lapses_at_ms` | safe integers, `lapses_at_ms` later than `asked_at_ms` |
| `subject` | an object: the detail a person reads (the call preview, the decisions in a group, the waiver terms, the owner's command) |

Its digest is SHA-256 over its canonical JSON (sorted keys, no spaces, ASCII escapes), the same canonical JSON the
verifiers use everywhere. An answer binds to that digest, so a card that changes after it was shown is a different
card.

**No answer means it lapses.** A card is waiting until a verified answer names it, and lapsed once `lapses_at_ms`
passes. For a gate hold, lapsed means the call did not run: the gate's timeout action is always deny.

## `predator.operator-approval/v1` (signed by an operator)

Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most 32768 bytes. The signed message is
the ASCII schema, a NUL byte, and the canonical JSON of the statement. No parent, no generation.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the operator's id and key fingerprint in the trust file |
| `card_id`, `card_digest`, `kind` | the card answered and its digest. `kind` is `gate-hold`, `blu4-answer`, `waiver` or (Lane 185) `standing-draft`: a promotion needs the owner's hybrid key and is never answered with this record |
| `argument_digest` | the card's |
| `answer` | `approve` or `deny` |
| `produced` | digests of the records the asking system already reads, signed in the same act (a `blu4.answer/v1` or `blu4.group-answer/v1`, an R4D waiver), sorted, no duplicates, at most 256 |
| `nonce` | 32 lowercase hex digits |
| `shown_at_ms`, `at_ms`, `lapses_at_ms` | when the page first showed the card, when the answer was signed, and the card's lapse time. `shown_at_ms <= at_ms < lapses_at_ms` |

## `predator.task-start/v1` (signed by an operator)

Same envelope and byte rules.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | as above |
| `chain_id`, `catalog_digest` | a preregistered chain and its catalog digest. There is no free-form goal |
| `target` | the guest address it runs against (1 to 253 characters, as for card text) |
| `action` | `execute_bounded` |
| `scope_receipt_digest`, `engagement_id` | the scope receipt in force when it was signed |
| `nonce`, `shown_at_ms`, `at_ms` | as above; `shown_at_ms <= at_ms` |

A start never widens a scope. Whatever runs the chain verifies the record, refuses a replay, refuses a chain outside
the preregistered set or held out from manual starts, refuses another scope receipt, and asks the scope gate again
at that moment. Those are the runner's rules, not the verifiers'.

## `standing-draft` (Lane 185, additive)

One new value of `kind`, on the card and on the approval of it. Nothing else changes: every card and every approval
written before reads byte for byte as before, and a reader that does not know the value refuses the card as an
invalid kind, as it would any other unknown kind.

A `standing-draft` card is a [standing approval](standing-approvals-v1.md) nobody has signed, written by AETHER-PREDATOR-M
when the operator approved the same gate hold five times in a row in one mission. Unsigned, it does nothing.
`subject.proposal` is the exact rule it would become (`tool`, `argv_prefix`, `applies_to`, `decision: allow`,
`max_uses`, `expires_after_signing_ms`, and the mission and scope receipt digests it was built from);
`subject.records` lists the five answers behind it by card id, card digest and answer digest; `subject.left_out`
names any answer that did not verify; `argument_digest` is the digest of `subject.proposal`. The local signer
answers one only with `approve`, and only after rebuilding the five from the records itself, and in the same act
signs the `predator.standing-approval/v1` with `from_card` naming the draft. A draft is never denied; dismissing one
is kept in the operator's browser and writes nothing.

`predator-verify blu4` checks a `standing-draft` card and its approval exactly as it checks a gate hold and its
approval: shape, digest, signature, enrolment, lapse, single use. It does not rebuild the five answers from the
inbox; that is the signer's check, and the card lists them so a reader can.

## What `predator-verify blu4` checks

Both records are BLU4 objects to `predator-verify blu4`, in the Python shell, the Node shell and the browser page.
For each one: the envelope and byte rules, the members above, a signer enrolled with the role `operator` (a receiver,
sensor or owner key is refused), the key fingerprint, and the Ed25519 signature.

An approval card given in the same run, before the answer, is read as a card: its members are checked and its digest
printed (`CARD` line). Then:

- an approval for that card must carry its digest, its argument digest, its kind and its lapse time, and say it was
  shown no earlier than the card was asked; otherwise it is refused;
- an approval whose card is not in the run still verifies, and its line says `card not given`;
- in one run, no card is answered twice and no nonce is used twice (approvals and starts share the nonce check).

The browser page puts dropped cards first, then the records, in one run.

It does not decide whether an answer arrived in time for the asking system, whether a start was admitted, or
whether a nonce was used in another run. Those need the asking system's own consumed list.

## Vectors

`tools/console-approvals-vectors`, written by AETHER-PREDATOR-M `scripts/console_approvals_vectors.py` with the
Lane 134 code (`inbox.gate_card`, `records.approval_statement`, `records.start_statement`), fixture keys from fixed
seeds, fixed times and nonces, so a rerun writes the same bytes. Five valid runs and thirteen refused ones: an
approval changed after signing, an approval for a card edited after it was answered, the same answer twice, a card
answered twice, a reused nonce, an answer at the lapse time, an unenrolled key, an enrolled name with another key, a
receiver key, a pretty-printed envelope, a card missing a member, a start changed after signing, and a start
reusing a nonce. Lane 185 appends four, built with `propose.draft_card`: a signed draft with and without its card
(valid), a draft whose proposal changed after it was signed, and a draft's approval relabelled as a gate hold
(refused). The earlier eighteen are unchanged. `node tools/console-approvals-vectors/crosscheck.mjs --check` runs every case through the three
verifiers and fails on any difference in output or exit code, or a stale `manifest.json`.

## Status

| Piece | Label |
| --- | --- |
| The three verifiers on the 22 pinned cases | **measured**: identical output and exit codes, Python 3.13 and Node 22.23, in a Claude cloud workspace (Lane 185 run) |
| The records, the local signer and the gate channel | **measured** in AETHER-PREDATOR-M tests, in the same workspace |
| The gate channel inside a running agent: approved and denied from the console, one left to lapse, one typed "yes" in chat and `/approve` in the terminal (both approve nothing), and one asked with the signer stopped (lapses closed) | **measured**, AETHER-PREDATOR-M Lane 134b trial, on loopback with a scripted model and a script as the operator |
| Chat over the live Aether model and the Aether Agent bridge | **built-not-run** |
| On a real operator machine with a person answering | **built-not-run** |
| Hosted CI | Did not run |

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
