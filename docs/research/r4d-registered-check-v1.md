# R4D registered check v1: the study's own check, in the mission's chain

Lane 186. Status: **BUILT**, with vectors from real runs (below). Additive: a mission chain without these records
verifies byte for byte as before, and prints the same lines.

The OSS repair study ([preregistration](preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md), section 5) gives
every target one check the study runs itself, separate from anything a driver proposes. This note fixes the file
that names it, the record a mission keeps of it, and what `predator-verify chain` checks.

## The study target: `predator.study-target/v1`

Canonical JSON the owner keeps beside the check program's source. It is not signed; its digest goes into every
record that uses it.

| Member | Meaning |
| :--- | :--- |
| `target_id` | Short name, letters, digits, `-` and `_` |
| `repo`, `commit` | `owner/name` and the full 40-hex commit the target is pinned at |
| `paths`, `goal` | What the mission looks at, and one plain line naming the fault class |
| `check.source`, `check.source_digest` | The check program's source file, beside the target, and the SHA-256 of its bytes |
| `check.build`, `check.build_env` | Argument lists run in order in the copy, and the whole environment for them (PATH aside) |
| `check.program`, `check.run`, `check.run_env` | The built program (a path in the copy), its argument list (which starts with it) and its environment |
| `check.runs` | How many times it runs, 1 to 32 |
| `check.green_exit`, `check.red_exit` | Exit codes meaning the output was right, and that the fault showed. They do not overlap |
| `check.green`, `check.red` | The same, in words |
| `check.timeout_s` | Seconds per step |

The source is put into the copy at `.predator-check/<source>` before the build. There is no shell. Every build
program (`argv[0]`, matched exactly) must be on the operator's list, or nothing runs.

## Where it runs

Never in the pinned clone. Lane 181's native check runs there and refuses a clone with changes, and a sanitizer
build writes files. So the files of the pinned commit are copied out of the clone (`git archive`, which writes
nothing to it) into a fresh folder, the build and the runs happen there, and the folder is removed. The clone's
HEAD, refs and status are compared before and after; any difference stops the check.

## What a check comes to

```
{"source_digest", "build_digest", "build_exits", "build_output_digest", "program_digest", "runs", "verdict"}
```

- `source_digest`: SHA-256 of the canonical JSON list of `[path, sha256]` over every file of the copy, before the
  build.
- `build_digest`: digest of `{"build", "build_env", "check_source_digest"}` as the target gives them.
- `build_exits`: the exit code of each build step that ran. Only the last may be non-zero: the build stops there.
- `build_output_digest`: SHA-256 of what the build steps wrote, in order.
- `program_digest`: SHA-256 of the built program, or `null` when it was not built.
- `runs`: one `{"exit_code", "output_digest"}` per run.
- `verdict`:
  - `unbuilt`: a build step failed or no program was built. Nothing ran, so `runs` is empty.
  - `green`: every run exited with a green code.
  - `red`: at least one run exited red, and every run exited green or red.
  - `broken`: any other exit, a crash or a time-out. The check could not say.

Lane 187 keeps this same shape for the check before and after a repair.

## The record: `predator.registered-check/v1`

A record in the mission's chain (`predator-mission/<mission_id>`, see [mission records](r4d-mission-records-v1.md)),
canonical JSON beside its link, linked by the mission-runner key with subject `registered-check/<target_id>`.

```
{"schema": "predator.registered-check/v1", "mission_id", "mission_digest", "target_id", "target_digest",
 "repo", "commit", "tree", "result", "at_ms"}
```

`tree` is the git tree id of the pinned commit. `result` is the shape above.

A mission with a registered check runs it once, on a fresh chain, as link 1, right after the mission record. A
target that is not `red` at its pinned commit does not start: the chain keeps the mission and this record, and
nothing else is added. A chain that began without the check does not get one later.

A finding counts as **found** (the study's M1) when its own `predator.native-check/v1` passed and this record is
`red` at the same commit, for the same mission.

## What `predator-verify chain` checks

For a `predator-mission/` chain, after the record beside each link matches the digest its link signed:

- a link with subject `registered-check/<id>` must carry a `predator.registered-check/v1` with exactly the members
  above; its `mission_id` is the chain's, its `mission_digest` is link 0's record digest, its `target_id` is the
  subject's `<id>`; and its `result` keeps every rule above (digests, exits 0 to 255, `unbuilt` exactly when the
  build failed or no program was built, a built check ran at least once);
- a `predator.registered-check/v1` under any other subject fails.

A record that breaks a rule fails the chain with
`Chain FAIL | link N: registered check breaks its format (<the rule>)`. One that keeps them adds a line after
`Records PASS`:

```
Registered check PASS | "<target_id>" | <verdict> at <first 12 of commit> | <n> runs
```

The verdict is what the record says, not a judgement on the target: a chain whose check says `green` verifies, and
says green.

## Vectors

`tools/registered-check-vectors/`, written by AETHER-PREDATOR-M `scripts/registered_check_vectors.py` from real
runs, never by hand. `node tools/registered-check-vectors/crosscheck.mjs --check --python python3` runs every case
through the Python shell, the Node shell and the browser core, and fails on any difference.

| Case | Expect |
| :--- | :--- |
| `registered` | A mission on a small C project with one known fault: check red, a native check that passed. PASS |
| `not-red` | The same project with the fault fixed: the check is green, the mission never started. PASS, and it says green |
| `edited-verdict` | The registered check changed after signing. FAIL at link 1 |
| `resigned-unbuilt-with-runs` | Re-signed by the runner key, claiming `unbuilt` with runs. FAIL, format |
| `resigned-other-mission` | Re-signed with another mission's digest. FAIL, format |
| `wrong-subject` | A registered check linked as a native check. FAIL |
| `zlib-1303` | The pilot's zlib target (madler/zlib at `e3dc0a8`, ASan and UBSan): check red 5 of 5, native check passed. PASS |

The `zlib-1303` case is **MEASURED**: one run on a Linux cloud workspace, 12 December 2026, gcc 13.3. Its output
digests hold sanitizer output and build paths, so a rerun writes other digests; the record it published is the one
above.
