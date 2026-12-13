# ATL4S software-patch repair v2

Version 2 changes one thing in [repair v1](atl4s-software-patch-v1.md): the publisher's
post-quantum signature moves from ML-DSA-65 to ML-DSA-87. The owner's decision of 10 December 2026
is hybrid Ed25519 + ML-DSA-87. Nothing had been published against v1, so this is the cheap moment.

This note lists only what differs from v1. Everything it doesn't mention is v1, unchanged.

## Status

| Claim | Label |
| --- | --- |
| The format below | Design |

## What stays the same

* The operation, `apply-software-patch/v1`, and every receiver step: verify, plan, approve by
  digest, apply, re-test in a throwaway copy, keep or roll back, and the byte-identical tree check.
* The check, `atlas.repair-check/v1`. It belongs to the receiving operator and the package names it
  by digest only.
* The plan, result and state records (`atlas.repair-plan/v1`, `atlas.repair-result/v1`,
  `atlas.repair-state/v1`). They already bind the package by digest.
* The receipt. It is still an [ATL4S client receipt v2](atlas-receipt-v2.md), signed by the site's
  own Ed25519 + ML-DSA-65 pair. Moving receipt keys to ML-DSA-87 is a separate decision.
* The ATL4S catalog stays on ML-DSA-65 ([catalog v1](atl4s-catalog-v1.md)).
* v1 bytes. Every v1 package, trust record and vector stays exactly as it is, and
  `predator-verify repair` still checks them.

## Package: `atlas.repair-package/v2`

Same three members and the same size limits as v1. The statement has the same members, with
`schema` set to `"atlas.repair-package/v2"`.

`signatures` has exactly `Ed25519` (64 bytes) and `ML-DSA-87` (4,627 bytes). A v2 package with an
`ML-DSA-65` member, or with a 3,309-byte value under `ML-DSA-87`, is refused.

The signed message is the ASCII bytes `atlas.repair-package/v2`, one NUL byte, then the canonical
statement. ML-DSA-87 uses `atlas.repair-package/v2` as its FIPS 204 context. Both signatures have
to verify.

The ML-DSA-87 public key is DER SubjectPublicKeyInfo, 2,614 bytes, starting with
`30820a32300b060960864801650304031303820a2100` (OID 2.16.840.1.101.3.4.3.19).

### Key-pair binding

The pair fingerprint is `sha256:` over the ASCII bytes `atlas.repair-package/v2/key-pair`, one NUL
byte, then for each key in the order Ed25519, ML-DSA-87: a four-byte big-endian length followed by
the DER. The domain string is new, so a v1 pair and its v1 fingerprint can't stand in for a v2 pair.
A v1 pair can't be loaded as a v2 pair at all, because its second key is ML-DSA-65.

### Verification order

As in v1, with one step added after the canonical check: the package's version has to be one the
trust record accepts (below), or the package is refused as `REPAIR_VERSION_NOT_ACCEPTED`.

## Trust: `atlas.repair-package-trust/v2`

Canonical JSON with exactly these members:

| Member | Value |
| --- | --- |
| schema | `"atlas.repair-package-trust/v2"` |
| issuer, audience, sequence | As in trust v1 |
| public_keys | Exactly `Ed25519` and `ML-DSA-87`, base64url DER |
| key_pair_fingerprint | The v2 pair fingerprint |
| accept_v1 | `null`, or exactly `public_keys` (`Ed25519` and `ML-DSA-65`) and `key_pair_fingerprint` (the v1 pair fingerprint) |

`accept_v1` is how an operator names v1 explicitly. When it is `null`, the record accepts v2
packages only. When it holds a v1 pair, the record also accepts v1 packages from the same issuer for
the same audience, checked against that pair under the v1 rules. The two pairs may share an Ed25519
key.

## Receiving a repair

The receiver (`atlas-delivery repair-verify`, `repair-plan`, `repair-apply`, `repair-seal` and
`repair-open`) takes trust v2 only. A trust v1 record is refused as
`REPAIR_TRUST_VERSION_NOT_ACCEPTED`. So by default a receiver accepts v2 packages and nothing else,
and plans or applies a v1 package only when its trust v2 record names v1 in `accept_v1`.

The receipt's first `verified_checks` line names the package's own schema and algorithms:
`package atlas.repair-package/v2 signatures Ed25519 ML-DSA-87`, or the v1 line for an accepted v1
package.

## `predator-verify repair`

Takes either trust version. A trust v1 record checks v1 packages exactly as before. A trust v2
record checks v2 packages, and v1 packages only when it names v1. The PASS line names the package
schema and `ed25519+ml-dsa-87` or `ed25519+ml-dsa-65`. The vectors are
`tools/atl4s-repair-vectors-v2`; `tools/atl4s-repair-vectors` (v1) does not change.

## New refusal codes

`REPAIR_VERSION_NOT_ACCEPTED`, `REPAIR_TRUST_VERSION_NOT_ACCEPTED`.

## Not in v2

* Real Protocol-Q sealing in the tests. It needs OpenSSL 4, as in v1.
* Sandboxing the re-test, new repair kinds, and any change to the catalog or to v1.
