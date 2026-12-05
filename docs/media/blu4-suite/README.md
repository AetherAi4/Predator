# The BLU4 suite, end to end

![A recorded BLU4 web pack run: install and coverage, a route fault and the switch to safe mode, recovery and undo, the read adapter, and offline verification](blu4-suite.gif)

One recorded run of the BLU4 web pack, from install to undo, with the new read adapter reading the receiver while it ran. Every terminal line in the GIF comes from the files in [`transcript/`](transcript/). The renderer shortens digests to their first eight characters and wraps long lines. Nothing else is changed.

## The run

| | |
| :--- | :--- |
| When | 5 December 2026, 12:21–12:22 America/New_York |
| Where | A Linux development container (Linux 6.18, Python 3.13.18, NGINX 1.24.0, Node.js 24.23.0) |
| Kind | **Rehearsal.** Real NGINX, the real Scrambler API (AETHER-SCRAMBLER `lane52/integration` at `0fee2dd`) and the web pack's own edge, host and endpoint checks. The route plane came from an in-process stand-in, not the AntiFlock L0 agent |
| Not | An enrolled host, a production service, or a rule promoted to hold on real traffic |
| Load | 20 clients at 4 requests per second each, for the whole run |

## What it measured

| | Result |
| :--- | :--- |
| Install to edge, host and route all reporting | 1.3 s |
| Endpoint check | `POST /jump/trigger` changes state without a credential. Two routes that ask for one were cleared |
| Route fault to the receiver entering safe mode | 2.1 s |
| Requests during the switch to safe mode | 402 of 402 served, 20 after one retry when the proxy closed a kept-alive connection |
| Requests during the switch back | 401 of 401 served, 20 after one retry |
| All requests in the run | 3,054 of 3,054 served |
| Undo | Every file the pack touched is byte-identical to before install. `nginx -t` passed at every step |
| Chain, first observation to recovery (7 records) | PASS in the Python verifier and in the Node verifier |
| The same chain with one byte changed in the hold | FAIL: `Ed25519 signature does not verify` |
| Read adapter snapshots while the receiver ran | 139 |
| A new record to the first snapshot that held it | median 0.18 s, max 0.26 s (84 records, 250 ms refresh, one clock) |
| Records the read adapter returned | 89 of 89 pass `predator-verify blu4` |
| Read adapter after the receiver stopped | "Current status unknown · Last successful read at 12:22" |

The read adapter reports completeness as **unknown** for this run, and that is correct. The web pack's sensors write each observation as a record of its own instead of a chain, so nothing can show that no observation went missing. The adapter also reports every decision as "Current backend unconfirmed". The switch service acknowledged each switch, but no record yet confirms what is serving.

## The files

| File | What it is |
| :--- | :--- |
| `transcript/harness.log` | Everything the run printed: `scripts/blu4_lane52_acceptance.py --rehearsal` |
| `transcript/traffic.txt` | `jq` over the run's result: requests in each switch window |
| `transcript/read.txt`, `read-after.txt` | `jq -r -f transcript/overview.jq` over the last snapshot taken while the receiver ran, and the status line after it stopped |
| `transcript/latency.txt`, `read-verify.txt` | The read adapter's record-to-snapshot timing, and its predator-verify result |
| `transcript/verify-py.txt`, `verify-node.txt`, `verify-tampered.txt` | `predator-verify blu4` over the chain in Python and Node, and over the chain with one byte changed |
| `render_gif.py` | Rebuilds `blu4-suite.gif` from `transcript/` |

## Rerun it

The run needs a Linux machine you own, with root, NGINX and Node.js 24 or newer (for ML-DSA-65). It also needs checkouts of AETHER-PREDATOR-M, AETHER-SCRAMBLER (`lane52/integration`) and this repository.

```sh
# in AETHER-PREDATOR-M
BLU4_WEB_PACK_OWNED_HOST=<this host> python3 scripts/blu4_lane52_acceptance.py --rehearsal \
  --dir suite --scrambler <AETHER-SCRAMBLER> --predator <Predator>
# in a second terminal, as soon as suite/pack-state/status.json exists
python3 scripts/blu4_lane71_current_read.py --state suite/pack-state --scope read-scope.json \
  --predator <Predator> --out suite-read.json --seconds 120 --stop-wait 60
# then, in suite/chain
predator-verify blu4 --trust ../trust.json 0*.json
```

The read adapter (`scripts/blu4_lane71_current_read.py`) is in review in AETHER-PREDATOR-M.
