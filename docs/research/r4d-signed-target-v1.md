# R4D signed target v1: the target is signed, and the mission is admitted on it

Lane 186b. Status: **BUILT**, with vectors from real runs (below). Additive: a mission without `study`, and a
mission chain without these records, verify byte for byte as before and print the same lines. The unsigned
`predator.study-target/v1` of [registered check v1](r4d-registered-check-v1.md) keeps its shape and its digest.

Before this, the target file was not signed and the mission record did not name it, so nothing showed which check a
mission was judged against. Now an enrolled operator signs the target, the target's check runs once at its pinned
commit before any mission, and the mission record names both by digest. The run's own check (link 3) stays, and it
must agree with the one the mission was admitted on.

## The signed target: `predator.study-target-signed/v1`

The operator envelope every operator record uses (`{"signatures": {"Ed25519"}, "statement"}`, canonical JSON, at
most 32768 bytes, signed message = ASCII schema, NUL, canonical statement), kept as `target.signed.json` beside
`target.json`, as exact canonical bytes. The signer is an operator in the `blu4.trust/v1` record that enrols
operators for missions. The statement:

| Member | Meaning |
| :--- | :--- |
| `schema`, `signer`, `signer_key_fingerprint`, `nonce`, `at_ms` | As in every operator record |
| `target` | The `predator.study-target/v1` object as it is: repo, pinned commit, focus paths, goal line and check |
| `inputs` | Every file beside the target the check brings into the copy: 1 to 16 `{"name", "digest"}`, sorted by name. The check source is one of them, with the digest the target gives it. A name is one file name (no folder, no `..`), never `target.json` or `target.signed.json` |

The signer reads `target.json` and each input from disk itself and signs what it read; it is never handed a
statement. A v1 target names one input, its check source.

Readers refuse, and record nothing, when there is no signed record, when it does not verify under an enrolled
operator, when a `target.json` beside it is not the target that was signed, or when an input is missing or its bytes
do not match its digest. The inputs, and nothing else, go into the copy at `.predator-check/<name>`.

## The admission check: `predator.study-check/v1`

What the signed target's check came to at its pinned commit, before any mission. Canonical JSON, not signed; its
digest is SHA-256 of those bytes, and the operator signs it into the mission (below).

```
{"schema": "predator.study-check/v1", "target_id", "target_digest", "signed_target_digest", "repo", "commit",
 "tree", "result", "at_ms"}
```

`target_digest` is the digest of the `target` object inside the signed record (the same digest a
`predator.registered-check/v1` names), `signed_target_digest` the digest of the signed envelope. `tree` is the git
tree id of the pinned commit. `result` is the check result shape of registered check v1. It is written whatever the
verdict: a target that is not red keeps the record that says so.

## The mission names both: `study`

An optional member of `predator.mission/v1`, on the same terms as Lane 182's members (absent when unused, never
`null`):

```
"study": {"target_digest": <signed target's digest>, "check_digest": <study check's digest>}
```

Only a repo mission may carry it. A mission that carries it is a **study mission**. It is admitted only:

- with the signed target and the check record it names, the target verifying under an enrolled operator;
- as that target's mission: the mission's repo, commit, paths and goal are the target's;
- on a check record of that signed target, at its pinned commit, whose verdict is `red`. Any other verdict is
  refused with the verdict and the record's digest; the record stays where it was written.

A study given for a mission that names none, or another than the one it names, is refused too.

## The chain of a study mission

```
0000  mission                    the signed predator.mission/v1, naming study
0001  study-target/<target_id>   the signed target, byte for byte as the operator signed it
0002  study-check/<target_id>    the predator.study-check/v1 the mission names
0003  registered-check/<id>      the run-start predator.registered-check/v1 (registered check v1, unchanged)
....  the run's records
```

The run checks the mission record, the signed target it is given and the check record in the mission's folder
before its chain begins, and refuses (no link at all) if any is missing or not the one named. The run-start check
**agrees** with the admission check when the target digest, the repo, the commit, the tree, the result's
`source_digest`, its `build_digest` and its verdict are equal. Program and output digests are not compared: builds
write paths into programs. A run-start check that is not red, or that does not agree, stops the mission; the chain
keeps the four links and says why.

The FIXER repair step of [repair v1](r4d-repair-v1.md) reads the target only through the signed record.

## What `predator-verify` checks

`predator-verify blu4 <files> --trust TRUST` learns the signed target as an operator record: the members above, the
target's id, repo, commit, paths, goal and check source, the inputs, the signer enrolled as an operator, and the
Ed25519 signature. It prints:

```
<file> PASS | predator.study-target-signed/v1 | ed25519 | operator <id> | <digest> | study target <target_id> <repo>@<commit12> | <n> input(s)
```

A mission with `study` is checked for that member, and its line adds
` | study target given, check <first 19 of check digest>` (or `not given`). When the signed target comes earlier in
the same run, a study mission whose repo, commit, paths or goal are not the target's fails with
`study mission is not its signed target's mission (repo, commit, paths and goal)`.

`predator-verify chain` on a `predator-mission/` chain whose link 0 mission names `study`:

- link 1 must be `study-target/<id>` carrying a signed target that keeps the rules above, whose `target_id` is
  `<id>` and whose digest is the mission's `study.target_digest`;
- link 2 must be `study-check/<id>` carrying a `predator.study-check/v1` with exactly the members above, a check of
  link 1's target (its `signed_target_digest` and `target_digest`, `target_id`, repo and commit) whose digest is the
  mission's `study.check_digest`;
- the registered check must be link 3 and agree with link 2;
- a signed target or a study check under any other subject fails, as does either one in the chain of a mission that
  names no study.

The chain verifier has the runner keys only, so the signed target's signature is checked by the `blu4` command
under the trust record. A record that breaks a rule fails with `Chain FAIL | link N: study target breaks its format
(<the rule>)`, `... study check breaks its format (...)`, `... a study mission's chain carries its signed target as
link 1`, or `... the run-start check does not agree with the study check (the <what> differs)`. A chain that keeps
them adds, after `Records PASS`:

```
Study target PASS | "<id>" | <repo> at <commit12> | signed by <signer> | <n> input(s) | the one link 0's mission names
Study check PASS | "<id>" | <verdict> at <commit12> | the check link 0's mission was admitted on
Registered check PASS | "<id>" | <verdict> at <commit12> | <n> runs
Study agreement PASS | "<id>" | the run-start check agrees with the check the mission was admitted on
```

## Re-verifying a study mission from its record alone

From the mission folder, with the trust record and the runner keys: `predator-verify blu4` on `0001.json`'s signed
envelope and `mission.json` (signatures under enrolled operators, the mission is the target's), then
`predator-verify chain` on the links (each record is the one the mission names, and the run-start check agrees).
AETHER-PREDATOR-M `missions.registered.reverify_study` does the same in one call; the study's metric is the share of
study missions for which it reports nothing (target: all).

## Vectors

`tools/signed-target-vectors/`, written by AETHER-PREDATOR-M `scripts/study_target_vectors.py` from real runs,
never by hand. `node tools/signed-target-vectors/crosscheck.mjs --check --python python3` runs every case through
the Python shell, the Node shell and the browser core, and fails on any difference.

| Case | Expect |
| :--- | :--- |
| `study` | A study mission on a small C project with one known fault: target signed, check red before and at run start, a native check that passed. PASS |
| `blu4-target-then-mission` | Its signed target, then its mission, through `blu4`. PASS |
| `edited-check` | The study check changed after signing. FAIL at link 2 |
| `resigned-other-check` | Re-linked by the runner key with a check record the mission does not name. FAIL, link 2 |
| `resigned-no-study-links` | Re-linked: the registered check as link 1 of a study mission. FAIL, link 1 |
| `wrong-subject` | Re-linked: the signed target as a study check. FAIL, link 1 |
| `blu4-target-edited` | The signed target's goal changed after signing. FAIL, signature |
| `blu4-mission-not-its-targets` | A study mission with another goal than its signed target's. FAIL |
| `disagree` | The run-start check does not agree with the check record the mission names (another build). The mission did not start. FAIL at link 3 |
| `zlib-1303` | The pilot's zlib target (madler/zlib at `e3dc0a8`), signed by the labelled **fixture** key, its study mission run with ASan and UBSan: check red 5 of 5 before and at run start. PASS |
| `blu4-zlib` | The fixture-signed zlib target from AETHER-PREDATOR-M `config/study-targets/zlib-1303`, then its mission. PASS |

The fixture key (`fixture-study-target-signer`) is derived from a public label in AETHER-PREDATOR-M
`scripts/study_target_fixture.py`. Anyone can rebuild it, so it proves the shape of a signed target, never that the
owner approved one. The owner signs the real target on their own machine with their own enrolled key.

The `zlib-1303` case is **MEASURED**: one run on a Linux cloud workspace, 12 December 2026, gcc 13.3, zlib fetched by
commit from Aether's fork. Its output digests hold sanitizer output and build paths, so a rerun writes other digests.
