# R4D repair v1: a FIXER patch tried on copies, and the record of what it came to

Lane 187. Status: **BUILT**, with vectors from real runs (below). Additive: a mission chain without these records
verifies byte for byte as before, and prints the same lines. It builds on
[registered check v1](r4d-registered-check-v1.md) (Lane 186) and the [mission records](r4d-mission-records-v1.md)
(Lane 181).

The OSS repair study's M2 ([preregistration](preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md), section 7)
counts a target as repaired when the mission's patch turns the registered check green and the project's own test
suite passes as it did before. This note fixes how a patch is tried, the record of each try, and what
`predator-verify chain` checks.

## When a patch is tried

Only when all three hold: the mission's chain holds a passing `predator.native-check/v1` for the chain the FIXER
role is working on (Lane 181's verified finding), the mission has a registered check, and that check was red at the
pinned commit (Lane 186: otherwise the mission never started). The patch is the FIXER reply's first fenced `diff`
block. A model's patch never counts as a repair by itself.

## How it is tried

Never on the pinned clone.

1. A fresh copy of the pinned commit (`git archive`, as Lane 186 makes them). The registered check and the
   project's suite run as it stands: **before**.
2. Another fresh copy. The patch is applied there with `git apply`, outside any repository. A patch that is binary,
   renames or copies a file, names a path with `..`, in `.git` or in the check's own folder, is over 256 KiB or is not
   UTF-8 is refused before it is tried. The check and the suite run again: **after**.
3. The clone's HEAD, refs and status are compared before and after the whole attempt. Any difference stops it.

The suite is the target's optional `suite` member: `{"run": [argv, ...], "env": {...}, "timeout_s"}`. Every command
runs, whatever the one before did, and its programs are on the operator's list like the build's.

## The record: `predator.repair/v1`

Canonical JSON beside its link in the mission's chain, linked by the mission-runner key with subject
`repair/<chain_id>`. One record per patch tried, whatever it came to.

```
{"schema": "predator.repair/v1", "mission_id", "mission_digest", "chain_id", "node_id", "finding_id",
 "native_check_digest", "registered_check_digest", "target_id", "target_digest", "repo", "commit",
 "patch_digest", "files", "functions", "check_before", "check_after", "suite_before", "suite_after",
 "outcome", "reason", "at_ms"}
```

| Member | Meaning |
| :--- | :--- |
| `node_id`, `finding_id`, `native_check_digest` | The verified finding the patch answers, and the digest of its passing native check in this chain |
| `registered_check_digest` | The digest of the red `predator.registered-check/v1` in this chain |
| `patch_digest` | SHA-256 of the patch's bytes. The patch is kept beside the chain as `repairs/<hex>.diff` |
| `files` | One `{"path", "before", "after"}` per file the patch changed, sorted by path: the SHA-256 of its bytes at the pinned commit and after the patch, `null` for a file that did not exist on that side. Empty when the patch was not applied |
| `functions` | `{"path", "name"}` pairs, sorted: for each change, the nearest line above it that starts at column 0 with a letter or `_` (the line `git diff` puts in a hunk header), and the identifier before its first `(`. A change above any such line names none. A reading aid; the file digests are the record |
| `check_before`, `check_after` | The registered check's result before and after, in Lane 186's shape. `check_after` is `null` when the patch was not applied |
| `suite_before`, `suite_after` | `{"command_digest", "exits", "output_digest"}`: digest of the suite's commands and environment, each command's exit code, SHA-256 of what they wrote. `null` when the target names no suite; `suite_after` is also `null` when the patch was not applied |
| `outcome`, `reason` | `repaired` with `reason` `null`, or `failed` with the first reason below that applies |

Reasons, in the order they are tried:

1. `not_red_before`: the check was not red on the first copy.
2. `not_applied`: git could not apply the patch, or it was refused before it was tried.
3. `unbuilt_after`, `still_red`, `broken_after`: the check after was unbuilt, red or broken.
4. `no_suite`: the target names no suite, so "the suite passes as before" cannot be shown.
5. `suite_changed`: some suite command passed before and failed after, or the other way round.

Otherwise `repaired`. A failed attempt stays in the chain; nothing is removed or replaced by a later try.

## What `predator-verify chain` checks

For a `predator-mission/` chain, after the record beside each link matches the digest its link signed, a link with
subject `repair/<chain_id>`:

- carries a `predator.repair/v1` with exactly the members above, for the chain's mission (link 0's digest) and the
  subject's `<chain_id>`;
- names by digest a `native-check/<chain_id>` record **earlier in the same chain** that exited 0, for the same node
  and finding, and a `registered-check/` record earlier in the same chain that is red, for the same target, target
  digest and commit;
- keeps the shapes: digests, sorted files with at least one side present, functions only in the files changed,
  both checks in Lane 186's shape, a patch that applied names files and one that did not names none, the suite after
  only when the suite ran before and the patch applied, and it is the same suite;
- claims the outcome and reason that its own members give, by the rule above.

A record that breaks a rule fails the chain with `Chain FAIL | link N: repair breaks its format (<the rule>)`. A
`predator.repair/v1` under any other subject fails. One that keeps them adds a line after `Records PASS`:

```
Repair PASS | "<chain_id>" | repaired: check red to green, suite as before | patch sha256:<12 hex>
Repair PASS | "<chain_id>" | failed attempt: <reason> | patch sha256:<12 hex>
```

`PASS` says the record verifies. Whether the patch worked is the words after it.

## Not in this record

Pushing a branch, opening a pull request, signing a commit, carrying the patch through ATL4S (Lane 188), and any
change to a mission's limits. The patch is a file in the mission folder; nothing sends it anywhere.

## Vectors

`tools/repair-vectors/`, written by AETHER-PREDATOR-M `scripts/repair_vectors.py` from real runs, never by hand.
`node tools/repair-vectors/crosscheck.mjs --check --python python3` runs every case through the Python shell, the
Node shell and the browser core, and fails on any difference.

| Case | Expect |
| :--- | :--- |
| `repaired` | Small C project, a patch that fixes the fault. PASS, repaired |
| `still-red` | A comment-only patch. PASS, failed attempt: still_red |
| `suite-changed` | A patch that fixes the check and breaks the project's own test. PASS, failed attempt: suite_changed |
| `not-applied` | Text that is not a patch. PASS, failed attempt: not_applied |
| `edited-outcome` | The still-red record changed after signing to say repaired. FAIL at that link |
| `resigned-claims-repaired` | The same claim, re-signed by the runner key. FAIL, the outcome its members give is still_red |
| `resigned-no-native-check` | Re-signed naming a native check that is not in the chain. FAIL |
| `wrong-subject` | A repair linked as a native check. FAIL |
| `zlib-1303-repaired` | zlib pilot target: the upstream fix `b31d984` given as the FIXER's patch. PASS, repaired: check red 5 of 5 to green 5 of 5, `make teststatic` passing before and after, function `gz_reset` |
| `zlib-1303-still-red` | zlib pilot target, a comment-only patch. PASS, failed attempt: still_red |

The four C-project cases and the zlib cases are **MEASURED** on a Linux cloud workspace, 12 December 2026, gcc 13.3.
The zlib patches were scripted, not written by a model: they prove the repair step and its record, not that a
mission can find the fix. The upstream fix is public, so a model may have seen it; the study says so wherever its
results on this target are reported.
