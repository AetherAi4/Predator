# ATL4S field check and arrival receipt v1

Status: **draft**, Lane 160. Every claim carries one label: **measured** (seen in a recorded run), **built-not-run** (the code exists and its tests pass, but it has not run in the setting named), or **design** (specified only).

A delivery reaches a site on removable media. Someone there has to answer one question before anything is applied: is this package genuine, and is it for this site? This note fixes how that question is answered offline, what the answer leaves behind for the operator, and what the operator can then print and hand to a third party.

It adds three things and changes no existing format:

- `predator-verify delivery`, in the Python shell, the Node shell and the browser core, which checks an ATL4S delivery package against the site's trust file.
- The **arrival receipt**, `atlas.delivery-arrival/v1`: a small record of what the field check saw, which the operator carries back.
- The **evidence sheet**: one printable page per delivery, built from the verifier's own output.

The [field check page](../../packages/predator-field-check/README.md) is one HTML file that runs the same browser core with no network.

## What is checked

The package and the trust file are the merged AETHER-ATLAS formats, unchanged: an `atlas.delivery/v1` package (`aether_atlas/delivery/package.py`) and the site's `atlas.delivery-local-policy/v1` trust file, with the Ed25519 public key that came with it (`atlas.pub` in the trust folder an `atlas-delivery pull` receiver already uses). **measured**

`predator-verify delivery` follows `verify_package()` in AETHER-ATLAS rule for rule and in its order. Each refusal is in plain words. The table maps each one to the code the ATLAS receiver gives for the same input.

| # | Rule | Refusal printed | ATLAS code |
| ---: | --- | --- | --- |
| 1 | Package is at most 65,536 bytes, strict JSON, exactly `manifest` and `signature`, the closed manifest members and bounds, canonical bytes | `not an atlas.delivery/v1 package …`, `invalid <member>`, `package is not canonical JSON` | `INVALID_SCHEMA`, `UNSUPPORTED_PACKAGE`, … |
| 2 | Trust file is exactly an `atlas.delivery-local-policy/v1` record, canonical | `not an atlas.delivery-local-policy/v1 trust file`, … | `INVALID_POLICY` |
| 3 | Ed25519 signature over the canonical manifest (sorted keys, no whitespace) verifies under the key | `the package signature does not verify under the trusted key` | `INVALID_SIGNATURE` |
| 4 | The check time is before the trust file's `expires_at` | `the trust file expired at <UTC>` | `STALE_LOCAL_POLICY` |
| 5 | The check time is before the package's `expires_at` | `the package expired at <UTC>` | `PACKAGE_EXPIRED` |
| 6 | The package's `audience` is the trust file's site | `the package is for site "<a>"; this trust file is for site "<b>"` | `AUDIENCE_MISMATCH` |
| 7 | The `evidence_kind` agrees | `the package carries <x> evidence; this trust file accepts <y>` | `EVIDENCE_KIND_MISMATCH` |
| 8 | The trust file does not revoke the package's capability revision | `the trust file revokes this package's capability revision` | `REVISION_REVOKED` |

Times are whole seconds, as in ATLAS. `--at MS` checks at a given time; with an arrival receipt and no `--at`, the check runs at the receipt's `checked_at_ms`, so a re-check months later gives the answer the field got.

Rule 3 is checked with the same S-below-the-group-order and canonical-key tests the shells already apply to receipts.

**Measured agreement with ATLAS.** On five vectors (genuine, tampered, other site, expired trust file, revoked) the ATLAS receiver's own `verify_package()` at AETHER-ATLAS `c646560` gave `VERIFIED`, `INVALID_SIGNATURE`, `AUDIENCE_MISMATCH`, `STALE_LOCAL_POLICY` and `REVISION_REVOKED`, matching the verifier's verdicts. Linux, Python 3.13, cryptography 50.0.1.

### The apply command

Only a delivery that passes every check prints the commands that apply it. A refusal prints none, in the shells and on the page. They are the merged ATLAS commands, with the file names the check was given:

~~~text
Apply 1 | atlas-delivery plan package.json --policy policy.json --key atlas.pub --target RELEASE_ARCHIVE
Apply 2 | atlas-delivery check package.json --policy policy.json --key atlas.pub --target RELEASE_ARCHIVE --approve-plan PLAN_DIGEST
~~~

`RELEASE_ARCHIVE` is the archive the repair is for. The field check is never handed it, so it cannot name it. `PLAN_DIGEST` is what step 1 prints. ATLAS applies nothing until the person approves that exact plan. **design**: the page could fill both if the archive were dropped too; v1 does not.

## Arrival receipt: `atlas.delivery-arrival/v1`

Canonical JSON (sorted members, no whitespace, printable ASCII, no trailing newline), at most 4,096 bytes, exactly these members:

| Member | Value |
| --- | --- |
| `schema` | `"atlas.delivery-arrival/v1"` |
| `checked_at_ms` | the field machine's clock at the check, integer milliseconds since the Unix epoch |
| `checker` | `"predator-field-check "` and the 40-hex Predator commit the page was built from, optionally `+dirty` |
| `verdict` | `"accepted"` or `"refused"` |
| `reason` | `null` when accepted; otherwise the refusal exactly as the verifier prints it, 1–512 printable ASCII characters |
| `site` | the trust file's site, or `null` if the trust file could not be read |
| `package_digest` | `sha256:` of the package file's bytes, or `null` if the check stopped before the package |
| `trust_digest` | `sha256:` of the trust file's bytes |
| `key_fingerprint` | `sha256:` of the key's DER SubjectPublicKeyInfo, or `null` if the key was not read |
| `capability_revision` | from the manifest, or `null` if the package was not a valid `atlas.delivery/v1` package |

The receipt is **not signed**. The page runs on a machine that holds no key, and it never accepts a private key. A receipt therefore proves nothing by itself. What it does is bind the field check to the exact bytes it saw, so the operator can reproduce it:

~~~sh
predator-verify delivery package.json arrival.json --trust policy.json --trusted-key atlas.pub
~~~

The verifier recomputes every member from `verdict` onwards at the receipt's own time and prints `Arrival arrival.json MATCH | accepted at <ms> | sha256:<receipt digest>`, or `Arrival … FAIL | its <member> differs from this check`. `checker` and `checked_at_ms` are reported, not judged. A forged or edited receipt cannot claim a verdict the files do not give. A receipt for other files fails on the first digest that differs.

**Verified on arrival.** The Deliver line shows "Verified on arrival" for a delivery only when that command, run on the package Deliver sent, the site's trust file and key, and the receipt that came back, ends `Verdict PASS` with `Arrival … MATCH | accepted`. A refused receipt that matches shows "Refused on arrival" with its reason. Anything else shows "Arrival receipt does not match". **design**: the Deliver page does not exist yet. This is the rule it should use.

### Retest record

`atlas-delivery check` prints an `atlas.delivery-result/v1` record after an approved apply. The verifier takes it as a further argument and checks its binding, not the archive:

- its plan is an `atlas.delivery-plan/v1` whose `plan_digest` matches its contents, made from this package and this trust file;
- it compares exactly the package's two files, each against its pinned digest, and `status` follows from the comparisons;
- `result_digest` matches the record.

The verifier prints `Retest result.json | MATCH | bound to this package and trust file | target <archive digest> | result <result digest>`. A `MISMATCH` retest is reported as such. It is a true record of a failed retest, not a forgery. A retest is never checked against a package that was refused.

## Evidence sheet

`packages/predator-field-check/evidence-sheet.mjs` renders one printable page per delivery: what was sent, the digests, who signed with which parameter set, each stage with its time, the retest result, and how a third party re-checks all of it. It runs `predator-verify delivery` (the browser core) on the delivery's files and reads every fact off the output lines. The sheet cannot show a digest the verifier did not print. **built-not-run** in Deliver; **measured** as a command-line tool.

The owner supplies labels in a closed `predator.evidence-sheet-labels/v1` record: `owner`, `delivery`, `signer` (each 1–80 printable ASCII characters) and `stages`, a list of `{stage, at_ms}` in the order they happened. `stage` is one of `sealed`, `sent`, `arrived`, `applied`, `retested` or `rolled-back`. When there is an arrival receipt, the arrival time comes from it and is marked as the field machine's clock. Every other time is marked "recorded by Deliver", because no record in v1 signs it.

What the sheet leaves out on purpose: archive size limits and every other threshold, the key fingerprint (the key comes from the owner's own channel, not from the sheet), the trust file's and package's expiry times, and any host name or URL. The only names on it are the owner's labels and the file names. A test checks the rendered page for each of them.

## Vectors

[`tools/atl4s-field-vectors/`](../../tools/atl4s-field-vectors/) holds packages, trust files, arrival receipts and retest records, all from fixed public Ed25519 seeds, so every file reproduces byte for byte (`generate.mjs --check`). Never enroll these keys. [`cases.json`](../../tools/atl4s-field-vectors/cases.json) records, for 18 cases, the arguments, the exit code and every line `predator-verify delivery` prints. [`manifest.json`](../../tools/atl4s-field-vectors/manifest.json) pins every file.

| Case | Exit | Shows |
| --- | ---: | --- |
| `genuine` | 0 | PASS, the two release files, the apply commands |
| `genuine-with-arrival-and-retest` | 0 | also `Arrival … MATCH` and `Retest … MATCH` |
| `retest-mismatch-is-reported` | 0 | a genuine retest that found a changed file |
| `tampered`, `signed-by-another-key`, `wrong-trusted-key` | 1 | signature refusal |
| `other-site`, `trust-file-for-another-site` | 1 | site refusal |
| `expired-trust-file`, `expired-package`, `revoked`, `evidence-kind` | 1 | rules 4, 5, 8, 7 |
| `noncanonical`, `unknown-member` | 1 | rule 1 |
| `refused-arrival-reproduces` | 1 | a refused receipt that matches |
| `arrival-for-another-package` | 1 | receipt bound to other bytes |
| `retest-status-forged`, `retest-not-checked-after-refusal` | 1 | retest refusals |

~~~sh
node tools/atl4s-field-vectors/generate.mjs --check
node tools/atl4s-field-vectors/crosscheck.mjs --python python3
~~~

## What has been measured

| Check | Status |
| --- | --- |
| All 18 cases print identical lines and exit codes in the Python shell, the Node shell and the web core | **measured**, Linux, Node 22.23, Python 3.13 |
| A tampered package, a package for another site and an expired trust file are each refused on the page, in plain words, with no apply command anywhere on it, and each refused arrival receipt reproduces in the Python shell | **measured**, Chromium 158, headless, page opened from disk |
| A genuine package shows exactly the shells' two apply commands, and its arrival receipt re-verifies in the Python shell (`Arrival … MATCH`, exit 0) | **measured**, Chromium 158 |
| Zero network requests: a HAR of the whole browser context and every request event list only the page itself; served over HTTP, a server sees one request while scripts inside the page try fetch, image, script, iframe, WebSocket, EventSource and beacon | **measured**, Chromium 158 |
| Negative control: with the Content-Security-Policy removed, the same page's fetch and image reach the server | **measured** once by hand |
| Keyboard only: Tab to "Choose files", Space, choose; the verdict takes focus; Tab to "Save arrival receipt", Enter | **measured**, Chromium 158 |
| At 200% zoom (a 640 CSS px viewport at device scale 2, which is what a 1280 px window at 200% gives) nothing scrolls sideways and the commands wrap inside their boxes | **measured**, Chromium 158 |
| The same in Firefox | **built-not-run**: Firefox was not available where this was built; CI runs it |
| The evidence sheet prints on one page on A4 and on US Letter; the re-check command read off the printed PDF runs in the Python shell, and each of the eight digests on the printed page appears on its own line of that output | **measured**, Chromium 158 PDF, text read back with pdftotext |
| A person in the field, at a real site, with real media | not yet |

## Limits

- The package format is the merged Ed25519-only `atlas.delivery/v1`. The owner's ATL4S suite decision (Protocol-Q sealing with hybrid Ed25519 and ML-DSA signatures) has no merged package format yet. When it lands, `delivery` gains it beside v1, and the field check follows. **design**
- A Protocol-Q sealed envelope is not opened here. Opening it needs the recipient's private key, which the field check never takes. The field check checks the package after it has been opened.
- The arrival receipt is unsigned. A signed receipt would need a field key on the media, and that is a separate decision.

Out of scope: hosting the page, accepting private keys, changing the ATLAS formats.

AI assistance: Claude (Anthropic) drafted this format and its code from the owner's Lane 160 brief and the merged AETHER-ATLAS delivery code.
