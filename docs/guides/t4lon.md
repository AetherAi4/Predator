# T4LON · Open-source intelligence, maps and computer control

[Predator overview](../../README.md#t4lon) · [Recon](#recon) · [DNS layer](#the-dns-layer) · [Map](#map) · [Red · R4D](#red) · [Blue · BLU4](#blue) · [Control](#control)

<p align="center"><img src="../assets/t4lon-logo.jpg" width="260" alt="T4LON. A black and red claw above the word T4LON in white pixel letters, with the 4 in red."></p>

**What can a stranger on the internet learn about your systems?** T4LON helps you find out first. It is Predator’s open-source intelligence (OSINT) layer. It gathers what is already public about your own assets, shows where those assets sit on a map, and lets Predator work inside software for you, with your approval.

## Watch the demo

A second demo, [the DNS layer feeding R4D](#red), is further down.

<p align="center">
  <a href="../media/t4lon/t4lon-demo.mp4"><img src="../media/t4lon/t4lon-demo.gif" width="960" alt="T4LON runs Recon on a synthetic domain and maps its names and servers at an office in Lakewood Ranch, Florida and the DigitalOcean NYC1 region. F4CUS then finds the server no sensor watches, flags a dangling DNS name and files a fix that Predator Verify checks."></a><br>
  <sub>Scripted local demo · Synthetic names, hosts and findings · Map view in development · <a href="../media/t4lon/t4lon-demo.mp4">Watch with playback controls (57 seconds)</a></sub>
</p>

| Time | What to watch |
| --- | --- |
| 0:01 | You give F4CUS a goal: show what anyone outside can see about `aether-demo.test`, on the map. |
| 0:04 | F4CUS proposes one Recon run. You approve it once. |
| 0:05 | Recon replays its signed record at 10×: nine checks, 37 requests, none outside the signed scope. |
| 0:13 | F4CUS opens the DigitalOcean NYC1 site. All three servers are watched. `api-1` reports nginx 1.24.0, a version with a known flaw. |
| 0:19 | It flies to the office in Lakewood Ranch. One of its two servers has no sensor. The DNS layer flags `legacy-cdn`, an alias to a name that no longer exists, and the mail records show DMARC set to `none`. |
| 0:26 | You ask F4CUS to find the name nobody is watching and file a fix with the evidence. |
| 0:30 | It turns on the coverage layer, filters to the blind server and flies to `files-1`. |
| 0:35 | It opens the signed evidence. You add a request to check DNS too, and it adds `legacy-cdn`. |
| 0:40 | It drafts ticket SEC-118 with both signed items. |
| 0:45 | Predator Verify checks the two items and passes them. F4CUS saves the ticket to case T4-007, 18.4 seconds after you asked. |
| 0:50 | The summary: nine checks, two sites, one blind spot, one dangling alias and 16 steps. |

The demo is one page drawn frame by frame from a script in headless Chromium. Every name, server and finding in it is synthetic, under the reserved `aether-demo.test` domain. The two places are real and public, shown at neighborhood precision (Lakewood Ranch, FL) and region precision (DigitalOcean NYC1). Recon’s 10× replay and the task timers are the script’s own clock. The map view previews work in development.

## Three parts

| Part | In plain words | Where it stands |
| --- | --- | --- |
| **Recon** · OSINT | Looks at your domains, mail, certificates, public code and web servers the way an outsider would, and keeps what it finds as signed evidence | Built and tested on test data in the private Gen4 build. First runs on real servers are next. |
| **Map** · Geospatial | Places everything Recon proves is yours on a map of your sites, with each site’s sensor coverage | In development |
| **Control** · F4CUS | Operates software the way a person does, checks each result and stops the moment you take over | Private Studio prototype. [Results](f4cus.md#how-the-results-were-measured) |

## Recon

OSINT is information anyone can find in public: the names your domains use, the certificates on them, your mail settings, your public code and what your web servers say about themselves. Attackers start there. Recon looks first, but only at assets your signed scope proves are yours, and it keeps every look as signed evidence that can be replayed offline.

| What Recon checks | The question it answers |
| --- | --- |
| Public names | Which public names are proven yours, which are not, and which point at something that no longer exists? The [DNS layer](#the-dns-layer) explains how. |
| Unwatched names | Which of your names lead to a server that BLU4 isn’t fully watching? |
| Outside changes | What changed since the last look that you may not have made? |
| Keys in public code | Are any of your live keys in your public repositories or their forks? |
| Mail records | What do your domains publish for SPF, DMARC and DKIM, the settings that help stop others sending mail as you? |
| Certificates | Who issued the certificates on your names, and when do they run out? |
| Leaks in public code | Do your public repositories hold secret-shaped tokens, internal names or private addresses? |
| Web servers | What do your own servers say about their software, and which of 35 common admin pages answer? |
| Known flaws | Do the software versions your servers report fall inside a published advisory’s affected range? |

**What Recon won’t do**

- **Look at people.** It keeps nothing about anyone, and it never guesses names.
- **Touch anyone else’s systems.** Only the web-server check sends anything. It talks only to servers your scope names, one request a second, and stops the moment you set its stop switch.
- **Score you.** It reports counts and states, so you see exactly what was found.
- **Act on its own.** A model can suggest the next investigation. You approve it, and the model never picks a target.

## The DNS layer

DNS is the internet’s phone book. Every name you publish is a listing that gives the address a computer should call (an `A` or `AAAA` record) or forwards to another name (a `CNAME`, an alias). Mail settings live there too, as text records. Anyone can read all of it, and attackers usually start there.

**Where the names come from.** T4LON uses two public sources and nothing else: the certificate-transparency logs, which record the certificates issued for your domains, and one recursive resolver you choose. It never guesses a name, and it looks a name up only when your signed scope covers it.

**Three questions per name.** For each name it asks for the alias, the IPv4 addresses and the IPv6 addresses, then sorts the answer.

| State | When |
| --- | --- |
| **Proven** | The name is under one of your domains, it resolves, every alias stays under your domains and every address is inside your signed ranges. |
| **Not proven** | The name is under your domains, but it resolves elsewhere, forwards outside your domains or doesn’t resolve. Nothing contacts it. |
| **Not yours** | The name appears in a certificate but isn’t under your domains. It’s counted and dropped before anything is recorded, so a lookalike never reaches a report. |

**Dangling aliases.** When one of your names forwards outside your domains, T4LON records a takeover indicator. If the name it forwards to no longer exists, whoever registers that name could answer as yours. T4LON never claims the name to check. Confirming it takes a fresh look, proof from the provider that the name is unclaimed, and your review of the fix.

**Mail records.** For each of your domains T4LON keeps only the SPF and DMARC records, which say who may send mail as you and what receivers should do with mail that fails. It reports SPF’s final `all` rule and the DMARC policy. It checks DKIM only for the selectors you list, and keeps whether a key is there, its type and a short digest, never the key. Any mailbox address in a record is replaced by a short digest, so nothing about people is kept.

**Certificates and changes.** Each name also shows who issued its newest certificate and when it ends. Comparing two looks shows what changed: names added or removed, a name that stopped being proven, and mail records or certificates that changed.

**Recorded once.** Every answer is recorded once and replays byte for byte with the network blocked. A source that fails or is cut short marks the run incomplete, and an incomplete run never reads as “nothing found”.

The phone book from the [DNS and R4D demo](#red), all synthetic:

| Listing | Kind | Points to | State |
| --- | --- | --- | --- |
| `www.aether-demo.test` | address | `203.0.113.10` (NYC1) | Proven |
| `app.aether-demo.test` | address | `203.0.113.11` (NYC1) | Proven |
| `api.aether-demo.test` | address | `203.0.113.21` (NYC1) | Proven |
| `docs.aether-demo.test` | alias | `www`, then `203.0.113.10` (NYC1) | Proven, since the alias stays inside your domains |
| `mail.aether-demo.test` | address | `198.51.100.5` (HQ) | Proven |
| `files.aether-demo.test` | address | `198.51.100.6` (HQ) | Proven |
| `status.aether-demo.test` | address | `203.0.113.13` (NYC1) | Proven, and new since the last accepted look |
| `promo.aether-demo.test` | address | `192.0.2.44` | Not proven: outside the signed ranges, and new |
| `legacy-cdn.aether-demo.test` | alias | `aether-demo.cdn-old.example`, which no longer exists | Dangling alias |
| `aether-demo.test` | mail records | SPF `-all`, DMARC `none` (was `quarantine`), DKIM present | Mail changed |

The signed ranges in the example are `203.0.113.0/24` (NYC1) and `198.51.100.0/28` (HQ). Every address comes from the documentation ranges, which no real host uses.

## Map

The map is T4LON’s geospatial view. You declare your sites, such as an office, a data center or a cloud region, and how exact each location is. T4LON places every public name Recon proved is yours at the sites where its servers sit, with each site’s BLU4 sensor coverage in plain words, such as *Blind on 1 of 2 hosts*. Anything it can’t place is listed with the reason. No place name is turned into coordinates, and no address appears on the map. The map is in development.

<a id="red"></a><a id="red-and-blue"></a>

## Red · How T4LON feeds R4D

Attackers start with what is public, and so does [R4D](../../README.md#security-workflows). T4LON’s evidence opens an authorized engagement. It adds evidence, not permission: testing still needs the owner’s signed scope.

<p align="center">
  <a href="../media/t4lon/t4lon-dns-r4d.mp4"><img src="../media/t4lon/t4lon-dns-r4d.gif" width="960" alt="T4LON reads the DNS phone book for a synthetic domain: seven names are proven, one alias dangles, one name answers from outside the signed ranges and the mail policy weakened. The evidence goes to R4D engagement ENG-07, which matches each change to attack chains, leaves the out-of-scope name alone and drafts a verified finding for the dangling alias."></a><br>
  <sub>Scripted local demo · Synthetic names, addresses and findings · Screens drawn for the demo · <a href="../media/t4lon/t4lon-dns-r4d.mp4">Watch with playback controls (45 seconds)</a></sub>
</p>

| Time | What to watch |
| --- | --- |
| 0:01 | T4LON reads nine names for `aether-demo.test` from the certificate log and drops two lookalikes. |
| 0:03 | It looks each name up once through one resolver: 30 questions, no names guessed, no hosts contacted. |
| 0:06 | `status` is new since the last accepted look. `promo` answers from outside the signed ranges. |
| 0:08 | `legacy-cdn` forwards to a name that no longer exists: a dangling alias. |
| 0:09 | The mail records changed: DMARC went from `quarantine` to `none`. |
| 0:12 | T4LON seals two signed bundles, one for names and one for mail. |
| 0:14 | You admit them to R4D engagement ENG-07 with one approval. |
| 0:18 | R4D’s scanner compares them with the accepted look and finds four changes. |
| 0:20 | The exploration graph matches each change to attack chains in R4D’s library. |
| 0:25 | A model pinned to the DNS takeover chain reads the evidence, writes the lead and lists what would confirm it. |
| 0:30 | `promo` is outside the signed scope, so no step runs against it. |
| 0:32 | R4D drafts finding R4D-F-031 and traces it back to the certificate log and the resolver’s answer. |
| 0:36 | Predator Verify checks both signed items and passes them. |
| 0:38 | The summary: nine names, four changes, five attack chains, one lead traced and one name left alone. |

<p align="center"><img src="../assets/t4lon-r4d-path.svg" width="960" alt="From T4LON to R4D in five steps. 1, Seal: what T4LON saw, as signed evidence. 2, Admit: into an authorized R4D engagement, with your approval. 3, Match: each change leads to attack chains. 4, Test: only inside your signed scope. 5, Trace: every finding back to the outside fact."></p>

**The path, step by step**

1. **Seal it.** T4LON writes each look as signed evidence, one bundle per feature.
2. **Check it.** Anyone can check its signature.
3. **Admit it.** You add the bundle to an engagement’s evidence with one command, under your authorization. The first time, you also mark the look you accept as the baseline.
4. **Match it.** R4D’s scanner compares the bundle with the accepted look, item by item, and gives each difference one of thirteen kinds (below). A bundle that is incomplete, stale or taken under a different scope gets “cannot tell”, never “matches”. Most kinds lead to the attack chains in R4D’s library that use them.
5. **Test inside your scope.** A model pinned to a chain reads the result with the tools it already has. Outside text reaches it only as quoted data, never as an instruction. A step that touches a host runs only inside your signed scope, as a preregistered step you approve. A model never picks a file, a target or a scope.
6. **Trace it.** The exploration graph draws every item as a fact, marked verified when the bundle was taken under the engagement’s own scope, so each finding traces back to what was visible from outside.

**The thirteen kinds of change**

| Kind | What changed |
| --- | --- |
| `name-added`, `name-removed` | A proven name appeared or disappeared. |
| `unproven-name` | A name under your domains isn’t proven yours. |
| `takeover-indicator` | One of your names forwards outside your domains. |
| `mail-changed` | Your SPF, DMARC or DKIM records changed. |
| `cert-changed` | A certificate changed, came from an unexpected issuer or is close to its end. |
| `exposure-open` | A proven name has thin or no sensor coverage. It leads to no attack chain; it’s BLU4’s to close. |
| `key-found` | One of your live keys is in public code. |
| `leak-found` | Your public code holds a secret-shaped token, an internal name or a private address. |
| `fingerprint-changed` | One of your admitted hosts says something new about itself. |
| `directory-answers` | A fixed admin path answers. |
| `flaw-in-range` | A reported version falls inside a published advisory’s range. |
| `service-changed` | What a public scanner lists on one of your addresses changed. It leads to no attack chain yet. |

Built and tested on synthetic data in the private Gen4 build. No live engagement has used T4LON evidence yet.

<a id="blue"></a>

## Blue · BLU4

T4LON is the outside counterpart of [AntiFlock](../../README.md#signed-route-observations--antiflock--blu4), which watches your routes from the inside. Recon shows [BLU4](../../README.md#defensive-swarm-and-watchdog) its blind spots, such as names with no sensor behind them, and outside changes you didn’t make. Outside evidence never starts, raises or extends a BLU4 response. Your response policy decides that.

The record formats are public in the [outside-view format note](../research/blu4-outside-view-v1.md).

## Control

F4CUS is T4LON’s control part, built on **System 1**. It works in software the way a person does: it reads the screen, takes a step and checks the result before going on. That lets Predator take on tasks in red missions, blue investigations and everyday work outside security. The aim is any software you can see on a screen. Today it runs in browsers in the private Gen4 research build.

- **OSINT investigations.** Give F4CUS a goal and it proposes one Recon task. You approve it once, and the host runs it. Any analysis it writes must cite the evidence it rests on. Tested with a stand-in model so far.
- **Everything else it can do,** its control modes and how its results were measured are in the [F4CUS guide](f4cus.md).

[Back to T4LON](../../README.md#t4lon) · [F4CUS guide](f4cus.md) · [All guides](../README.md#product-guides)
