# T4LON map v1

Status: **draft**. This page fixes the two files behind T4LON's first step: the owner's sites file and the sealed
map built from it. Both are additive files of their own. They add no schema to the [BLU4 contract v1](blu4-contract-v1.md),
change no published byte, and change none of the [outside view](blu4-outside-view-v1.md) files they read. The code
lives in AETHER-PREDATOR-M (T4LON-1, `predator/gen4_defense/t4lon/`). Every claim carries one label: **measured**,
**built-not-run** or **design**.

**Nothing on this page has run against a real site.** Everything is tested on fixtures in a development container.
No map from a real site exists, and none would be published.

## Why

The outside view says which of an owner's public names are proven theirs and whether two sensor planes watch the
host behind each one. It does not say where those hosts are. T4LON puts that answer on a map: each site the owner
declares, the sensor coverage of the hosts there, and the public names each site serves, every mark tied to the
record it came from.

## What it is not

It is not a plane, not evidence of an event, and not a score. It places what Predator already holds and adds no
judgement of its own. It starts, raises and extends no response. It turns no place name into coordinates: the owner
declares each place. **design**

## Rules it runs under

| Rule | What it means |
| --- | --- |
| Reads files only | A build refuses every socket and name lookup in its process before it reads anything. |
| Rests on the gap report's own inputs | The gap report must rest on exactly the receipt, snapshot, names file, assets file and coverage map given, and must say what they say. Otherwise nothing is built. |
| No address on the map | No address, network, alias target or foreign name is in a map. The builder checks every string before it seals; the reader checks again before it shows one. |
| Never round up a place | A site carries the radius the owner declared and is never drawn smaller. |
| An incomplete map says so | A map built from an incomplete snapshot or report says it is incomplete, and nothing still open is dropped. |
| The same inputs, the same bytes | No clock, path or lookup goes into a map. Coordinates are whole microdegrees, so the bytes are the same in any language. |

All six are **measured** in tests on fixtures.

## The sites file: `predator.t4lon.sites/v1`

The owner writes it and keeps it beside the names file, readable by the owner only. It is never published. The
coordinates below are made up and sit at sea.

```json
{"schema": "predator.t4lon.sites/v1",
 "sites": [{"site_id": "dc-east", "lat": 0.5, "lon": 0.5, "radius_m": 2000, "hosts": ["web-1", "web-2"]}]}
```

| Field | Rule |
| --- | --- |
| top level | exactly `schema` and `sites`; no key written twice; no `NaN` or `Infinity` |
| each site | exactly `site_id`, `lat`, `lon`, `radius_m`, `hosts` |
| `site_id` | a contract identifier, unique in the file, that does not read as an address |
| `lat`, `lon` | numbers, −90 to 90 and −180 to 180, at most six decimal places (about 0.11 m) |
| `radius_m` | whole metres from 100 to 500 000; it says how exact the place is |
| `hosts` | at least one; each in the `blu4.protected-assets/v1` file and under one site only |

A file that breaks any rule is refused with one reason code, and nothing is written.

## The map: `predator.t4lon.map/v1`

One file per build:

    {"map": BODY, "digest": "sha256:<hex of canonical BODY>"}

Canonical means JSON with sorted keys, compact separators and ASCII only, as for the outside-view snapshot. Every
object has exactly the keys below; a map with any other shape, a digest that does not match, or a string that reads
as an address does not load.

| Field of `BODY` | Meaning |
| --- | --- |
| `schema` | `predator.t4lon.map/v1` |
| `taken_at_ms` | when the outside-view snapshot was taken |
| `built_for_ms` | the moment the coverage states describe: the coverage map's own time |
| `complete` | `false` when the snapshot or the gap report is incomplete |
| `rests_on` | digests of the receipt, snapshot, gap report, names file, assets file, coverage map, coverage graph and sites file |
| `sites` | each declared site: `site_id`, `lat_e6` and `lon_e6` in whole microdegrees, `radius_m`, `placed_by: "declared"`, its hosts with their four planes as the coverage graph words them, and per plane the most severe state with how many of the site's hosts are in it |
| `marks` | one per proven name per site that serves it: the name's hosts there, the gap report's state, reason code and history mark, `read_first`, and the digests of the saved observation and the report it rests on |
| `not_placed` | one entry per name with any part not placed, with every reason that applies |
| `hosts_without_site` | each protected asset under no site, with the names it serves |
| `counts` | `proven`, `placed`, `partly_placed`, `not_placed`, `unproven`, `unconfirmed`, `foreign`, `sites`, `marks`, `hosts`, `hosts_without_site` |
| `metric` | proven names with a host, how many of them are placed at a declared site, and hosts with no site |

A plane across a site's hosts is summed up by its most severe state, in the console's own order: `blind`,
`degraded` (worded *Not live*), `stopped`, `uncovered`, `live`. `quiet` counts as `live`. The words read like
*Blind on 1 of 2 hosts*.

| Reason a name is not placed | When |
| --- | --- |
| `no host` | a proven name with no enrolled host |
| `address without host` | a proven name with an address no enrolled host lists |
| `host has no site` | a proven name with a host under no site |
| `unproven` | the collector could not prove the name is the owner's |
| `does not resolve` | `DOES_NOT_RESOLVE` |
| `lookup incomplete` | `LOOKUP_INCOMPLETE`, or an item the gap report holds `unconfirmed` |

A name placed at one site can still have an entry for the part of it that is not placed. A name whose alias points
at a name that no longer exists is flagged `read_first`; the alias target is someone else's name and is not copied.

## The console

The console read service carries the newest sealed map, copied as it is, in a `t4lon` section. With no maps folder
named it reports the section *not read* with the reason, never empty. **measured** in tests on fixtures.

## What stays private

The sites file and every map built from it: together they say where the owner's systems are. Names, addresses, the
names file and any outside-view record, as on the outside view page.

## Status

| Piece | Label |
| --- | --- |
| Sites file checks, map build, refusals, same bytes from the same inputs | **measured** in AETHER-PREDATOR-M tests on fixtures in a development container |
| No address, network, alias target or foreign name in a map | **measured** in tests that walk every string in maps built from fixtures |
| Console read section | **measured** in tests on fixtures |
| A map from a real site and a real coverage map | **built-not-run** |
| The map page | Not part of this page |
