# R4D drivers v1

Status: **draft**, Lane 165. Every claim carries one label: **measured**, **built-not-run** or **design**.

An R4D mission can be driven by a hosted model, a model hosted on the operator's own machine or LAN, or a model on
a host with no route out at all. All three sit behind one contract: an OpenAI-compatible `/models` and
`/chat/completions` endpoint, named in one catalog file the owner edits. This note gives the two formats a reader
sees, `predator.driver/v1` and `predator.driver-step/v1`, and how the runner behaves. It does not change a byte of
the [BLU4 contract v1](blu4-contract-v1.md). Endpoint addresses, keys and prompts are not part of either format.

## `predator.driver/v1` (unsigned)

One entry per model, derived from the owner's catalog.

| Member | Value |
| --- | --- |
| `schema` | `predator.driver/v1` |
| `driver_id` | 1 to 64 characters: a letter or digit, then letters, digits and `. _ : -` |
| `kind` | `api` (hosted), `local` (loopback or an owner-listed private address) or `offline` (a local endpoint on a host with no route out) |
| `model_id` | the exact model name the endpoint serves |
| `endpoint_class` | `loopback`, `private` or `public`, from the endpoint's address |
| `sends_data_off_machine` | `true` for every `api` driver and for any endpoint that is not loopback or an owner-listed private address |
| `secret_ref` | `null`, or where the key lives: `env:NAME` or `keyring:NAME`. Never the key |

`endpoint_class` and `sends_data_off_machine` are **derived, never typed**: a catalog entry that types either is
refused. Only an address literal or `localhost` can be loopback or private; a DNS name is `public`, because what
it resolves to can change after the owner checked it. Only private ranges may be listed as on machine. A `local`
or `offline` driver whose endpoint is `public` is refused. A key is never sent over plain HTTP off loopback.

The endpoint URL stays in the owner's catalog. It is not a member of this record, of a step record, or of a log
line. **built-not-run** for real hosted and real local models; **measured** against loopback stubs (below).

## `predator.driver-step/v1` (signed by the mission runner)

One record per mission step. Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most
32768 bytes; the signed message is the ASCII schema, a NUL byte and the canonical JSON of the statement (the
contract v1 byte rules). The signer is the mission runner's key. The operator signs the mission; the runner signs
what happened in it.

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the runner's id and key fingerprint |
| `mission_id`, `mission_digest` | the `predator.mission/v1` this step belongs to, and the digest of its signed record |
| `role`, `node_id`, `step` | the mission role, the exploration-graph node, and the step number counting from 1 |
| `parent` | `null` at step 1, else the digest of the previous step record in the same role run |
| `request_digest` | SHA-256 over the canonical JSON of the messages and parameters. The same whichever driver is asked |
| `outcome` | `answered` or `no_driver` |
| `driver_id`, `model_id`, `driver_digest` | the driver and exact model that answered, and the digest of its `predator.driver/v1` entry. `null` when no driver answered |
| `endpoint_class`, `sends_data_off_machine` | copied from that driver entry. `null` when no driver answered |
| `attempts` | every driver tried, in the role's order, up to the one that answered: `{driver_id, model_id, result, reason}` with `result` `answered`, `failed` or `skipped`, and a reason unless it answered |
| `fallback_reason` | `null` when the first driver answered, else the first attempt's reason |
| `response_digest` | SHA-256 of the completion text. `null` when no driver answered |
| `prompt_tokens`, `completion_tokens` | as the endpoint reported them, or `null` |
| `started_at_ms`, `ended_at_ms` | safe integers, `started_at_ms <= ended_at_ms` |

Reason codes: `health:<CODE>` (the driver failed its health check before the first step), `call:<CODE>` (it failed
during this step), `down:call:<CODE>` (it failed earlier in this run and is not asked again), and
`data_stays_on_machine` (the mission says its data must not leave the machine and this driver would send it off).

A record carries no prompt, no completion, no key and no endpoint URL. A chain of step records verifies when every
signature verifies under the runner key, steps count up from 1 in one mission, and each names the previous one as
its parent.

## Behaviour

- **Ordered fallback.** A mission names, per role, an ordered list of drivers. Before the first step each is
  health-checked once. At each step the first usable driver is asked; if it fails its health check or errors
  mid-step, the next one answers and the step record says why. **measured** (stubs).
- **Exact model.** A driver is called only as its `model_id`. An endpoint that answers as any other model has
  failed the step (`call:MODEL_MISMATCH`). **measured** (stubs).
- **Data that stays.** A mission with `data_leaves_machine: false` never contacts a driver whose
  `sends_data_off_machine` is true, not even for a health check. **measured** (stubs).
- **Offline.** An `offline` driver is used only after its health check proves the model's host has no route out:
  no default route, no proxy in the environment, and no outside probe address answering a direct connection. The
  proof is made on the host that runs the model; for a LAN host it is `unproven` from elsewhere, and an unproven
  driver is not used. **built-not-run** on a real air-gapped host.

## Measured

Two OpenAI-compatible stub servers on 127.0.0.1 that answer differently, one mission, three runs: driven by the
first stub, by the second, and by both in order with the first stub's process killed before step 3. The three
runs' records are the same except where the drivers differ; the third run's records show the first driver failing
at step 3 (`call:UNREACHABLE`) and skipped at step 4 (`down:call:UNREACHABLE`). A test reads every record and log
of the three runs for the stubs' fake key, its pieces, the endpoint address, the prompt and the completion, and
finds none. Run in a Linux container, Python 3.13, `cryptography` 50.
