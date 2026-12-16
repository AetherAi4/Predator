# predator-verify: what the verifier checks

One verifier, two shells. `predator-verify.mjs` (Node 22+) and `../verify_core/` (Python 3.10+, standard library only) implement the rules below and must print the same bytes and exit with the same code for every case in `../verify-fixtures/set/cases.json`. CI runs both shells on every case on Linux, macOS and Windows. If you change a rule, change both shells and regenerate the fixtures in the same commit.

Neither shell has network code. `--offline` is accepted on every command and changes nothing, because there is nothing to turn off.

## What a PASS means

A PASS means every signature verified under a key you chose to trust and, for a chain, that each link names the digest of the link before it. It says nothing about what the receipt describes: not severity, not exploitability, not a quantum or model advantage. A repository that verifies against its own `trusted-keys.json` proves its files match the keys it names, and no more.

## Receipt envelope

A receipt is a JSON object with exactly these members:

| Envelope | Members | Accepted |
| :--- | :--- | :--- |
| Labeled | `alg`, `statement`, `signature` | when `alg` is `"ed25519"` |
| Legacy | `statement`, `signature` | only with `--legacy-ed25519` |

The two published ATL4S receipts use the legacy envelope. Any other `alg` value is refused by name, including ML-DSA, until a release adds and fixture-tests it. A hybrid ATL4S v2 receipt (a `signatures` object carrying Ed25519 and ML-DSA-65) is refused with a pointer to the strict v2 verifier, `node tools/verify-atlas-receipt.mjs --strict`, which needs Node.js 24. The [v2 byte contract](../../docs/research/atlas-receipt-v2.md) is the reference for that format.

`signature` is 64 bytes in hex (either case). Ed25519 signs the UTF-8 bytes of the canonical JSON of `statement` alone. Both shells refuse a signature whose S is not below the group order, refuse a non-canonical public key, refuse a public key whose order divides 8 (the identity and the seven other torsion points, ten encodings in all), and then use the cofactorless check (encode `[S]B - [k]A`, compare with R), which is what OpenSSL does.

## Strict JSON

Applied to receipts and trusted-key files, in this order so both shells give the same first reason:

1. The bytes must be UTF-8. A byte-order mark is not stripped, so it fails as invalid JSON.
2. Nesting deeper than 64 levels is refused before parsing.
3. The text must parse as JSON (no `NaN`, `Infinity` or other extensions).
4. A source-token scan, in document order: no duplicate member names in one object, and every number must be an integer token within ±(2^53 − 1). `1.0` and `1e3` are refused.

Canonical JSON matches Python's `json.dumps(value, sort_keys=True, separators=(",", ":"))`: keys sorted by code point, compact separators, every character outside printable ASCII escaped as `\uXXXX`, including U+007F.

## Statement schemas

| `schema` | Required fields |
| :--- | :--- |
| `atlas.delivery-client-receipt/v1` | `operation`, `challenge` nonempty strings; `plan_digest`, `package_digest` as `sha256:` + 64 lowercase hex; `apply_generation` ≥ 1; `rollback_generation` null or greater than apply; `offline_trust.sequence` ≥ 0 with a `snapshot_digest`; `verified_checks` an array of nonempty strings |
| `predator.chain-link/v1` | `chain_id`, `subject` nonempty strings; `seq` ≥ 0; `prev` present, null or a digest; `payload_digest` a digest |

Any other schema is refused. Extra statement fields are allowed; they are covered by the signature.

`predator.chain-link/v1` was defined here so `chain` and `repo` have a real format to verify. The Gen4 chain format is now the [BLU4 contract v1](../../docs/research/blu4-contract-v1.md), checked by the `blu4` command below. `chain-link/v1` stays for the receipts already published with it.

## Chains

`chain <files...>` takes links oldest first. Each link must pass on its own and use the chain-link schema. Then: every `chain_id` equals link 0's, link *i* has `seq` *i*, link 0 has `prev: null`, and link *i* has `prev` equal to the envelope digest of link *i − 1*. The envelope digest is `sha256:` + hex SHA-256 of the canonical JSON of the whole envelope (`alg`, `signature`, `statement`). The head digest is printed on a PASS so a reviewer can pin it.

For a chain whose `chain_id` starts with `predator-mission/` (an R4D mission, [run records v1](../../docs/research/r4d-mission-records-v1.md)) each link file must be named `NNNN.link.json`, and the record `NNNN.json` beside it is opened, parsed as strict JSON and its canonical digest compared with the link's `payload_digest`. A missing, unreadable or changed record fails the chain at that link. On a pass a `Records PASS` line precedes `Chain PASS`. Records of other chains are not opened. Lane 186: a link whose subject is `registered-check/<id>` must carry a `predator.registered-check/v1` that keeps the rules of [registered check v1](../../docs/research/r4d-registered-check-v1.md) (its mission, its target id, the shape of its result), and that record under any other subject fails; each one that keeps them adds a `Registered check PASS` line after `Records PASS`. Lane 187: a link whose subject is `repair/<chain_id>` must carry a `predator.repair/v1` that keeps the rules of [repair v1](../../docs/research/r4d-repair-v1.md): its mission and chain, a passing native check and a red registered check earlier in the same chain that it names by digest, the shapes of its files, functions, checks and suite, and the outcome its own members give. That record under any other subject fails; each one that keeps them adds a `Repair PASS` line.

For a chain whose `chain_id` starts with `predator-scan/` (R4D-P1, [scan records v1](../../docs/research/r4d-scan-records-v1.md)) the record beside each link is opened and matched to its digest in the same way. Link 0 must be the signed mission record of the chain's mission. Every later link must be `scan-result/<check_id>/<asset_id>` carrying a `predator.scan-result/v1`, or `scan-sweep` carrying a `predator.scan-sweep/v1`; each must keep the rules of that note (its members, its mission, a recomputed `baseline_digest` and `result_digest`, a `cached_from` that names an earlier result that ran, a sweep record that lists exactly the results since the one before). A record that breaks a rule fails the chain with `Chain FAIL | link N: scan record breaks its format (<the rule>)`, and only the first such rule is reported. Unlike a mission chain, a scan chain must end in a sweep record: one that does not fails with `Chain FAIL | the scan chain was cut short: it does not end in a sweep record`. On a pass, one `Scan sweep PASS` line per sweep follows `Records PASS`. `node tools/scan-chain-vectors/crosscheck.mjs` runs the Python shell, the Node shell and the web core on every case.

For one file whose name ends in `.jsonl` (R4D-P5, [tool records v1](../../docs/research/r4d-tool-records-v1.md)) `chain` reads a tool record file instead: one signed `predator.driver-tool/v1` per line, every tool call a model's reply asked for in one driver run. The trusted key is the engine's run key. Each line must be a canonical envelope with one Ed25519 signature over the schema, a NUL byte and the canonical statement; the statement must keep the rules of that note; `seq` and `prev` must link each line to the one before; the calls of one reply must be consecutive and count from 0; and every record must name the same mission and signer. The first failure prints `<file> FAIL | record N: <reason>`. A second file, the run's `run.json`, is optional: its `tool_records` and `tools_head` must be this file's count and last envelope digest, which catches a file cut at its end (the summary is not signed). On a pass the file's line gives the count of calls that ran and were refused, and `Tool records PASS` gives the mission and the head. The driver-step record a tool record names is not opened: neither shell reads `predator.driver-step/v1` yet. `node tools/tool-record-vectors/crosscheck.mjs` runs the Python shell, the Node shell and the web core on every case.

## Trusted keys

`--trusted-key FILE` is one PEM Ed25519 public key (SubjectPublicKeyInfo). `--trusted FILE` is:

```json
{"schema": "predator.trusted-keys/v1",
 "keys": [{"name": "atl4s-demo-client", "public_key_pem": "-----BEGIN PUBLIC KEY-----\n...", "fingerprint": "sha256:..."}]}
```

Names must be unique. `fingerprint` is optional; when present it must equal SHA-256 over the DER key. A receipt passes if any listed key verifies it; the line names that key.

## `repo [path]`

Walks `docs/research/**/*.json` under `path` (default `.`), skipping symlinks, in code-point order of the relative path. Each file is parsed as plain JSON. An object whose members are exactly a receipt envelope is verified in full; anything else is a `SKIP`. A file that is not UTF-8 or not JSON is a `FAIL`. With no trust flag, `docs/research/trusted-keys.json` is used. The command fails when anything fails or when no receipt was found.

`repo --staged` reads the staged blobs (`git show :path`) of added, copied, modified or renamed JSON under `docs/research/`, not the working tree. Nothing staged is a PASS. This is the pre-commit hook.

## BLU4 objects: `blu4 --trust JSON <files...>`

Checks objects that follow the [BLU4 contract v1](../../docs/research/blu4-contract-v1.md), oldest first: an object's parent, cited evidence and cited capability must appear earlier in the argument list. `--trust` is a `blu4.trust/v1` record, which names each signer's role (owner, receiver, sensor or operator), a sensor's plane, and its public keys. The command stops at the first failure. The same command checks the [promotion ladder](../../docs/research/blu4-promotion-ladder-v1.md) records (`blu4.promotion-policy/v1`, `blu4.promotion/v1`, `blu4.demotion/v1`); `tools/blu4-promotion-vectors/crosscheck.mjs` runs their vectors.

For each object, in this order: the 32,768-byte limit, strict JSON, the envelope and statement members, every member's type and bound, canonical bytes, the signature set for its kind, the signer's role and key fingerprint, a sensor's enrolled plane, then each signature over the schema, a NUL byte and the canonical statement. Then the chain rule and, for an action triggered by a hold, the capability's audience, validity window, scope and independent-plane floor. A `receipt`, `chain` or `repo` run that meets a BLU4 object refuses it and points here.

Ed25519 needs nothing beyond each shell's standard library. A capability's ML-DSA-65 signature needs Node.js 24.18 or newer in the Node shell, and `cryptography` 50 or newer (or `dilithium-py` 1.5.1) in the Python shell; without them both shells print the same refusal. `tools/blu4-vectors/crosscheck.mjs` runs both shells on every BLU4 vector and requires identical bytes.

PASS lines read `<name> PASS | <schema> | <ed25519 or ed25519+ml-dsa-65> | <role> <signer> | <envelope digest>`. Before the verdict, `Heads` lists the digests no later object names as its parent.

## BLU4 why view: `blu4-why --trust JSON <files...>`

Runs every `blu4` check first and prints the same lines; on any failure it stops there. When everything verifies, it explains each hold and would-hold in file order: the cited evidence, other sensors' reports not cited, reports a cited sensor later withdrew, a hold's actions and recoveries, and operator answers (`blu4.answer/v1`, signed by the `operator` role). Format and rules: [BLU4 why view and operator answers](../../docs/research/blu4-why-v1.md). `tools/blu4-why-vectors/crosscheck.mjs` requires identical bytes from both shells.

## ATL4S catalogs: `catalog <file> --trust JSON [--at MS] [--min-generation N]`

Checks one [ATL4S catalog v1](../../docs/research/atl4s-catalog-v1.md), rules 1–5 of that page, in this order: the 32,768-byte limit, strict JSON, the envelope and statement members, every member's type and bound, canonical bytes, exactly the two signatures, the issuer and its key-pair fingerprint against `--trust`, the Ed25519 signature, the ML-DSA-65 signature, the audience against `--trust`, the validity window at `--at` (default: now), and `--min-generation` when given. `--trust` is an `atlas.delivery-catalog-trust/v1` record; its fingerprint is recomputed.

Rules 6–8 (sender pin, package generation, downloaded bytes) need a receiver's own pins and downloads, so they are not checked here. `tools/atl4s-catalog-vectors/cases.json` lists which cases a verifier passes and a receiver still refuses.

A PASS prints `<file> PASS | atlas.delivery-catalog/v1 | ed25519+ml-dsa-65 | issuer <issuer> | generation <n> | <k> packages | <snapshot digest>`, one `Package <name> | <suite> | generation <n> | <size> bytes | <digest>` line per package, then the verdict. ML-DSA-65 needs the same runtimes as a BLU4 capability, and without them both shells print the same refusal. `node tools/atl4s-catalog-vectors/crosscheck.mjs` runs both shells on every case.

## ATL4S repair packages: `repair <package> --trust JSON [--at MS]` (Python shell only)

Checks one [ATL4S software-patch repair v1](../../docs/research/atl4s-software-patch-v1.md) package, in this order: the 2,097,152-byte limit, strict JSON, exactly `patch`, `signatures` and `statement`, every statement member's type and bound (only the `software-patch` kind exists), canonical bytes, exactly the two signatures, the issuer and its key-pair fingerprint against `--trust`, the Ed25519 signature, the ML-DSA-65 signature, the decoded patch against its signed size and digest, the audience against `--trust`, and the validity window at `--at` (default: now). `--trust` is an `atlas.repair-package-trust/v1` record; its fingerprint is recomputed. The receiving site's check, clone and apply are not checked here; their outcome is a client receipt v2.

A PASS prints `<file> PASS | atlas.repair-package/v1 | software-patch | ed25519+ml-dsa-65 | issuer <issuer> | generation <n> | <digest>`, a `Target` line with repository, commit, patch size, patch digest and files, a `Finding` line with the finding and check digests, then the verdict. Only the Python shell knows `repair` so far. The Node shell and the web core do not, and there is no crosscheck yet. `tools/atl4s-repair-vectors/cases.json` gives each case's expected exit and reason.

## ATL4S delivery packages: `delivery <package> [arrival] [retest] --trust POLICY --trusted-key PEM [--at MS]`

The field check of [ATL4S field check and arrival receipt v1](../../docs/research/atl4s-field-arrival-v1.md). It checks one merged AETHER-ATLAS `atlas.delivery/v1` package against the site's `atlas.delivery-local-policy/v1` trust file and its Ed25519 key, following ATLAS `verify_package()` rule for rule and in its order: package and trust file shape and canonical bytes, the signature over the canonical manifest, the trust file's expiry, the package's expiry, the site, the evidence kind, revocation. Times are whole seconds at `--at` (default: now, or the arrival receipt's `checked_at_ms` when one is given).

It prints `Trust <file> | site <site> | <digest>`, `Key <file> | <fingerprint>`, then `<package> PASS | atlas.delivery/v1 | ed25519 | site <site> | capability <id> | revision <digest> | <package digest>` and one `File <name> | <digest>` line per release file, or `<file> FAIL | <reason>`. An `atlas.delivery-arrival/v1` receipt prints `Arrival <file> MATCH | …` when every member it records is what this check gives, and an `atlas.delivery-result/v1` retest prints `Retest <file> | MATCH or MISMATCH | bound to this package and trust file | …` when it is bound to this package and trust file. Only when everything passes come the two `Apply` lines with the ATLAS commands, then the verdict. `node tools/atl4s-field-vectors/crosscheck.mjs` runs the Python shell, the Node shell and the web core on every case.

## Output and exit codes

Every result is one line: `<name> PASS | <schema> | <alg> | key <name> <fingerprint>`, `<name> FAIL | <reason>` or `<name> SKIP | not a receipt`. The last line is `Verdict PASS (...)` or `Verdict FAIL`. Exit 0 only when everything passed, 1 when a check failed, 2 for a malformed command (usage goes to stderr, stdout stays empty).

## Vendoring

`tools/verify-release/vendor.mjs` copies this core and the fixture set into a package tree and writes `vendor.json` with the Predator commit and the SHA-256 of every vendored file. `predator-verify fixtures` re-hashes those files, runs every case, prints the source commit, and fails on any digest difference. The single-file build embeds the same record and fixtures. The check catches drift and corruption; release checksums and registry provenance are what protect against a deliberate swap.

## Mission report packs: `mission-pack <folder> [--trust JSON]`

Checks one [mission report pack v1](../../docs/research/mission-pack-v1.md) folder, in this order: `manifest.json` (32,768-byte limit, strict canonical JSON, one Ed25519 signature by an `operator` in the trust file, the seven statement members, exactly the ten pack files in code point order), the folder holds exactly those files, each file's SHA-256, the mission record (signed by an enrolled operator, the mission the manifest names), coverage (that mission, five outcomes, a reason for every `not_applicable`, only selected chains), each finding receipt under the range key in `receipts.json`, each finding's proof word against Lane 172's rule, each native check coverage carries under the runner key in `receipts.json` and each cell's `proof` word (Lane 181), verified coverage cells against verified findings or passing native checks, and each operator approval as a `predator.operator-approval/v1`. Without `--trust` the trust file is the pack's own `trust.json`, and the `Trust` line says so.

A PASS prints `Mission`, `Signed by`, `Files`, `Coverage`, `Findings`, `Approvals`, an optional `Receipts` line, `Trust`, then the verdict. The first failure prints `Verdict FAIL (<reason>)` naming the file. `node tools/mission-pack-vectors/crosscheck.mjs` runs the Python shell, the Node shell and the web core on every case.

