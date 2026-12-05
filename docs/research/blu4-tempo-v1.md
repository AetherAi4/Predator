# BLU4 tempo rule `edge.tempo` v1

Status: **draft**. This page fixes what the tempo sensor signs, what it keeps to itself, and when it fires. It adds no
schema to the [BLU4 contract v1](blu4-contract-v1.md) and changes no published byte: every tempo report is an
ordinary `blu4.observation/v1` from a sensor built with the [sensor kit](blu4-sensor-kit-v1.md). The code lives in
AETHER-PREDATOR-M (Lane 76, `predator/gen4_defense/web_pack/tempo.py`). Every claim carries one label:
**measured**, **built-not-run** or **design**.

## Why

A swarm can change its address, its user agent and its payload on every request. It cannot slow down to a person's
pace without losing the reason it is a swarm. A rate needs no content, and it does not care which indicator changed.
So this rule reads how fast and how often, never what.

## What is signed

One observation per plane per cycle (the kit's half interval), on each enrolled tempo sensor's own chain:

| Member | Value |
| --- | --- |
| `rule_id` | `edge.tempo`, on every plane, so a receiver can agree across planes |
| `plane` | `edge`, `app` or `host`; one sensor per plane, each with its own key |
| `state` | `firing` or `quiet`. Never `healthy`, so a tempo report can never count as recovery evidence |
| `facts_digest` | SHA-256 of the private facts below |

A plane whose source cannot be read sends no tempo report that cycle, and its kit heartbeat fails. A coverage map
shows it blind, never quiet. **design**, implemented and **measured** in AETHER-PREDATOR-M tests

## What stays on the sensor

The facts (`blu4.tempo-facts/v1`) are written to the sensor's state folder with mode 0600 and never sent. They hold
client addresses, endpoint names and counts. Only their digest leaves. A test checks that no client address and no
path appears anywhere in the spooled observations. **measured**

## When each plane fires

Thresholds were written down before any run, in the private preregistration. Changing one is a new version of the
rule, not a tune. This page gives the questions each plane asks, not the numbers: a published threshold is a
target to stay under.

| Plane | Source | Fires when |
| --- | --- | --- |
| `edge`, per source | a second NGINX access log: `$msec $remote_addr $status $request_method $uri` | one client address sends a short run of requests, close together, and a large share of them fail |
| `edge`, surface-wide | the same log | the number of never-before-seen endpoints touched across all addresses in a short window passes a floor set from the host's own recorded peak |
| `app` | the application's own sign-in log | failed sign-ins or recovery attempts in a short window pass a fixed count |
| `host` | `/proc/net/tcp*` and socket owners | a program on the server holds a connection to a model-API host that the owner never accepted for that program |

The edge plane fires if either of its questions fires; its facts say which. Speed alone never fires the edge plane:
the range's own benign replayer and any health check are machine speed too.

An endpoint is `METHOD /path` with the query dropped and numeric, long-hex and UUID segments folded. The host's
baseline is learned from its own log by `tempo learn`; the rate is taken from the second half of the span, after the
known set has filled. The baseline never learns while running, so an attacker cannot teach it. Model-API addresses
come from a table the owner builds once with `tempo resolve`; the sensor itself makes no lookup.

## What the receiver does with it

Nothing new. With the receiver's agreement rule unchanged, a would-hold needs an `edge` report plus a `host` or
`route` report for the same host and rule. Tempo on `edge` and `app` is two planes of tempo but **not** enough for a
would-hold. Tempo on `edge` and `host` is. **measured** in AETHER-PREDATOR-M tests against the unchanged
`ObservationVerifier.agreement`. Whether `app` should count toward the floor is an owner decision for the receiver,
not for this rule.

## What it cannot see

- **A chain at a person's pace.** Run slowly enough, the preregistered credential chain fires no plane. That is the
  trade this rule makes, not a defect: the swarm gives up its speed to stay under it. **design**, from a test sweep
  over that chain's request shape; not a measurement
- **Rotation wider than the per-source floor.** A spray spread over enough addresses is invisible to the
  per-source question. The app plane still sees the failed sign-ins.
- **A log that stops growing.** It reads as quiet unless a request counter is configured. With NGINX `stub_status`
  configured (the counter Scrambler's connection monitor reads), a log that falls behind the proxy's own count
  speaks for no plane that cycle.
- **Model APIs behind a CDN.** The address table goes stale. The facts record when it was resolved.
