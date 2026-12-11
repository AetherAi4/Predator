# R4D bounty board v1

Status: **draft, built-not-run against GitHub.** The board's builder, its signature and the console page are
tested on hand-written fixtures. `board refresh` (the one part that reads GitHub) has been tested only against a
stand-in that answers like GitHub's API; it has not been run against GitHub. The code lives in
AETHER-PREDATOR-M (Lane 169, `predator/bounty/board.py`). The ranking and ownership rules are written in that
repository's `docs/research/r4d-bounty-board.md`, before the code.

The board is one signed, dated list of public upstream issues that an analysis mission could look at, built
from a curated list of bounty and open-source programs. Its job is to say, before anyone spends a run, who
already owns each issue and what the program's rules allow.

## What never happens

- The board submits nothing. No lane and no console page opens an upstream issue or pull request.
- A mission made from a row is analysis on a local clone at a pinned commit. It does not touch the upstream
  project.
- Reading GitHub is a command the owner runs. It makes `GET` requests to `api.github.com` only, for the
  repositories the curated registry names, and keeps no comment text and no token.
- A program whose rules forbid automated or unsolicited submissions is marked on every row, and its rows cannot
  become a mission that prepares a pull request.

## Byte rules

Canonical JSON as for R4D findings: members sorted, no insignificant whitespace, ASCII only. Digests are
`sha256:` and lowercase hex of the canonical bytes. The board is not signed directly: its digest goes into a
`predator.chain-link/v1` statement, chain `predator-bounty-board/<board_id>`, subject `board`, `seq` 0, `prev`
null, signed with Ed25519. `predator-verify chain board.link.json --trusted-key board.pub.pem` checks the
signature offline; it does not know the board schema.

## `predator.bounty.board/v1`

| Member | Value |
| --- | --- |
| `board_id` | `b-` and the first 16 hex of the digest of `[generated_utc, registry_digest, issues_digest]` |
| `generated_utc` | when the issues were read (UTC, seconds) |
| `rule` | the path of the rule document the rows were ranked by |
| `registry_source`, `registry_digest` | which program snapshot, and the digest of its program records |
| `issues_digest` | digest of the `predator.bounty.issues/v1` snapshot the board was built from |
| `programs` | per program: id, display name, type (`oss` or `bounty`), rules link, collision window, the window used, repositories, contribution policy, suggested chain ids |
| `repos` | per repository: whether it was read, why not, default branch, the commit pinned at read time, candidate count |
| `chains` | for each suggested chain: id, name, category, tactics, depth range. Never step text |
| `rows` | one per candidate, in rank order (below) |

Each row: `key` (`<program>:<owner/name>#<number>`), `rank`, `program_id`, `repo`, `commit`, `issue` (number,
title, link, labels, comment count, created, updated), `state`, `ownership` (assignees, linked pull requests and
their states, claim comments as who, when and which phrase, disputing labels, last activity, whether the read was
complete and what was not read), `ownership_line`, `why`, `security_label`, `rules_url`, `policy_line`,
`forbids_automated`, `prepare_pr_allowed`, `suggested_chains`.

## Ownership state, in words

`Disputed` (a disputing label), `PR open` (a linked pull request is open), `Claimed` (an assignee, a merged
linked pull request on an open issue, or a claim comment), `Unknown` (nothing seen, but part of the read is
missing), `Clear` (nothing seen and the read is complete). The first that applies is the state; an incomplete
read never hides a signal that was seen.

## Behaviour a reader must keep

- **Staleness is judged when the board is read**, not written into it. A row is stale when the time now is later
  than `generated_utc` plus its program's collision window (24 hours when the program states none). Every stale
  row says so.
- **A row becomes a draft mission, never a signed one.** The draft is a `predator.mission/v1` with
  `where = {kind: repo, repo, commit, paths: []}` and `what.mode = suggested`. Before it may be signed, the person
  must acknowledge each notice the row carries: its ownership (unless Clear), its policy mark, and its staleness.
  Each notice is `{kind, text, digest}`, where `digest` is the digest of `{row, kind, text}`.
- **Prepare a PR** is allowed only for an `oss` program whose rules say automated submissions are allowed. A paid
  bounty program discloses privately, never by public pull request.
- A board whose link does not verify is shown as unverified, and no mission is made from it.

## Program snapshot addition

`predator.bounty.program.v1` gains one optional member, `contribution_policy`:
`{summary, automated_submissions: forbidden | allowed | not_stated, source_url}`. Absent means the snapshot does
not state a policy. Every existing program snapshot stays valid.
