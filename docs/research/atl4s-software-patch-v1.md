# ATL4S software-patch repair v1

ATL4S used to have one operation: check that a release zip matches its signed digests. That
operation only reads. This note adds a second one, `apply-software-patch/v1`. It delivers a signed
patch to a receiving site, applies it to a clone pinned to one commit, re-tests it with the site's
own check, and rolls it back by itself when the re-test fails. The existing `atlas.delivery/v1`
format and its behaviour do not change.

The implementation is `aether_atlas/delivery/repair.py` and `receipt_v2.py` in AETHER-ATLAS. The
vectors are `tools/atl4s-repair-vectors`. `predator-verify repair` checks a package in the Python
shell.

## Status

| Claim | Label |
| --- | --- |
| The zlib pilot repair (madler/zlib#1303, upstream fix `b31d984` on pinned commit `e3dc0a8`) applies, re-tests green 5 of 5 under ASan and UBSan, and its receipt verifies | Measured, 12 December 2026, Linux cloud workspace, gcc, Python 3.13, cryptography 50.0.1 |
| A patch that does not fix the fault re-tests red 5 of 5, is rolled back, and the clone's digest (`.git` included) matches the one taken before the apply | Measured, same run |
| Both receipts verify in Predator's independent Python receipt v2 check (PyNaCl 1.6.2, dilithium-py 1.5.1) | Measured, same run |
| All 17 vector cases give the same answer in the ATL4S implementation and in the Python shell | Measured, same workspace |
| Sealing the package with real Protocol-Q | Built, not run. The workspace has OpenSSL 3.0 and Protocol-Q needs OpenSSL 4. The tests use the AETHER-ATLAS Protocol-Q test double, which checks the wiring and the peer pins, not the envelope's cryptography |
| The Node and browser verify shells | Not built. They don't learn `repair` yet, and the workspace has Node 22, which has no ML-DSA. The Node shell's usage lists `repair` as Python-only for now, the same line as the Python shell's, and says so if asked |

## Who decides what

* **The publisher** signs the package: the patch bytes, the repository and commit they apply to, the
  files they touch, the finding they repair, and the digest of the check that judges them.
* **The receiving operator** owns the check. The package names the check by digest only. It can't
  send a check or change one. If the digests differ, the site refuses.
* **The operator** approves a plan by its digest before anything is written.
* **The receiving site** signs the outcome as an ATL4S client receipt v2 with its own key pair. If
  that pair, or either half of it, is the publisher's pair, the site refuses before applying.

## Package: `atlas.repair-package/v1`

The package is canonical JSON with exactly three members: `patch`, `signatures` and `statement`. The
canonical JSON rules are the ATL4S receipt v2 rules
([atlas-receipt-v2.md](atlas-receipt-v2.md)). A package is at most 2,097,152 bytes.

`patch` holds the patch bytes as base64url without padding, at most 1,048,576 bytes once decoded.
Its spelling must match the encoding of the decoded bytes.

`statement` has exactly these members.

| Member | Value |
| --- | --- |
| schema | `"atlas.repair-package/v1"` |
| kind | `"software-patch"`. This is the only kind. Any other value is refused |
| issuer, audience | Identifiers, as in catalog v1 |
| issuer_key_fingerprint | The publisher's pair fingerprint (below) |
| generation | Integer from 1 to 2^53 − 1 |
| issued_at_ms, expires_at_ms | Unix milliseconds. The validity window is longer than 0 and at most 30 days |
| finding_digest | `sha256:` digest of the finding the patch repairs (an `r4d.finding/v1` digest, when Lane 188 fills it) |
| target | Exactly `repository` (identifier) and `commit` (40 or 64 lowercase hex digits) |
| patch | Exactly `digest` (`sha256:` of the decoded patch bytes), `size` (byte count) and `files` |
| check_digest | `sha256:` digest of the canonical `atlas.repair-check/v1` record that judges the patch |

`patch.files` is a list of 1 to 64 repository-relative paths, sorted and unique. A path is made of
segments of `A–Z a–z 0–9 . _ + @ = , ~ -` joined by `/`. No segment may be `.` or `..`. The first
segment can't be `.git` (in any letter case) or `.atlas-check`. The receiver lists the paths the
patch touches, as `git apply --numstat` reads them, with renames counting both names. That list has
to equal `patch.files` exactly.

`signatures` has exactly `Ed25519` (64 bytes) and `ML-DSA-65` (3,309 bytes), in base64url. The
signed message is the ASCII bytes `atlas.repair-package/v1`, one NUL byte, then the canonical
statement. Ed25519 uses no context. ML-DSA-65 uses `atlas.repair-package/v1` as its FIPS 204
context. Both have to verify.

The pair fingerprint is `sha256:` over the ASCII bytes `atlas.repair-package/v1/key-pair`, one NUL
byte, then for each key in the order Ed25519, ML-DSA-65: a four-byte big-endian length followed by
the DER SubjectPublicKeyInfo. The key encodings and their DER prefixes are the ones in
atlas-receipt-v2.md.

### Verification order

1. Size, strict JSON (no duplicate keys, integers only), closed shape, then the canonical bytes.
2. The issuer and key fingerprint have to match the operator's trust record.
3. Both signatures.
4. The decoded patch has the signed size and the signed digest.
5. The audience matches the trust record.
6. The check time lies in the window: `issued_at_ms ≤ now < expires_at_ms`.

## Trust: `atlas.repair-package-trust/v1`

This is the operator's record of the publisher, imported through the operator's own channel. It has
exactly `schema`, `issuer`, `audience`, `sequence`, `public_keys` (with `Ed25519` and `ML-DSA-65`
as base64url DER) and `key_pair_fingerprint`, and it is canonical JSON. `sequence` is the operator's
import counter, from 0 to 2^53 − 1. Receipts report the sequence and the digest of these bytes as
`offline_trust`.

## Check: `atlas.repair-check/v1`

The receiving operator writes this record, and it never travels in a package. It is canonical JSON
in a folder named `check.json`, next to the files it lists.

| Member | Value |
| --- | --- |
| id | Identifier |
| programs | Map from a short name to an absolute path. Must include `git`. These are the only programs the check may name, apart from the two kinds of relative program below |
| path | The `PATH` for every step: absolute directories joined by `:` |
| files | Map from file name to `sha256:` digest. Each file is checked when the record is loaded |
| build | Up to 16 steps, each an argv list |
| build_env, run_env | Extra environment variables. `PATH`, `HOME`, `TMPDIR`, `LC_ALL` and every `LD_*` name are refused |
| run | One argv list |
| runs | How many times to run it, from 1 to 50 |
| step_timeout_seconds | From 1 to 3,600 |

The first argv element is a name from `programs`, a `./path` inside the pinned tree (for example
`./configure`), or a `./.atlas-check/…` path to something the check built. No shell is involved.
Each step gets only `PATH`, `HOME` and `TMPDIR` (both set to a scratch folder), `LC_ALL=C`, and the
check's own variables.

The check digest is `sha256:` of the record's canonical bytes. The file digests inside it cover the
file contents. Program paths belong to the host, so a check digest is only meaningful on the site
that wrote it.

## Receiving a repair

1. **Verify** (`atlas-delivery repair-verify`). Runs the order above.
2. **Plan** (`repair-plan`). Writes nothing. The check digest has to equal `check_digest`. The clone
   has to be at `target.commit`, and `git status --untracked-files=all --ignored=matching` has to
   print nothing. The patch has to touch exactly `patch.files`, and `git apply --check` has to pass.
   The site records each file's current digest (or null if it doesn't exist) and a digest of the
   whole clone. The plan is `atlas.repair-plan/v1`, and its `plan_digest` is `sha256:` of its
   canonical body.
3. **Approve**. The operator passes the exact `plan_digest`. If anything has changed, the plan
   digest is different and the apply is refused as `STALE_OR_UNAPPROVED_PLAN`.
4. **Apply** (`repair-apply`). `git apply` changes the working tree only. Before that, the site saves
   each listed file and notes any folders the patch will create.
5. **Re-test**. The clone is copied without `.git` to a scratch folder, and the check's files go into
   `.atlas-check/`. The build steps run in order, then `run` runs `runs` times. The result is green
   only if every step and every run exits 0. A step that times out, can't start or exits non-zero
   makes it red, and so does any error after the patch was applied. The clone itself is only read
   while the check runs.
6. **Keep or roll back**. If green, the repair stays: APPLIED. If red, the site restores the saved
   files and modes, deletes created files and the folders it noted, then compares a new digest of
   the whole clone with the one from the plan. If they match: ROLLED_BACK. If not:
   ROLLBACK_INCOMPLETE, the result is written, no receipt is signed, and the command exits 3.

### Tree digest

The digest covers every entry under the clone, `.git` included, in sorted order. Each entry adds
its type, path and permission bits, plus the SHA-256 of a file's contents or the target of a link.
Modification times are left out. "Byte-identical" here means the same entries, the same bytes and
the same permissions.

### Result: `atlas.repair-result/v1`

The result names the operation, the outcome, the plan, package and finding digests, the repository
and commit, and `apply_generation` / `rollback_generation`. It also holds the tree digest before
the apply, after it and at the end; each file's digest before and after; and the re-test. The
re-test lists every step's argv[0], exit, milliseconds, and the digest and length of its stdout and
stderr. Output is kept by digest only. `result_digest` is `sha256:` of the canonical body.

### Receipt

The receipt is an [ATL4S client receipt v2](atlas-receipt-v2.md), signed by the site's own pair:

* `operation` is `apply-software-patch/v1`.
* `plan_digest` and `package_digest` are the ones above.
* For APPLIED: `apply_generation` is the next value of the site's counter and `rollback_generation`
  is null. For ROLLED_BACK: `rollback_generation` is `apply_generation + 1`.
* `offline_trust` is the trust record's `sequence` and the digest of its bytes.
* `verified_checks` holds, in order: the package signatures, `finding <digest>`,
  `pinned commit <commit>`, `clean tree <digest>`, `check <digest> green|red`,
  `tree after <digest>` and `result <result_digest>`.

The counter is kept in `atlas.repair-state/v1` (`{"generation": n}`) and only moves forward. The
challenge and the receipt audience come from the reviewer. Any receipt v2 verifier checks these
receipts unchanged.

### What Lane 188 joins on

The finding journey's Repaired stage can go from `finding_digest` in the package, to
`package_digest` and `plan_digest` in the receipt, to `result_digest`. Retested is the result's
re-test, bound by the receipt's `result` line. Lane 188 decides how the R4D records name these.
This note adds no R4D record.

## Transport

`atlas-delivery repair-seal` and `repair-open` wrap the package in the same Protocol-Q envelope as
`deliver` and `receive`: the same provider check, the same pinned peers and the same
`atlas.delivery-peers/v1` policy, whose audience has to equal the repair trust's audience. Both ends
verify the package before writing, so a sender can't seal one that receivers would refuse, and only
an admitted package reaches disk.

## Refusal codes

`INVALID_REPAIR_PACKAGE`, `UNSUPPORTED_REPAIR_KIND`, `INVALID_REPAIR_SIGNATURE`,
`PATCH_DIGEST_MISMATCH`, `REPAIR_AUDIENCE_MISMATCH`, `REPAIR_NOT_YET_VALID`, `REPAIR_EXPIRED`,
`INVALID_REPAIR_TRUST`, `INVALID_REPAIR_CHECK`, `CHECK_PROGRAM_UNAVAILABLE`, `CHECK_FILE_MISMATCH`,
`CHECK_MISMATCH`, `CLONE_NOT_A_REPOSITORY`, `CLONE_NOT_AT_PINNED_COMMIT`, `CLONE_NOT_CLEAN`,
`PATCH_NOT_APPLICABLE`, `PATCH_FILES_MISMATCH`, `PATCH_TOUCHES_NON_REGULAR_FILE`,
`STALE_OR_UNAPPROVED_PLAN`, `CLIENT_KEY_IS_ISSUER_KEY`, `INVALID_CHALLENGE`,
`INVALID_REPAIR_STATE`, `INVALID_RECEIPT_KEYS`, `PEER_POLICY_CHANGED`.

Refusals exit 2 and write nothing to the clone. A green apply exits 0, a rollback exits 1, and an
incomplete rollback exits 3.

## Checking a package offline

~~~sh
python -m verify_core repair tools/atl4s-repair-vectors/valid/package.json \
  --trust tools/atl4s-repair-vectors/trust.json --at 1797037200000
python tools/atl4s-repair-vectors/generate.py --check
~~~

Run the first command from `tools`. It prints `Verdict PASS` with the target and patch. Each folder
under `refusals/` has one package that fails for the reason in `cases.json`. `zlib-run/` holds the
result, receipt and reviewer record from each half of the measured zlib run. The Python receipt v2
interop script verifies them as peers `zlib-applied` and `zlib-rolled-back`.

## Not in v1

* Other repair kinds.
* Applying to anything but a local clone, or to a live host.
* Committing, pushing or opening a pull request.
* A check that comes from the publisher.
* Pinning program digests in the check: programs are pinned by path only.
