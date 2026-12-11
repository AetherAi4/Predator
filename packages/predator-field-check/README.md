# Field check

One HTML file that answers one question on site, with no network: **is this delivery genuine, and is it for this site?**

Put [`field-check.html`](field-check.html) on the removable media next to the delivery. Open it in a browser on the machine at the site. Give it three files:

| File | Where it comes from |
| --- | --- |
| the package (`atlas.delivery/v1`, a `.json`) | the delivery |
| the trust file (`policy.json`, `atlas.delivery-local-policy/v1`) | the site's trust folder, from the operator's own channel |
| the key (`atlas.pub`) | the same trust folder |

You can drop the trust folder as a whole. Files the check does not need are listed as not used.

The page says one of two things, in plain words:

- **Genuine, and for this site.** The package is signed by that key and unchanged since signing, it names the same site as the trust file, and neither has expired or been withdrawn. Then come the two commands that apply it: `atlas-delivery plan`, which shows the plan and changes nothing, and `atlas-delivery check … --approve-plan`, which applies only the plan you approved.
- **Do not apply this package**, with the reason and what to do about it. A refusal shows no apply command at all.

Either way, **Save arrival receipt** writes a small `atlas.delivery-arrival/v1` file. Carry it back to the operator. It is not signed. The operator checks it against the files that were sent:

```sh
predator-verify delivery package.json arrival.json --trust policy.json --trusted-key atlas.pub
```

The receipt has to match on every member, or it fails. The format, the rules, and what "Verified on arrival" means on the Deliver line are in [ATL4S field check and arrival receipt v1](../../docs/research/atl4s-field-arrival-v1.md).

Before relying on the page, check its SHA-256 against [`../SHA256SUMS.txt`](../SHA256SUMS.txt) and run the self-test under "Can I trust this page?".

## What it is

- The predator-verify browser core ([`../predator-verify-web/src/core.mjs`](../predator-verify-web/src/core.mjs)), which gives the same output as the Python and Node shells on every [field vector](../../tools/atl4s-field-vectors/), plus the page around it in [`src/`](src/).
- Ed25519 is the browser's own WebCrypto.
- **No network.** The Content-Security-Policy is `default-src 'none'`, with the file's own script and style allowed by hash only.
- Works from the keyboard alone and at 200% zoom.

## Evidence sheet

[`evidence-sheet.mjs`](evidence-sheet.mjs) prints one page per delivery for a third party: what was sent, the digests, who signed with which parameter set, each stage with its time, the retest result, and how to re-check it all with predator-verify. Every digest on it is read from the verifier's output. It prints no thresholds, key fingerprints or host names. The only names on it are the owner's own labels (a `predator.evidence-sheet-labels/v1` file; see [`test/fixtures/labels.json`](test/fixtures/labels.json)).

```sh
node packages/predator-field-check/evidence-sheet.mjs --package package.json --trust policy.json --key atlas.pub \
  --arrival arrival.json --retest result.json --labels labels.json --out sheet.html
```

`renderSheet()` and `sheetModel()` are plain functions, so a Deliver package page can call them with the same files.

## How it is checked

```sh
node packages/predator-field-check/build.mjs --check
node tools/atl4s-field-vectors/crosscheck.mjs --python python3
node packages/predator-field-check/test/browser.test.mjs --browsers chromium,firefox --python python3
node packages/predator-field-check/test/evidence-sheet.test.mjs --python python3
```

The browser tests need playwright 1.63.0 (as for [predator-verify-web](../predator-verify-web/README.md)). The sheet test reads the printed PDF back with `pdftotext` when it is installed. What each test proves, and what has been measured where, is in the format note.

## Build

```sh
node packages/predator-field-check/build.mjs           # writes field-check.html and its SHA256SUMS.txt line
node packages/predator-field-check/build.mjs --check   # rebuilds and fails on any byte difference
```

The page records the Predator commit it was built from, and arrival receipts name it.
