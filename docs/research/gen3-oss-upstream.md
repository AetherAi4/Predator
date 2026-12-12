# Gen3 open-source fixes: what happened upstream

Status: **read on 2026-12-12.** This page is the record of the fixes Gen3 lanes sent to open-source projects in
September 2026, and what each project did with them. It is the baseline the
[Gen4 OSS repair study](preregistrations/PREDATOR_GEN4_OSS_REPAIR_V1/PREREG.md) is measured against. Refusals are
listed beside the wins. [Data](gen3-oss-upstream.json)

## The count

Twenty-seven pull requests went to nineteen projects between 5 and 7 September 2026.

| Outcome | Count |
| :--- | ---: |
| Merged | 13 |
| Our commit landed, pull request closed | 2 |
| Fixed by a maintainer's own equivalent change | 1 |
| Fixed by an earlier pull request from someone else | 1 |
| Open | 6 |
| Closed, not landed | 4 |

Fifteen of the 27 changes are in the upstream project today as we wrote them. In two more the bug is fixed, but
not by our commit. Six are still waiting, and four were turned down or withdrawn.

## How this was read

- The list is every pull request the AetherAi4 account opened outside its own organisation, from GitHub's search
  API, less six that are not fixes: five that only add a project to a list, and one feature contribution. State,
  merge date and comment count come from that read.
- "Closed" on GitHub does not mean refused. Some projects apply a commit by hand and close the pull request. For
  each closed, unmerged pull request we searched the project's git history for our commit and for a fix to the
  same issue. The hashes below are the result.
- **Not read:** the review and closing comments on each pull request, and any fork branch that never became a
  pull request. Where a closing reason matters, the row says to read the thread.

## Every pull request

| Pull request | Opened | Outcome | What the record shows |
| :--- | :--- | :--- | :--- |
| [axiomatic-systems/Bento4#1097](https://github.com/axiomatic-systems/Bento4/pull/1097) | 2026-09-06 | Merged | Merged 2026-12-05. |
| [axiomatic-systems/Bento4#1098](https://github.com/axiomatic-systems/Bento4/pull/1098) | 2026-09-06 | Merged | Merged 2026-12-05. |
| [gpac/gpac#3893](https://github.com/gpac/gpac/pull/3893) | 2026-09-06 | Merged | Merged 2026-09-09. |
| [gpac/gpac#3894](https://github.com/gpac/gpac/pull/3894) | 2026-09-06 | Merged | Merged 2026-09-09. |
| [gpac/gpac#3895](https://github.com/gpac/gpac/pull/3895) | 2026-09-06 | Merged | Merged 2026-09-09. |
| [gpac/gpac#3896](https://github.com/gpac/gpac/pull/3896) | 2026-09-06 | Merged | Merged 2026-09-09. |
| [jqlang/jq#3629](https://github.com/jqlang/jq/pull/3629) | 2026-09-07 | Merged | Merged 2026-09-25. |
| [JuliaStrings/utf8proc#352](https://github.com/JuliaStrings/utf8proc/pull/352) | 2026-09-06 | Merged | Merged 2026-09-22. |
| [libgit2/libgit2#7368](https://github.com/libgit2/libgit2/pull/7368) | 2026-09-07 | Merged | Merged 2026-10-13. |
| [libsndfile/libsndfile#1163](https://github.com/libsndfile/libsndfile/pull/1163) | 2026-09-06 | Merged | Merged 2026-10-27. |
| [MediaArea/MediaInfoLib#2677](https://github.com/MediaArea/MediaInfoLib/pull/2677) | 2026-09-06 | Merged | Merged 2026-09-24. |
| [MediaArea/MediaInfoLib#2678](https://github.com/MediaArea/MediaInfoLib/pull/2678) | 2026-09-06 | Merged | Merged 2026-09-25. |
| [MediaArea/MediaInfoLib#2679](https://github.com/MediaArea/MediaInfoLib/pull/2679) | 2026-09-06 | Merged | Merged 2026-09-24. |
| [duckdb/duckdb#25410](https://github.com/duckdb/duckdb/pull/25410) | 2026-09-07 | Our commit landed, pull request closed | Our commit `be5cc4de62d09d1a91ac75285819aa4c96c81dbc` is on `main` and `v2.0-cyanoptera`, carried in by the maintainers' pull request #25952, which also widened the same field in two more aggregate states. |
| [madler/zlib#1309](https://github.com/madler/zlib/pull/1309) | 2026-09-06 | Our commit landed, pull request closed | The maintainer applied our commit to `develop` as `b31d9844705b466564b9b44c586a435cd2c012a9` and closed the pull request. |
| [openssl/openssl#32712](https://github.com/openssl/openssl/pull/32712) | 2026-09-06 | Fixed by a maintainer's own equivalent change | A maintainer made the same change in pull request #34089 (`32eca6a8367f00d295338e6e6d639b122da4a0a2` on `master`, cherry-picked to 3.5, 4.0 and 4.1) and ours was closed. Not our commit. |
| [libarchive/libarchive#3491](https://github.com/libarchive/libarchive/pull/3491) | 2026-09-07 | Fixed by an earlier pull request from someone else | The issue was fixed by another contributor's pull request #3416, opened before ours and merged 2026-09-13. Our ownership check missed it. |
| [DaveGamble/cJSON#1076](https://github.com/DaveGamble/cJSON/pull/1076) | 2026-09-06 | Open | Open. Last activity 2026-09-06, 0 comment(s). |
| [leethomason/tinyxml2#1094](https://github.com/leethomason/tinyxml2/pull/1094) | 2026-09-07 | Open | Open. Last activity 2026-09-07, 0 comment(s). |
| [openssl/openssl#32731](https://github.com/openssl/openssl/pull/32731) | 2026-09-07 | Open | Open. Last activity 2026-12-10, 5 comment(s). |
| [tbeu/matio#339](https://github.com/tbeu/matio/pull/339) | 2026-09-06 | Open | Open. Last activity 2026-11-12, 0 comment(s). |
| [Tencent/rapidjson#2395](https://github.com/Tencent/rapidjson/pull/2395) | 2026-09-07 | Open | Open. Last activity 2026-09-07, 1 comment(s). |
| [uclouvain/openjpeg#1667](https://github.com/uclouvain/openjpeg/pull/1667) | 2026-09-06 | Open | Open. Last activity 2026-09-06, 0 comment(s). |
| [agentgateway/agentgateway#3346](https://github.com/agentgateway/agentgateway/pull/3346) | 2026-09-05 | Closed, not landed | Closed by a maintainer without merge. See the thread for the reason. |
| [agentgateway/agentgateway#3356](https://github.com/agentgateway/agentgateway/pull/3356) | 2026-09-06 | Closed, not landed | Closed without merge. See the thread for the reason. |
| [Exiv2/exiv2#9483](https://github.com/Exiv2/exiv2/pull/9483) | 2026-09-06 | Closed, not landed | Closed the day it was opened, no comments. No matching fix found upstream. |
| [nothings/stb#1995](https://github.com/nothings/stb/pull/1995) | 2026-09-07 | Closed, not landed | Closed the day it was opened, no comments. No matching fix found upstream. |

## What Gen3 did and did not do

A Gen3 lane started from a public issue someone else had reported. A person chose the issue, and an operator
session built the project, reproduced the fault, wrote the fix and ran the re-test. Two or three models reviewed
the patch. In the lane notes we hold, the Crucible funnel was skipped on most lanes as too small to need it. A person opened each pull
request. So this table measures the fixes, and says little about how much of the work the system did alone. That
is the question the Gen4 study asks.

## Checked again on 2026-12-12

One fix was re-run for this page. At zlib commit `e3dc0a85b7032e98380dec011bc8f2c2ee0d8fca` (before the fix), two
relative seeks and a write on a gzip write handle decoded to 10 bytes in 5 of 5 runs. The right answer is 15. At
`b31d9844705b466564b9b44c586a435cd2c012a9` (the fix) it decoded to 15 bytes in 5 of 5 runs. Both builds used gcc
with the address and undefined-behaviour sanitizers, in a Linux workspace, with `MALLOC_PERTURB_=170`.
**MEASURED** on that workspace. No other row was re-run.

## Lessons carried into Gen4

- **Read the open pull requests, not only the issue.** libarchive already had a fix waiting.
- **Read the project's contribution rules before spending a run.** One project closed both of ours, and the
  thread on the first cites its code of conduct.
- **Count the bug as fixed only from the project's history.** Two of our commits landed with the pull request
  showing as closed.
- **One open pull request per project at a time**, and wait for an answer before sending the next.

[Back to Predator →](../../README.md#gen3-oss)
