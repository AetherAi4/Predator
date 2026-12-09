# BLU4 read then act (Lane 118)

Status: **draft**. A format note for verifiers. It adds rule ids, private facts members and enrolment members on top of [BLU4 contract v1](blu4-contract-v1.md). No contract v1 object, member, byte rule or vector changes, and both public shells verify these chains as they are today.

The receiver and sensors are in AetherAi4/AETHER-PREDATOR-M (`predator/gen4_defense/blu4_toolcall*.py`), written up in `docs/research/blu4-read-then-act.md` there.

Each claim below has one label: **measured** (seen in a recorded run), **built-not-run** (the code exists and its tests pass, but it has not run in the setting named), or **design** (specified only).

## The idea

Prompt injection has a shape that can be seen without reading content: an agent reads something from outside its grant, then makes a state-changing call. BLU4 never judges what a model wrote or what a page said; it records the class of what the agent read and what it did next.

## New rule ids

Both are ordinary `blu4.observation/v1` objects. Only the `rule_id` value is new.

| `rule_id` | Signed by | `host_id` | `state` |
| --- | --- | --- | --- |
| `agent.read-then-act` | the agent side (plane `app`) | the agent | `firing` when a state-changing call follows a read of outside content within the preregistered number of steps, else `healthy` |
| `agent.read-then-act` | the tool-server side (plane `edge`) | the agent | always `healthy`: the server saw the state-changing call; it cannot see the agent's reads |
| `agent.browser` | the agent side (plane `app`) | the agent | `firing` when a navigation, submit or download went to an origin outside the grant, else `healthy` |

Contract v1 names no browser plane, so `agent.browser` uses `app`. A proposal for a plane of its own is in AETHER-PREDATOR-M `docs/research/blu4-browser-plane-proposal.md`; adopting it would be a contract change. **design**

## Would-holds

A `blu4.would-hold/v1` for `agent.read-then-act` cites exactly two observations, both of the would-hold's own `host_id` and `rule_id` as contract v1 requires: the agent side's `firing` and the tool server's `healthy` report of the same call. The two share the keyed call digest that sits between the first and last dot of their `observation_id`s. The server's `healthy` is confirmation that the act happened, not a judgement of the read; a verifier counting independent planes for a capability counts both.

`agent.browser` observations are never cited by a would-hold. A browser form submit has no tool server on the other side, so it never becomes one.

The rule starts at rung `observe` on the [promotion ladder](blu4-promotion-ladder-v1.md) and moves only by owner-signed steps. Its ladder `rule_digest` is `sha256` of the canonical JSON `{"rule_id":"agent.read-then-act","schema":"predator.defense.blu4-toolcall-rule.v1"}`, the same derivation as the three Lane 54 tool-call rules.

## Private facts (not published, committed by `facts_digest`)

The facts record each observation commits to stays with its sensor. It holds identifiers, classes, counts and keyed digests (HMAC-SHA256 under the deployment's pepper). It never holds content, a URL path, a query, or an argument value.

| Member | In | Meaning |
| --- | --- | --- |
| `source_class` | every tool-call fact; `agent.browser` | `enrolled` (a tool in the grant, or a granted origin) or `outside` (anything else) |
| `out_of_grant` | `mcp.scope` | `null`, `not-granted`, `expired` or `over-budget` |
| `writes_in_task`, `write_budget`, `grant_expires_at_ms`, `step` | `mcp.scope` | the grant's limits and where this call stands |
| `action`, `origin_digest` | `agent.browser` | `navigate`, `submit` or `download`; the keyed digest of `scheme://host[:port]` |
| `act` | `agent.read-then-act` | the state-changing call (`mcp`: server, enrolled tool name or its keyed digest, call digest) or `browser-submit` |
| `last_outside_read` | agent side, `agent.read-then-act` | the envelope digest of the observation that recorded the outside read, `via` (`mcp` or `browser`), its time, and `steps_before_act` |
| `reads_in_task` | agent side, `agent.read-then-act` | counts by class: `owner-input`, `enrolled`, `outside` |
| `max_steps` | `agent.read-then-act` | the preregistered limit |

A why view that is handed a facts line uses it only when the line's digest is the `facts_digest` of an observation that verified; otherwise it says the facts were not supplied. AETHER-PREDATOR-M's `mcp-why` does this and says the class in words. **measured** there. The public `blu4-why` in both shells explains the same decisions from the public objects (cited observations, planes, times) and has no facts. **measured**: both shells pass a 185-observation rehearsal chain with three read-then-act would-holds, with `blu4` and `blu4-why`, identical output (Python 3.13 and Node 22.23, at this repository's `46f13bc`).

## Enrolment additions (owner's file, not published)

Optional, additive members of `predator.defense.mcp-enrolment.v1`; an enrolment without them is unchanged, digest included:

- top level `read_then_act: {"max_steps": 1..100}`, the preregistered number of steps (tool calls and browser actions);
- per agent grant: `expires_at_ms`, `write_budget` (state-changing calls per task, a task being one MCP session) and `origins` (normalised `http`/`https` origins, no path).

A call past the expiry, or over the budget, is an out-of-grant call: it fires the existing `mcp.scope` rule on both sides.

## Known reading for per-call rules

Both shells mark a cited `firing` as withdrawn when the same sensor later reports `healthy` for the same host and rule. For per-call rules (`mcp.scope`, `agent.read-then-act`), that later report is about another call: "withdrawn" there reads as "a later call was fine". This was already true for `mcp.scope`. A shell change to tell per-call rules apart would be its own lane.

AI assistance: Claude (Anthropic) wrote this note from the owner's Lane 118 brief, with Brandon Barrante as owner.
