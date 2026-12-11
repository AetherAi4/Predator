# R4D mission drivers v1

Status: **draft**, Lane 165. Every claim carries one label: **measured**, **built-not-run** or **design**.

An R4D mission gives each role to a model. That model can be hosted (an API), locally hosted, or fully offline. One contract covers all three. This note describes two formats and how fallback behaves. It does not change a byte of the [BLU4 contract v1](blu4-contract-v1.md). The engine lives in AETHER-PREDATOR-M, `predator/gen4_defense/drivers/`.

## `predator.driver/v1` (unsigned, published)

One entry per driver, as records, logs and the console show it. The owner keeps a catalog file with more in it, including the endpoint address. That address is never published.

| Member | Value |
| --- | --- |
| `schema` | `predator.driver/v1` |
| `driver_id` | 1 to 48 characters: a lowercase letter, then lowercase letters, digits, `_` or `-` |
| `kind` | `api` (hosted), `local` (an OpenAI-compatible endpoint on loopback or a private network the owner listed) or `offline` (a loopback endpoint on a machine with no route out) |
| `model_id` | the exact model id, 1 to 128 characters of letters, digits and `. _ : / @ + -` |
| `endpoint_class` | `loopback`, `owner-private` or `public`. Derived from the endpoint, never typed |
| `sends_data_off_machine` | `true` unless the endpoint is loopback or owner-private. Always `true` for `api`. Derived, never typed |
| `secret_ref` | `null`, or `env:NAME` / `keyring:NAME`. A reference to where a key lives, never a key |

A host name other than `localhost` is `public`, because it can resolve anywhere. An owner-listed network must be a private range. **(measured)**

## `predator.driver-step/v1` (signed by the engine's run key)

One record per mission step. Envelope `{"signatures": {"Ed25519": ...}, "statement": ...}`, canonical, at most 32768 bytes. The signed message is the ASCII schema, a NUL byte, and the canonical JSON of the statement. Records of one run form a chain: `seq` counts from 0, and `prev` is the previous envelope's digest (`null` for the first).

| Member | Value |
| --- | --- |
| `schema`, `signer`, `signer_key_fingerprint` | the run key's id and fingerprint (contract v1 single-key fingerprint) |
| `mission_id`, `mission_digest`, `scope_receipt_digest` | the mission the step belongs to, and the scope receipt it names |
| `catalog_digest` | SHA-256 of the catalog file bytes the run used |
| `node_id`, `chain_id`, `role` | where in the mission the step sits |
| `seq`, `prev` | the chain link |
| `outcome` | `answered` or `no_driver` |
| `driver_id`, `model_id`, `kind`, `sends_data_off_machine` | who answered, and the exact model id the answer named. All `null` for `no_driver` |
| `fallbacks` | every driver passed over before the answer, in order: `{driver_id, model_id, reason, code}`. `reason` is `health_check_failed`, `error_mid_step` or `data_must_stay_on_machine` |
| `request_digest` | `sha256:` over the messages asked. It is the same whichever driver answers |
| `response_digest` | `sha256:` over the answer text, or `null` |
| `prompt_tokens`, `completion_tokens` | as the endpoint reported them, or `null` |
| `started_at_ms`, `ended_at_ms` | engine clock |

A record never carries a prompt, an answer, a key or an endpoint address. **(measured: a test greps every record and log of the proof runs for the stub's key and finds nothing)**

## Behaviour

- **Order.** Each role has an ordered list of driver ids. The first driver that passes its health check and answers takes the step. **(measured)**
- **Health.** Before its first use, and before any use after it errored, a driver must answer `GET /models` and list its exact `model_id`. An `offline` driver must also prove that no route leaves the machine. For each public and private probe range, the check asks the kernel for a route without sending a packet, and any route fails it. **(measured, in a loopback-only network namespace)**
- **Pinning.** A completion that names a different model than the catalog pins is an error, and the next driver takes the step. **(measured)**
- **Data stays.** With the mission's `data_leaves_machine` false, an off-machine driver is passed over with no call made. **(measured)**
- **Nobody answers.** A `no_driver` record is sealed and the run stops. **(measured)**
- **Proof.** One mission ran three ways: under stub A, under stub B, and with stub A exiting mid-step. The three runs differ only in who answered, the answer digest, the mission's driver list, and the fallback entries. **(measured, loopback stubs, no paid key)**
- **Real models.** A hosted API and a real local model take the same call path. **(built-not-run)**
- **Verify shells.** `predator-verify` does not read `predator.driver-step/v1` yet. The engine verifies its own chains. **(design, a later lane)**
