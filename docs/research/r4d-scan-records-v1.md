# R4D scan records v1: one signed result per offline check

Lane R4D-P1. Status: **BUILT**, with vectors from real sweeps of a synthetic evidence pool (below). Every claim
carries one label: **measured**, **built-not-run** or **design**. Additive: no existing record changes its bytes,
and a chain that is not a scan chain verifies byte for byte as before.

R4D's offline checks (Active Directory, Azure DevOps, SQL Server, Linux binaries, AWS, source code, PowerShell,
smart cards) can run as one sweep ahead of a mission. The sweep reads the mission's evidence pool, runs every check
that applies and nothing else, and writes one result per check. This note gives the bytes of those results, where
they sit and what `predator-verify chain` checks. It covers formats and behaviour only. The code that writes them
is in AETHER-PREDATOR-M (`predator/gen4_defense/scan/`); the freshness windows, the check order and the map from
a kind of change to its tags stay there.

No model runs in a sweep. Nothing live is reached and nothing is repaired. A scan result is a fact about an
export; it never makes an attack chain verified. Only a mission's own native check does that
([mission run records](r4d-mission-records-v1.md)).

## Byte rules

Canonical JSON: members sorted, no insignificant whitespace, ASCII only, integers only (0 to 2^53 − 1). Text a
person reads is printable ASCII without a double quote or backslash. Digests are `sha256:` and lowercase hex of the
canonical bytes. Neither record is signed directly.

## Where they sit: the scan chain

Each mission has one scan chain, `chain_id` = `predator-scan/<mission_id>`, of `predator.chain-link/v1` links signed
by the **scanner key** (Ed25519). It is a separate chain from the mission's own, under a separate key: the scanner
is not the mission runner. The folder keeps each record as `NNNN.json` beside its link `NNNN.link.json`, `NNNN`
being the link's `seq`.

| Subject | Record |
| --- | --- |
| `mission` (seq 0) | the signed mission envelope, byte for byte as the operator signed it, so its digest is the mission digest |
| `scan-result/<check_id>/<asset_id>` | `predator.scan-result/v1`, one per check and asset in each sweep |
| `scan-sweep` | `predator.scan-sweep/v1`, closing each sweep |

A chain that does not end in a `scan-sweep` was cut short.

## The evidence pool a sweep reads

A pool is a mission-scoped set of offline artifacts, each stored under the SHA-256 of its bytes and named by a
reference with nine members: `id`, `source`, `scope`, `observed`, `expires`, `revision`, `digest`, `authorization`,
`status`. `id` is `<asset>:<kind>`, `scope` is the mission id and `digest` is `sha256:` and hex of the bytes. An
artifact is an `export` (text taken from a system, untrusted) or a `baseline` (what the owner approved). A baseline
counts only when the owner's signed authorization for the sweep names its digest. A record carries a pool
artifact's kind, role, id and digest, never its bytes.

## `predator.scan-result/v1`

| Member | Value |
| --- | --- |
| `schema`, `mission_id`, `mission_digest` | the record, its mission and link 0's digest |
| `check_id`, `check_version` | which check answered (`r4d.` and a name) and its version, from 1 |
| `system`, `asset_id` | the kind of system, one lowercase word; the pool asset the check was asked about |
| `inputs` | every pool artifact the check read: `{kind, role, id, digest}`, sorted by kind, one per kind |
| `baseline_digest` | the digest of the canonical list `[[kind, digest], ...]` over the inputs whose role is `baseline`; `null` when there is none |
| `answer` | `matches`, `differs` or `cannot_tell` |
| `differences` | for `differs`, at least one `{kind, subject, where, more, tags}`, sorted by kind; otherwise empty |
| `reason`, `settle` | for `cannot_tell`, one reason word and one line saying what evidence would settle it; otherwise both `null` |
| `as_of_ms` | the time the check judged at |
| `fresh_until_ms` | when the answer lapses; `null` only for a `cannot_tell` |
| `result_digest` | the digest of the canonical object holding exactly `check_id`, `check_version`, `system`, `asset_id`, `inputs`, `baseline_digest`, `answer`, `differences`, `reason`, `settle` and `fresh_until_ms` of this record |
| `cached_from` | `null`, or the digest of the earlier record in this chain that first ran this result |

A stale, partial or malformed export gives `cannot_tell`. It is never `matches`, and nothing later may change it.
`matches` and `differs` always rest on inputs that were read and say when they lapse, after `as_of_ms`.

The same input gives the same `result_digest`, whenever it is swept and for whichever mission: the digest leaves
out the mission, `as_of_ms` and `cached_from`.

### A difference

- `kind`: a word from the check's own fixed list of changes it can report.
- `subject`: what kind of thing changed, `component:`, `file:` or `account-class:` and a name.
- `where`: up to 16 places, each `{at, index, name, quoted}`. `name` is a word from the check's fixed list, or an
  opaque id. `more` counts the places left out.
- `tags`: `{mitre, capec, cwe}`, each a sorted list of ids as the Predator chain catalogue carries them. A list is
  empty when the catalogue justifies no id for that kind of change.

### Text taken from an export

Records hold digests, numbers and words from fixed lists. The one place an export's own text is kept is a name
that locates a difference, such as an ELF section name or a file path. It is always a `quoted` object:

```
{"source_field": "elf.binary:sections[].name", "text": "...", "text_digest": "sha256:...", "truncated": false}
```

`text` is at most 96 characters of printable ASCII; every other byte, and `"`, `\` and `%`, is written `%XX`.
`text_digest` is over the original bytes. A reader shows it as data from the named field. It is never joined into
a sentence and never read as an instruction.

## `predator.scan-sweep/v1`

| Member | Value |
| --- | --- |
| `schema`, `mission_id`, `mission_digest` | as above |
| `sweep` | this sweep's number in its chain, from 0 |
| `pool_digest`, `registry_digest`, `authorization_digest` | the pool index, the check registry and the owner's signed authorization the sweep ran under |
| `as_of_ms`, `ended` | the time every check of the sweep judged at; `complete` or `stopped` |
| `results` | the result records of this sweep, in order: `{check_id, asset_id, record_digest, answer, cached}`, one per check and asset |
| `skipped` | each check that did not run: `{check_id, reason}`, sorted; the reason is `no_artifact_of_its_kinds` or `stopped` |
| `uncovered` | pool artifacts no check read: `{id, digest}`, sorted |
| `counts` | `checks`, `ran`, `cached`, `skipped`, `matches`, `differs`, `cannot_tell`, `artifacts`, `artifacts_covered` |

Only a stopped sweep skips a check because it stopped. The counts add up: `ran + cached` is the number of results,
`cached` and the three answers are counted from `results`, and `artifacts_covered` plus the uncovered is `artifacts`.

## What `predator-verify chain` checks

For a chain whose id starts with `predator-scan/`, after every link verifies under a trusted key and links to the
one before it:

1. the record beside each link is opened as strict JSON and matches the digest its link signed;
2. link 0 has the subject `mission` and carries a signed envelope whose statement names the chain's mission;
3. every later link is `scan-result/<check_id>/<asset_id>` carrying a result with that check and asset, or
   `scan-sweep` carrying a sweep record; each has exactly its members, keeps every rule above, names the chain's
   mission and link 0's digest;
4. `baseline_digest` and `result_digest` are recomputed;
5. `cached_from` names an earlier result of this chain that ran, not one that was itself cached, with the same
   result digest;
6. a sweep record's number is the count of sweep records before it, and its `results` are exactly the results
   linked since the one before, in order;
7. the last link is a sweep record.

A record that is missing or was changed after signing fails at its link, as in a mission chain. A record that
breaks a rule fails with `Chain FAIL | link N: scan record breaks its format (<the rule>)`; only the first such
rule is reported. A chain that does not end in a sweep record fails with
`Chain FAIL | the scan chain was cut short: it does not end in a sweep record`. On a pass, one line per sweep
follows `Records PASS`:

```
Scan sweep PASS | sweep 0 | complete | 7 results (0 from cache), 1 skipped | matches 2, differs 4, cannot tell 1
```

The operator signature on the mission record at link 0 is not checked by `chain`; `predator-verify` checks it
where a mission is admitted or packed. Whether the pool, the registry and the authorization a sweep names are the
right ones is for the site to decide: the verifier shows their digests in the record and judges none of them.

A PASS means the records are the ones the scanner key signed and that they keep their own rules. It does not mean
any answer is correct, that an export was collected honestly, or that a system is healthy.

## Vectors

`tools/scan-chain-vectors/`, written by AETHER-PREDATOR-M `scripts/r4d_p1_scan_vectors.py` from real sweeps, never
by hand. `node tools/scan-chain-vectors/crosscheck.mjs --check --python python3` runs every case through the
Python shell, the Node shell and the browser core, and fails on any difference.

| Case | Expect |
| :--- | :--- |
| `sweep` | One sweep over seven check families: 2 match, 4 differ, 1 cannot tell, 1 check skipped, 1 artifact no check reads. PASS |
| `two-sweeps` | The same chain after a second sweep 30 seconds later: 6 of 7 results from cache. PASS |
| `wrong-key` | The same links under another key. FAIL |
| `cut-short` | The last link left out. FAIL, cut short |
| `edited-result` | A result changed after signing (`differs` to `matches`). FAIL at link 3 |
| `missing-record` | A result's file removed. FAIL at link 3 |
| `resigned-matches-with-differences` | Re-signed by the scanner key: `matches` with differences. FAIL, format |
| `resigned-healthy-from-cannot-tell` | Re-signed: `matches` that still carries a reason. FAIL, format |
| `resigned-result-digest`, `resigned-baseline-digest` | Re-signed with a digest its members do not give. FAIL, format |
| `resigned-cached-from-nothing` | Re-signed: `cached_from` names no earlier result. FAIL, format |
| `resigned-other-mission` | Re-signed with another mission's digest. FAIL, format |
| `resigned-unquoted-text` | Re-signed with free text where a fixed word belongs. FAIL, format |
| `wrong-subject`, `other-check-subject` | A result linked under another subject. FAIL, format |
| `resigned-sweep-omits-a-result` | A sweep record that leaves one of its results out. FAIL, format |

`quoted-text.json` is the quoted object from `sweep/0004.json`: a planted, instruction-shaped ELF section name,
kept as data.

Every artifact behind the vectors is synthetic and every key is a test key from a fixed seed, so a rerun writes
the same bytes. The smart card check is not in the vectors: its test certificates are made fresh on each run.

## What ran

All of it on one Linux cloud workspace, 15 December 2026, Python 3.13.

- **measured**: the sixteen vector cases, identical in the Python shell, the Node shell (Node 22.23 and 24.22) and
  the browser core run under Node. The browser page, rebuilt with this core, passes its own page test in Chromium
  (fixtures, BLU4 vectors, zero network, refusals).
- **built-not-run**: the hosted CI step for these vectors; the page test in Firefox; a scan chain dropped onto the
  page by hand.
- **not run**: any sweep over a real export. Every sweep so far read synthetic exports.
