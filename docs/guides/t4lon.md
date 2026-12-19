# T4LON · Open-source intelligence, maps and computer control

[Predator overview](../../README.md#t4lon) · [Recon](#recon) · [Map](#map) · [Red and blue](#red-and-blue) · [Control](#control)

<p align="center"><img src="../assets/t4lon-logo.jpg" width="260" alt="T4LON. A black and red claw above the word T4LON in white pixel letters, with the 4 in red."></p>

**What can a stranger on the internet learn about your systems?** T4LON helps you find out first. It is Predator’s open-source intelligence (OSINT) layer. It gathers what is already public about your own assets, shows where those assets sit on a map, and lets Predator work inside software for you, with your approval.

## Watch the demo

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
| Public names | Which public names are proven yours, which are not, and which point at something that no longer exists? |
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

## Map

The map is T4LON’s geospatial view. You declare your sites, such as an office, a data center or a cloud region, and how exact each location is. T4LON places every public name Recon proved is yours at the sites where its servers sit, with each site’s BLU4 sensor coverage in plain words, such as *Blind on 1 of 2 hosts*. Anything it can’t place is listed with the reason. No place name is turned into coordinates, and no address appears on the map. The map is in development.

## Red and blue

| | What T4LON gives it | What stays the same |
| --- | --- | --- |
| **[R4D](../../README.md#security-workflows) · red** | Recon’s evidence goes where R4D already looks: its scanner, each mission’s evidence and the exploration graph. An authorized engagement can start from what is really visible from outside, and every step traces back to that evidence. | Testing still needs the owner’s signed scope. T4LON adds evidence, not permission. |
| **[BLU4](../../README.md#defensive-swarm-and-watchdog) · blue** | T4LON is the outside counterpart of [AntiFlock](../../README.md#signed-route-observations--antiflock--blu4), which watches your routes from the inside. Recon shows BLU4’s blind spots, such as names with no sensor behind them, and changes you didn’t make. | Outside evidence never starts, raises or extends a BLU4 response. Your response policy decides that. |

The record formats are public in the [outside-view format note](../research/blu4-outside-view-v1.md).

## Control

F4CUS is T4LON’s control part, built on **System 1**. It works in software the way a person does: it reads the screen, takes a step and checks the result before going on. That lets Predator take on tasks in red missions, blue investigations and everyday work outside security. The aim is any software you can see on a screen. Today it runs in browsers in the private Gen4 research build.

- **OSINT investigations.** Give F4CUS a goal and it proposes one Recon task. You approve it once, and the host runs it. Any analysis it writes must cite the evidence it rests on. Tested with a stand-in model so far.
- **Everything else it can do,** its control modes and how its results were measured are in the [F4CUS guide](f4cus.md).

[Back to T4LON](../../README.md#t4lon) · [F4CUS guide](f4cus.md) · [All guides](../README.md#product-guides)
