# BLU4 outside view v1

Status: **draft**. This page fixes what the outside view records and how it behaves. It adds no schema to the
[BLU4 contract v1](blu4-contract-v1.md) and changes no published byte: its records are additive files of their
own. The code lives in AETHER-PREDATOR-M (Lanes 91 to 93, `predator/gen4_defense/sources/`). Every claim carries
one label: **measured**, **built-not-run** or **design**.

**Nothing on this page has run against a real domain.** Everything is tested on fixtures in a development
container. No record from a real run exists, and none would be published.

## Why

Sensors watch the hosts an owner enrolled. They cannot say what the owner forgot to enroll. The outside view
starts from the other end: what can anyone learn about the owner's names from public records, and does each of
those names lead to a host that two sensor planes are watching?

## What it is not

It is not a plane, and the contract does not name it as one. An outside finding is evidence in a report for the
owner. It starts, raises and extends no response, and no rule reads it. **design**; tests check that the drift
and gap-report modules import no response code.

## Rules it runs under

| Rule | What it means |
| --- | --- |
| Owned means proven | A run needs an `engagement.scope/v1` receipt the owner signed (see [predator-scope](../../tools/predator-scope/README.md)) that permits `analyze` at that moment. Without one it stops before the first lookup. |
| Two public sources | Certificate transparency logs, and one DNS resolver the owner names. Nothing else is contacted: no host a name belongs to or points at, the owner's or anyone else's. |
| No guessing | A name is only looked up if the receipt names it or a certificate log returned it. No word list is used. |
| Passive never triggers active | Finding a name is never a reason to probe it. |
| Nothing about people | No person's name, email address, phone number or profile is collected or stored. |
| No mailbox is kept | A DMARC record names the mailboxes that receive reports, and a certificate issuer can name one. Mail records are reduced before they are kept: only the SPF and DMARC records, with each address replaced by a short digest, and for a DKIM selector the owner lists, the key's type and a short digest of the key, never the key. The digest changes when the address does, so a swapped mailbox still shows as a change. |
| A cut-short run says so | A run has fixed limits on requests, bytes and time. A run that hits one, or that a source fails, is marked incomplete and names each gap. Incomplete is never read as "nothing found". |
| Replay gives the same bytes | Every source answer is recorded once, privately. Replaying the record with the network blocked gives a snapshot with the same digest. |

All eight are **measured** in tests on fixtures.

## Roots and the three states

The receipt's `hosts` are the roots. `example.test` covers that one name. `*.example.test` covers every name below
it and not `example.test` itself. `203.0.113.0/24` is an address range.

| State | Meaning |
| --- | --- |
| `proven` | Under a signed root, and every address it resolves to is inside a signed range |
| `unproven` | Under a signed root, but not shown to be on the owner's own addresses |
| `foreign` | Not under a signed root. Counted, and dropped before anything is written |

A foreign name is never held by name: not in a snapshot, not in the private record, not in a report. A name behind
a content delivery network or a hosted service resolves to that provider's addresses, so it is `unproven`. That is
the rule working as intended.

| Reason code | State | Meaning |
| --- | --- | --- |
| `IN_SIGNED_RANGE` | `proven` | Every address is inside a signed range |
| `RESOLVES_ELSEWHERE` | `unproven` | At least one address is outside every signed range |
| `ALIAS_OUTSIDE_ROOTS` | `unproven` | The name is an alias for a name outside the roots |
| `DOES_NOT_RESOLVE` | `unproven` | The resolver has no address for it |
| `LOOKUP_INCOMPLETE` | `unproven` | The resolver's answer failed or was cut short |

The collector asks the resolver only about names the receipt covers. For each it asks for the alias first, then the
addresses, because a resolver may leave the alias out when it answers that the alias target no longer exists.

A root's own records are read on the same terms. With `*.example.test` alone, nothing is asked about
`example.test`, not even its name servers. A record that was not asked for is left out of the snapshot. It is
not a gap and not an empty answer, and it is never counted as a change.

## Snapshot: `predator.defense.outside-view.snapshot/v1`

One file per run:

    {"snapshot": BODY, "digest": "sha256:<hex of canonical BODY>", "usage": {...}}

Canonical means JSON with sorted keys, compact separators and ASCII only. `usage` sits outside the digest because
timings differ between a run and its replay.

| Field of `BODY` | Meaning |
| --- | --- |
| `taken_at`, `taken_at_ms` | The run moment |
| `receipt_digest` | The scope receipt the run ran under |
| `complete`, `gaps` | False if any source failed or was cut short, with one code per missing answer |
| `counts` | `proven`, `unproven`, `foreign` |
| `roots` | Per root: its name server, mail server, SPF and DMARC values, each present only if the receipt covers the name it is read from. Any mailbox address is replaced by `addr:` and 16 hex characters of its SHA-256. Since T4LON-2 also `spf_all`, `dmarc_policy` and `dkim` (see Mail states and DKIM below) |
| `rows` | One `subdomain` row per name under the roots, and a `takeover` row where a name is an alias leaving the roots |

A `subdomain` row carries the state, the reason code, the resolver's status, the addresses, and for the newest
certificate its issuer, its start date and a fingerprint: SHA-256 over the issuer name, a zero byte and the serial
number. Since T4LON-3 it also carries that certificate's end, `cert_not_after` (see Certificate end dates below).

A `takeover` row carries the alias target, `indicator` = `ALIAS_OUTSIDE_ROOTS`, `alias_resolves` and `claim` =
`none`. It is an indicator for a person to look at, never a statement that a takeover is possible.
`alias_resolves` = `no` is the row to read first: the name is still the owner's and nothing answers behind it.

A snapshot does hold two kinds of name that are not the owner's, because they are part of the owner's own
published records: the name servers and mail servers of a root, and the target of an alias. The collector asks
about neither and contacts neither, though the resolver may follow an alias while it answers a question about
the owner's name. The gap report copies neither.

## Mail states and DKIM (T4LON-2)

Additive: no existing member changes, and a record made before it replays to the same snapshot, byte for byte. Code:
AETHER-PREDATOR-M, T4LON-2.

| Member of a root | Meaning |
| --- | --- |
| `spf_all` | What the root's one SPF record does with mail nothing else matched: `-all`, `~all`, `?all` or `+all`; `none` when the root has no SPF record or more than one |
| `dmarc_policy` | The `p=` of the root's one DMARC record: `reject`, `quarantine` or `none`; `missing` when there is no such record, or more than one |
| `dkim` | One state per selector the owner lists: `present:<key type>:<16 hex>`, `revoked`, `absent` or `lookup-incomplete` |

DKIM is asked about only for the selectors the owner lists in a private file, one TXT question each at
`<selector>._domainkey.<root>`, through the same resolver, and only when the receipt covers that name. Nothing is
guessed. The 16 hex are the start of the SHA-256 of the key, so a new key shows as a change and the key itself is
never kept. `lookup-incomplete` marks the root incomplete with a gap; it is never read as `absent`. A member that is
missing was not read, and never means `none`, `missing` or `absent`.

## Diff and drift

A diff (`predator.defense.outside-view.diff/v1`) lists rows added, removed and changed between two snapshots. When
the newer snapshot is incomplete, nothing is listed as removed: a name missing from a partial answer is not a name
that went away.

A drift row (`predator.defense.outside-view.drift/v1`) is one of these kinds:

| Kind | Raised when |
| --- | --- |
| `cert-issuer-unexpected` | A certificate, new since the earlier snapshot, for a name under the roots, comes from an issuer not on the owner's expected list |
| `cert-expiring` | A proven name's newest certificate ends within the owner's window, or has ended (T4LON-3) |
| `root-records-changed` | A root's name servers, mail servers, SPF or DMARC records changed |
| `dkim-changed` | The DKIM state of a selector both snapshots asked about changed (T4LON-2) |
| `proven-to-unproven` | A name that was proven is now unproven |

Each row carries both snapshot digests, both values, and a command a person can run to check the fact by hand.
Anything either snapshot marks incomplete is skipped. The expected list is the owner's file,
`predator.defense.outside-view.expected-issuers/v1`.

## Certificate end dates (T4LON-3)

Additive: a record made before it replays to the same snapshot, byte for byte, and a row without `cert_not_after` is
compared as if neither side had it. Code: AETHER-PREDATOR-M, T4LON-3.

`cert_not_after` comes from the same certificate as the start date, as the certificate log wrote it (UTC, to the
second). A drift row `cert-expiring` is written only when the owner gives an expiry window in days; there is no
default. It names each proven name whose newest certificate ends within that window of the later snapshot, or has
already ended, with `days_left` (0 on the last day, negative once it has ended) and the window. No row is written for
a name whose end the later snapshot cannot give, because a certificate-log answer failed or was cut short; the
command prints how many proven names that leaves, so a missing row is never read as "fine".

## Names file: `predator.defense.outside-view.names/v1`

The owner's private statement of which enrolled host serves which public name and address:

    {"schema": "predator.defense.outside-view.names/v1",
     "hosts": [{"host_id": "web-1", "names": ["www.example.test"], "addresses": ["203.0.113.10"]}]}

Each `host_id` is an asset in the `blu4.protected-assets/v1` file. Every name must be under a signed root and
every address inside a signed range, or the file is refused. An address belongs to one host. A name may sit under
several. `blu4.protected-assets/v1` is not changed.

## Gap report: `predator.defense.outside-view.gap-report/v1`

The gap report joins a snapshot to a [coverage map](blu4-sensor-kit-v1.md) through the names file. It reads files
and contacts nothing.

    {"report": BODY, "digest": "sha256:<hex of canonical BODY>"}

Every proven name lands in exactly one row, and the worst case wins:

| State | When |
| --- | --- |
| `unsensored` | No enrolled host lists the name or an address it resolves to |
| `thin` | It has a host, but a host has fewer than two live planes, or one of its addresses has no host |
| `covered` | Every host has two or more live planes and no address is without a host |

Live means the coverage map's cell state is exactly `live`. Degraded, blind and uncovered do not count. With no
names file and no map, nothing is enrolled: every proven name is `unsensored` and the report says so.

Unproven names are listed with their reason code, and one whose alias target no longer exists is flagged. The
alias target is someone else's name and is not copied. Foreign names are a count.

| Field of `BODY` | Meaning |
| --- | --- |
| `rests_on` | Digests of the receipt, snapshot, names file, assets file, coverage map and previous report |
| `taken_at_ms`, `map_now_ms` | When the snapshot was taken, and the instant the map was built for |
| `complete`, `enrolment` | Copied from the snapshot; `map` or `none` |
| `counts` | `proven`, `covered`, `thin`, `unsensored`, `unproven`, `unconfirmed`, `foreign` |
| `rows`, `unproven` | One entry per name, sorted by name |
| `unconfirmed`, `closed` | Items carried from the previous report |

Against the previous report, each open item (a `thin` row, an `unsensored` row or an unproven name) is marked:

| Mark | Meaning |
| --- | --- |
| `new` | Open now, never open before |
| `still-open` | Open now and open in the previous report |
| `returned` | Open now, closed in an earlier report. It carries the digest of the report where it first appeared |
| `closed` | Open before. Now covered, or gone from a complete snapshot |
| `unconfirmed` | Open before and not shown by an incomplete snapshot. It stays open |

Every entry carries `recheck`, one command that works that single name out again from the named files and exits
0 when it is covered, 1 when it is still open and 2 when an input is refused. File paths are left out of the
report, so the same inputs give the same bytes in any directory. A report in which any entry lacks its command
does not load.

A refused input writes no report. Every name in the snapshot, the names file and the previous report is checked
against the receipt before anything is written. The report holds counts and states. It has no score.

## What a report does not say

- It joins two moments. The snapshot and the coverage map are taken at different times; the report prints both.
- It is not an inventory. Certificate logs only know names that received a public certificate.
- `covered` says two planes have a live sensor for the host. It says nothing about what those sensors would catch.
- A snapshot and a report carry a digest, not a signature. The digest shows a file has not changed since it was
  sealed. It does not show who made it.

## What stays private

Names, addresses and the record of any run. Which resolver is used. The numbers behind a run's limits. The
owner's expected-issuers list. The names file. The owner's DKIM selectors file.

## Status

| Piece | Label |
| --- | --- |
| Collector, snapshot, diff, record and replay | **measured** in AETHER-PREDATOR-M tests on fixtures: a loopback resolver and recorded certificate-log answers, in a development container |
| Drift rows | **measured** in tests on fixtures |
| Mail states and DKIM (T4LON-2) | **measured** in AETHER-PREDATOR-M tests on fixtures; not run against a real zone |
| Names file and gap report | **measured** in tests on fixtures, with the coverage map built from signed heartbeats by the sensor kit's own command |
| Certificate end dates and `cert-expiring` (T4LON-3) | **measured** in AETHER-PREDATOR-M tests on fixtures; not run against a real zone |
| A run against a real domain | **built-not-run** |
| A gap report from a real coverage map | **built-not-run** |
| Active checks of any kind | Not part of this page |
