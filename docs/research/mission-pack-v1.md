# Mission report pack v1

Status: format note for Lane 174. The builder lives in AETHER-PREDATOR-M (`python -m predator.gen4_defense missions report`). The checker is `predator-verify mission-pack` in the Python, Node and browser shells here.

A mission report pack is one folder that says what an R4D mission was asked to do, against which commit or owned guest, what it covered, what it found and how strongly, which models ran it, what it cost, and who approved what. The operator signs it. Anyone with predator-verify can check it without access to Aether systems.

## Files

A pack holds exactly these eleven files and nothing else. Every file is canonical JSON (sorted keys, no spaces, ASCII escapes, no floats) except `summary.html`.

| File | What it is |
|---|---|
| `manifest.json` | `predator.mission-pack/v1`, signed by the operator. Lists every other file's SHA-256. |
| `mission.json` | The signed `predator.mission/v1` record, byte for byte as the operator signed it (Lane 164). |
| `trust.json` | `blu4.trust/v1` holding only the operators this pack needs: the pack signer, the mission signer and everyone who signed an approval in it. |
| `scope.json` | The scope receipt's digest and public parts: engagement id, issuer fingerprint, repos, number of hosts, actions, windows, validity. |
| `coverage.json` | `predator.mission-coverage/v1` (Lane 168): one cell per selected chain with its outcome, rebuilt from the mission's chain (Lane 181), never copied from a coverage file. Since Lane 181 it may also carry `ended` (`finished`, `wrapped_up` or `cut_short`), a `proof` word on each hypothesis or verified cell, and `native_checks`: for each chain a native check verifies, `{"chain_id", "record", "link"}`, the `predator.native-check/v1` and its link in the mission's chain. |
| `findings.json` | One row per finding, with its proof strength (below). |
| `receipts.json` | The range-signed receipt of each finding that has one, and the range's public key. |
| `approvals.json` | Every signed operator approval, byte for byte; cards that had no answer; standing rules used and how often (Lane 170); answer files in the store that did not verify. |
| `drivers.json` | Each driver named by the mission or by a coverage cell: exact model id, api / local / offline, whether it sends code off the machine. |
| `cost.json` | Settled cost per role from the task records, beside the mission's caps. A cost the records do not carry is counted as not recorded, never estimated. |
| `summary.html` | One printable page built only from the files above, ending with the command that checks the pack. |

## The manifest

```
{"schema": "predator.mission-pack/v1",
 "signer": "<operator id>", "signer_key_fingerprint": "sha256:...",
 "mission_id": "...", "mission_digest": "sha256:<digest of mission.json>",
 "task_id": "<task id from the task records> | null",
 "files": [{"path": "approvals.json", "digest": "sha256:...", "items": 2}, ...]}
```

Signed under BLU4 contract v1 byte rules: one Ed25519 signature over `schema \0 canonical(statement)`, envelope `{"signatures": {"Ed25519": "<base64url>"}, "statement": {...}}`, at most 32768 bytes. `files` lists the ten files in code point order. `items` is the count of chains, findings, receipts, approvals or drivers in that file, and null for the rest; it lets the checker say that something was removed rather than only that the bytes changed.

The operator's local signer builds and signs the manifest itself from the folder it reads. It refuses a folder with an extra or missing file, a mission record that does not verify, or a trust record that does not enrol the signing key.

## Proof strength

The Lane 172 rule, applied the same way by the builder and by every checker:

- **verified**: a receipt signed by the range key that names this finding (`r4d-finding/<id>`, seq 0, payload digest = the finding's digest), and evidence in the store whose digest matches the one the finding cites;
- **supported**: matching evidence, no such receipt;
- **claimed**: anything less. The row says why: evidence missing, or evidence that does not match its digest.

A checker recomputes the word from the receipt it verified and the evidence state the row gives, and refuses a pack where they differ in either direction. A coverage cell marked verified needs a verified finding for that chain, or (Lane 181, a code finding) a passing native check.

For a code mission (a repo at a commit) Lane 172's rule reads: **verified** needs a [`predator.native-check/v1`](r4d-mission-records-v1.md) that ran against the pinned clone with exit 0, linked in the mission's chain and cited by the chain's result; anything less is **claimed**. A cell's `proof` word follows it. The pack carries each such record with its link, and `receipts.json` carries `runner_key_pem`, the mission-runner key the link verifies under. A checker verifies the link under that key, that it is in `predator-mission/<mission_id>` and names the record's digest, that the record is for this mission (its digest too) and chain with exit 0, and that the cell cites it; then it recomputes every cell's `proof` and refuses a pack where they differ.

## What a pack leaves out

Chain step text, prompts and model output, thresholds, keys and key references, host addresses and internal host names. Guests appear by the owner's label. The scope receipt's client, contact, host list and exclusions stay in the receipt; `scope.json` carries its digest. Approval cards appear by id, kind and rule, not by the action text, because that text can name hosts. A standing rule's argv prefix appears as a digest and a token count.

The builder copies named fields only. Its tests plant each of these in a store and search every byte of the pack for them.

## What `predator-verify mission-pack` checks

```
predator-verify mission-pack <folder> [--trust JSON]
```

1. `manifest.json` is canonical, signed with one Ed25519 signature by an operator in the trust file, and lists exactly the ten files. Without `--trust` the trust file is the pack's own `trust.json`, and the verdict says so; with `--trust` it is yours.
2. The folder holds exactly those files, and each one's digest matches. A changed file fails with its name; where a list got shorter or longer the reason says so.
3. `mission.json` verifies under an enrolled operator and is the mission the manifest names.
4. Coverage is for that mission, every outcome is one of the five, every `not_applicable` gives a reason, and every chain was selected by the signed mission. Each native check it carries verifies under the runner key in `receipts.json` and proves its cell (Lane 181).
5. Each receipt verifies under the range key in `receipts.json` and signs its finding. Each finding's proof word is the one the rule gives.
6. Each approval verifies as a `predator.operator-approval/v1` under the trust file, and its row says only what the signed record says.

Exit 0 and `Verdict PASS` only when all of that holds.

What a PASS does not mean: the pack is the operator's signed account of the mission. A checker can tell that nothing changed after signing, that the signatures inside it hold, and that no finding is rounded up. It cannot tell that the operator left nothing out before signing. A pack the operator re-signs after dropping an approval still passes; `tools/mission-pack-vectors` has that case so nobody mistakes it for a check the pack makes. It says nothing about severity or exploitability either.

## Vectors

`tools/mission-pack-vectors/` holds one valid pack and eleven refusals, written by AETHER-PREDATOR-M `scripts/mission_pack_vectors.py` from fixed test seeds (Lane 181 added three: a native check edited, removed and verified under another runner key, each re-signed): an altered finding, a removed approval, a swapped coverage file (as is, and re-signed), a missing file, an extra file, a forged manifest, the wrong trust file, a proof rounded up and re-signed, and a forged approval. `node tools/mission-pack-vectors/crosscheck.mjs --check` runs all of them through the three shells and fails on any difference.

## Measured, built, not run

- Measured: the vectors pass and fail as listed in the Python shell, the Node shell and the browser core, with identical output (Linux container, Python 3.13, Node 22). The browser page runs them in Chromium.
- Built, not run: a pack from a real Lane 164 mission. Lanes 164, 165, 168 and 170 were not on main when this was written, so the vectors come from a fixture mission in the shapes their prompts give.
