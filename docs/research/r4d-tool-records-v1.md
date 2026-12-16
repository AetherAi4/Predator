# R4D tool records v1

A model working a mission can call a small set of read-only analysis tools: the R4D offline checks, and tools that
look at the mission's offline evidence. Each call, whether it ran or was refused, leaves one signed record. This
note is the format of that record and what `predator-verify` checks. It carries formats and behaviour only.

The record sits beside the two a driver run already writes ([mission drivers v1](r4d-mission-drivers-v1.md)):
`predator.driver-step/v1`, one per model call, and `predator.driver-read/v1`, one per model call that was shown
source. All three are sealed by the engine's run key with the same envelope and chained the same way.

## What a tool call is

- A reply asks for a tool with a line `tool: <name> <one JSON object>`. The engine runs the call and the next model
  call carries the result.
- Every tool is read-only. A tool reads only the mission's own evidence pool (an artifact is named by its SHA-256
  digest and by nothing else) or the mission's pinned source. It opens no connection and runs nothing from the
  evidence.
- A tool result is typed members: numbers, booleans, digests, words from fixed lists. A name taken from an export
  reaches a result only as a quoted object, as in [scan records v1](r4d-scan-records-v1.md); a string value of an
  export does not reach one at all. The result is sent to the model inside an untrusted-content frame.
- A scan answer is a fact. No tool takes one as an argument and no tool result changes one. The only thing a model
  can do about `cannot_tell` is ask the owner for evidence (`evidence.request`).
- A record carries no prompt, no arguments and no result: only their digests, sizes and fixed words.

## `predator.driver-tool/v1`

One per tool call, in the run folder's `tools.jsonl`, one canonical JSON envelope per line:

```json
{"signatures": {"Ed25519": "<base64url, 64 bytes>"}, "statement": {...}}
```

The signature is Ed25519 over `schema`, a NUL byte, and the canonical JSON of the statement. The statement has
exactly these members:

| Member | Meaning |
| :--- | :--- |
| `schema` | `predator.driver-tool/v1` |
| `signer`, `signer_key_fingerprint` | the engine run key: its id and its contract v1 key fingerprint |
| `mission_id`, `mission_digest` | the mission, and the digest of its signed record |
| `node_id`, `chain_id`, `role` | the step, chain and role label of the role call |
| `seq`, `prev` | the record's place in the file from 0, and the envelope digest of the record before it (null first) |
| `turn` | which tool turn of its role call, from 0 |
| `call` | the line's place in the reply, from 0 |
| `step_record_digest`, `request_digest` | the `predator.driver-step/v1` of the model call whose reply asked for this call, and what that call was sent |
| `tool` | the tool's name when it is a plain tool name, else null |
| `tool_digest` | SHA-256 of the name as the reply wrote it |
| `arguments_digest` | digest of the canonical arguments, or of the line's bytes when they did not parse |
| `inputs` | the evidence digests the call named, sorted, at most 16 |
| `status` | `ok` (the tool ran) or `refused` |
| `refusal` | null, or one fixed word (below) |
| `result_digest`, `result_bytes` | digest and size of the canonical result as sent; null and 0 when refused |
| `budget_bytes` | the byte budget one result had; `result_bytes` is never over it |
| `cache` | `miss` (the tool ran), `hit` (the same call was answered earlier in this role call and its result was sent again), null when refused |
| `in_slice` | whether every input was in the evidence routed to this chain. False until routing exists |
| `at_ms` | when the record was sealed |

Refusal words: `malformed`, `unknown_tool`, `tool_unavailable`, `outside_pool`, `outside_focus`, `not_authorized`,
`input_refused`, `not_cannot_tell`, `duplicate`, `too_many`, `no_turns_left`, `over_budget`, `over_cap`.
`outside_pool` is a call that named a digest the mission's pool does not hold: refused, and recorded like any other.

## What `predator-verify` checks

```
predator-verify chain <tools.jsonl> [run.json] (--trusted-key PEM | --trusted JSON)
```

`chain` given one file whose name ends in `.jsonl` reads it as a tool record file. The trusted key is the run key.
For each line, in this order, stopping at the first failure:

1. the line is strict JSON: an object with exactly `signatures` (exactly one `Ed25519` string) and `statement`;
2. the line is the canonical JSON of that object, byte for byte;
3. the statement keeps its format: exactly the members above, each with its type and bound, and
   - a call that ran names its tool, a result digest, a size above 0 and within `budget_bytes`, and `cache`; it is
     one of the first 4 calls of its reply and in one of the first 3 tool turns;
   - a refused call carries one of the fixed words and no result, no `cache`, and `in_slice` false;
   - `turn` 3 is used only by `no_turns_left`, and `too_many` only from the fifth call of a reply on;
   - `tool` is null only for `malformed` or `unknown_tool`;
4. `seq` is the line's number and `prev` is the envelope digest of the line before;
5. `signer_key_fingerprint` is the fingerprint of a trusted key, and the signature verifies under it;
6. the calls of one reply are consecutive records with `call` counting from 0, and all name the same turn, step,
   chain, role and request;
7. every record names the same mission and signer as record 0.

A record that breaks rule 3 fails with `record N: breaks its format (<the rule>)`. Then, with a `run.json`, the run
summary's `tool_records` and `tools_head` must be this file's count and its last envelope digest. The run summary
is not signed: it catches a file cut at its end or extended, not someone who also rewrites the summary.

On a pass:

```
tools.jsonl PASS | predator.driver-tool/v1 | ed25519 | key <name> <fingerprint> | 7 records | 3 ran | 4 refused
run.json MATCH | the run summary names 7 tool records and this head (the summary is not signed)
Tool records PASS | mission "m-fixture-1" | head sha256:...
```

## What is and is not checked

- **(measured)** One changed record, one removed from the start or the middle, two swapped, a file extended, a
  record under another key, and a record re-signed by the run key with a claim the format does not allow each fail,
  with the same bytes from the Python shell, the Node shell and the browser core.
  `node tools/tool-record-vectors/crosscheck.mjs --check` runs all three on every case in
  `tools/tool-record-vectors/cases.json`.
- **(measured)** A file cut at its end verifies as a shorter chain by itself and fails against its run summary. Both
  are vectors. Pin the head a pass prints when the summary cannot be trusted.
- **(not checked here)** That a tool record's `step_record_digest` names a real, answered model call.
  `predator-verify` does not read `predator.driver-step/v1` or `predator.driver-read/v1` yet (see
  [mission drivers v1](r4d-mission-drivers-v1.md)); the engine's own verifier checks that link.
- **(not checked here)** What a tool returned. A record holds a digest of the result, never the result.
- A PASS says these records are the ones the run key signed, in order. It says nothing about whether a model read
  a result well, and a tool call never makes a finding verified: only the mission's own native check does.

## Vectors

`tools/tool-record-vectors/` holds one real scripted role call (no model was called): seven tool calls over two
turns against a synthetic evidence pool, three that ran and four refused (a digest outside the pool, a tool that
is not available, a fifth call, an unknown name), with the public half of the test run key. The other folders are
that file changed one way each. `manifest.json` pins every vector file and this note. The vector's run summary
keeps only the members that say whose records these are and where they end.
