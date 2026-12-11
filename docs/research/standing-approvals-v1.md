# Standing approvals v1

Status: **draft**, Lane 170. Every claim carries one label: **measured**, **built-not-run** or **design**.

Some gate holds come back again and again during one mission: the same search, the same `git status`. Answering
each one by hand is slow, and it teaches the operator to click without reading. A standing approval answers one
exact class of hold once, with the operator's signature, a required expiry of at most 24 hours, and a use limit.
Past either limit, or once revoked, the hold goes back to a card.

This note adds two signed formats and one unsigned journal entry. None changes a byte of the
[BLU4 contract v1](blu4-contract-v1.md) or of [console approvals v1](console-approvals-v1.md). Both signed records
use the same byte rules and the same `blu4.trust/v1` operator enrolment as `predator.operator-approval/v1`. The
mission and scope shapes they name (`predator.mission/v1`, its `mission_id` and `scope_receipt_digest`) come from the
mission lanes that build alongside this one.

## `predator.standing-approval/v1` (signed by an operator)

Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most 32768 bytes. The signed message is
the ASCII schema, a NUL byte, and the canonical JSON of the statement.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the operator's id and key fingerprint in the trust file |
| `applies_to` | exactly one of `{"mission_id": ID}` or `{"scope_receipt_digest": "sha256:..."}` (any mission under that scope receipt) |
| `tool` | the exact tool name. In v1 only `commands.run` carries an argv, so it is the only tool a rule can name |
| `argv_prefix` | 1 to 8 exact strings. A call matches when its argv starts with them, string for string |
| `decision` | `allow` or `deny` |
| `at_ms` | when it was signed |
| `expires_at_ms` | required. Later than `at_ms` and at most 24 hours (86 400 000 ms) after it |
| `max_uses` | 1 to 1000 |
| `from_card` | `null`, or `{card_id, card_digest}` of the card it was made from |
| `nonce` | 32 lowercase hex digits |

A record whose `argv_prefix` already falls in a never-coverable class (below) is malformed and is not signed.

## `predator.standing-approval-revoke/v1` (signed by an operator)

Same envelope and byte rules. Members: `schema`, `signer`, `signer_key_fingerprint`, `rule_digest` (the record
digest of the rule), `at_ms`, `nonce`. Any enrolled operator may revoke any rule.

## How a hold is decided

The gate channel runs for one mission. Before it raises a card it reads the signed rules. A rule decides a hold
only when all of these hold at that moment:

- it verifies under an operator key enrolled in the trust file now;
- it applies to the channel's mission;
- `at_ms <= now < expires_at_ms`, it is not revoked, and fewer than `max_uses` uses have been written;
- its tool is the call's tool and its `argv_prefix` is a prefix of the call's argv;
- the call is not in a never-coverable class.

A matching `deny` wins over a matching `allow`; then the longest prefix; then the rule that expires first. Anything
else raises a card exactly as before. A different command is a different class: it raises its own card.

**Never coverable.** Whatever a rule says, these always raise a card, and a `deny` rule is not applied to them
either, so no rule can stand between the operator and the stop switch:

- anything that may write outside the mission's clone: a working directory outside it, or any argument that is an
  absolute path, a home path, or climbs out with `..` (also inside `--flag=value`), or a file tool;
- any network call off the machine: known network clients and package managers, `git` remote commands, any
  argument that is a URL or `user@host:`. The mission declares no destination for commands, so none is "already in
  the mission";
- promotions, scope, and the stop switch (matched in the tool name and in every argument, so the check errs toward
  a card);
- anything that is not a single simple command: a shell or wrapper, inline code (`-c`, `-e`), shell control
  characters, an executable given by path, or arguments other than the working directory, argv and timeout.

## `predator.standing-approval-use/v1` (unsigned journal entry)

Each use claims one numbered slot by exclusive file creation, so two agents cannot both take the last use. The
entry names `rule_digest`, `decision`, `use` (1-based), `max_uses`, `request_id`, `tool`, `argument_digest` (the
same digest a card would carry), `mission_id` and `at_ms`. It holds no argument text.

The gate channel holds no key, so this is a journal line, not a signed record. A reader treats an entry as valid only
when it names a verified rule, its number is within that rule's `max_uses`, its decision and tool are the rule's, and
its time falls inside the rule's window. Any other entry is shown as unverified, never dropped and never counted.

The console's card history shows each one as "decided by: rule" with the rule's digest.

## Status

| Piece | Label |
| --- | --- |
| Twenty identical holds raise one card; the other nineteen are decided by the rule and cite its digest; a slightly different command raises a new card | **measured**, AETHER-PREDATOR-M Lane 170 tests (gate channel, local signer and console in Chromium), Python 3.13, in a Claude cloud workspace |
| Past expiry, past `max_uses`, after revocation: back to a card. Each never-coverable class tried with a matching rule in force | **measured**, same tests |
| `predator-verify` reading these records | **design**: the verifiers do not read them yet |
| Inside a real mission run with a person answering | **built-not-run** |
| Hosted CI | Did not run |

AI assistance: Claude (Anthropic) wrote this note with Brandon Barrante as owner.
