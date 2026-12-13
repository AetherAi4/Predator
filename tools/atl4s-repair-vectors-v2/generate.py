#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Reference producer for the ATL4S software-patch repair v2 vector set.

docs/research/atl4s-software-patch-v2.md is the format (only what differs from v1); this file only
writes bytes that follow it.

    python tools/atl4s-repair-vectors-v2/generate.py          regenerate (cryptography 50+)
    python tools/atl4s-repair-vectors-v2/generate.py --check  verify files against manifest.json

The publisher keys come from fixed public seeds, so every trust file reproduces byte for byte.
ML-DSA signing is randomized, so regenerated packages have new bytes; the committed set and
manifest.json are the pin. Anyone can sign with these keys. Never enroll any key in this directory.

v1/ holds the v1 set's valid package and trust record, copied byte for byte and checked against the
v1 manifest, so a v2 trust record can be shown refusing a v1 package by default and accepting it
when it names v1. The v1 set itself (tools/atl4s-repair-vectors) does not change.

zlib-run/ is not generated here. It holds the result records, client receipts v2 and reviewer
records from one measured run of the ATL4S implementation (AETHER-ATLAS), signed by disposable site
keys whose private halves were discarded.

This producer is independent of the predator-verify shells and of the ATL4S implementation: it
encodes and signs with its own code so a shared bug cannot make a bad package look good.
"""
import argparse
import base64
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
V1_SET = HERE.parent / "atl4s-repair-vectors"
SCHEMA = "atlas.repair-package/v2"
SCHEMA_V1 = "atlas.repair-package/v1"
TRUST_SCHEMA = "atlas.repair-package-trust/v2"
CHECK_SCHEMA = "atlas.repair-check/v1"
CATALOG = "atlas.delivery-catalog/v1"
ISSUER = "fixture-atl4s-repair-publisher"
AUDIENCE = "fixture-receiving-site"
DAY = 86_400_000
ISSUED = 1_797_033_600_000           # 2026-12-12T00:00:00Z, the same instant as the v1 set
EXPIRES = ISSUED + 7 * DAY
AT = ISSUED + 3_600_000              # one hour in
COMMIT = "e3dc0a85b7032e98380dec011bc8f2c2ee0d8fca"
FINDING = "sha256:" + hashlib.sha256(b"fixture finding: madler/zlib#1303 at e3dc0a8").hexdigest()
ML87, ML65 = "ML-DSA-87", "ML-DSA-65"


def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def sha(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def fingerprint(schema, ders):
    h = hashlib.sha256((schema + "/key-pair\0").encode("ascii"))
    for der in ders:
        h.update(len(der).to_bytes(4, "big") + der)
    return "sha256:" + h.hexdigest()


def spki(key):
    from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

    return key.public_key().public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)


def v2_keys(label):
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA87PrivateKey

    def seed(alg):
        return hashlib.sha256(("atl4s-repair-v2 fixture seed/" + label + "/" + alg).encode()).digest()

    ed = Ed25519PrivateKey.from_private_bytes(seed("ed25519"))
    ml = MLDSA87PrivateKey.from_seed_bytes(seed("ml-dsa-87"))
    ders = [spki(ed), spki(ml)]
    return {"ed": ed, "ml": ml, "ders": ders, "fingerprint": fingerprint(SCHEMA, ders)}


def v1_keys(label):
    """The v1 set's publisher, from the v1 set's own public seeds."""
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey

    def seed(alg):
        return hashlib.sha256(("atl4s-repair-v1 fixture seed/" + label + "/" + alg).encode()).digest()

    ed = Ed25519PrivateKey.from_private_bytes(seed("ed25519"))
    ml = MLDSA65PrivateKey.from_seed_bytes(seed("ml-dsa-65"))
    ders = [spki(ed), spki(ml)]
    return {"ed": ed, "ml": ml, "ders": ders, "fingerprint": fingerprint(SCHEMA_V1, ders)}


def check_record():
    source = (HERE / "check" / "zlib-1303-check.c").read_bytes()
    flags = ["-O0", "-g", "-fsanitize=address,undefined", "-fno-omit-frame-pointer"]
    return {
        "schema": CHECK_SCHEMA, "id": "zlib-1303",
        "programs": {"gcc": "/usr/bin/gcc", "git": "/usr/bin/git", "make": "/usr/bin/make"},
        "path": "/usr/bin:/bin", "files": {"zlib-1303-check.c": sha(source)},
        "build": [["./configure", "--static"], ["make", "libz.a"],
                  ["gcc", *flags, "-I.", ".atlas-check/zlib-1303-check.c", "libz.a", "-o", ".atlas-check/check"]],
        "build_env": {"CC": "gcc", "CFLAGS": " ".join(flags)},
        "run": ["./.atlas-check/check", ".atlas-check/poc_1303.gz"],
        "run_env": {"ASAN_OPTIONS": "detect_leaks=0", "MALLOC_PERTURB_": "170"},
        "runs": 5, "step_timeout_seconds": 600,
    }


def statement(issuer_fingerprint, patch_bytes, check_digest, **over):
    s = {"schema": SCHEMA, "kind": "software-patch", "issuer": ISSUER,
         "issuer_key_fingerprint": issuer_fingerprint, "audience": AUDIENCE, "generation": 1,
         "issued_at_ms": ISSUED, "expires_at_ms": EXPIRES, "finding_digest": FINDING,
         "target": {"repository": "madler/zlib", "commit": COMMIT},
         "patch": {"digest": sha(patch_bytes), "size": len(patch_bytes), "files": ["gzlib.c"]},
         "check_digest": check_digest}
    s.update(over)
    return s


def sign(s, patch, signer, *, domain=SCHEMA, ml_signer=None, ml_name=ML87, drop_ml=False, ml_context=None):
    message = (domain + "\0").encode("ascii") + canonical(s)
    sigs = {"Ed25519": b64url(signer["ed"].sign(message))}
    if not drop_ml:
        context = (ml_context or domain).encode("ascii")
        sigs[ml_name] = b64url((ml_signer or signer)["ml"].sign(message, context))
    return canonical({"patch": b64url(patch), "signatures": sigs, "statement": s})


def trust(pair, *, accept_v1=None, ml_name=ML87, ml_der=None, fp=None, v1_fp=None):
    v1 = None
    if accept_v1 is not None:
        v1 = {"public_keys": {"Ed25519": b64url(accept_v1["ders"][0]), ML65: b64url(accept_v1["ders"][1])},
              "key_pair_fingerprint": v1_fp or accept_v1["fingerprint"]}
    return canonical({
        "schema": TRUST_SCHEMA, "issuer": ISSUER, "audience": AUDIENCE, "sequence": 1,
        "public_keys": {"Ed25519": b64url(pair["ders"][0]), ml_name: b64url(ml_der or pair["ders"][1])},
        "key_pair_fingerprint": fp or pair["fingerprint"], "accept_v1": v1})


def v1_copies():
    """The v1 valid package and trust record, byte for byte, checked against the v1 manifest."""
    pinned = json.loads((V1_SET / "manifest.json").read_text())["files"]
    out = {}
    for name in ("valid/package.json", "trust.json"):
        data = (V1_SET / name).read_bytes()
        if sha(data) != pinned[name]:
            raise SystemExit("v1 set does not match its manifest: " + name)
        out["v1/" + name.split("/")[-1]] = data
    return out


def build():
    publisher, stranger = v2_keys("publisher"), v2_keys("stranger")
    legacy = v1_keys("publisher")
    patch = (HERE / "zlib-1303-fix.patch").read_bytes()
    check = check_record()
    check_digest = sha(canonical(check))
    files = {"check/check.json": canonical(check)}
    files.update(v1_copies())
    if json.loads(files["v1/trust.json"])["key_pair_fingerprint"] != legacy["fingerprint"]:
        raise SystemExit("v1 seeds do not reproduce the v1 trust record")
    files["trust.json"] = trust(publisher)
    files["trust-accept-v1.json"] = trust(publisher, accept_v1=legacy)

    good = statement(publisher["fingerprint"], patch, check_digest)
    valid = sign(good, patch, publisher)
    files["valid/package.json"] = valid

    flipped = bytearray(patch)
    flipped[patch.index(b"+") + 1] ^= 0x01
    patch_tampered = json.loads(valid)
    patch_tampered["patch"] = b64url(bytes(flipped))
    stmt_tampered = json.loads(valid)
    stmt_tampered["statement"]["patch"]["files"] = ["gzlib.c", "gzwrite.c"]
    short_ml = json.loads(sign(good, patch, publisher, ml_signer=legacy, ml_name=ML65))
    short_ml["signatures"][ML87] = short_ml["signatures"].pop(ML65)
    refusals = {
        # v2 twins of every v1 refusal
        "patch-tampered": canonical(patch_tampered),
        "statement-tampered": canonical(stmt_tampered),
        "noncanonical": json.dumps(json.loads(valid), sort_keys=True, indent=1).encode("ascii"),
        "unknown-member": sign({**good, "note": "x"}, patch, publisher),
        "unsupported-kind": sign({**good, "kind": "configuration-repair"}, patch, publisher),
        "ml-dsa-from-another-key": sign(good, patch, publisher, ml_signer=stranger),
        "ml-dsa-missing": sign(good, patch, publisher, drop_ml=True),
        "ml-dsa-other-context": sign(good, patch, publisher, ml_context=CATALOG),
        "catalog-domain": sign(good, patch, publisher, domain=CATALOG),
        "issuer-key-not-trusted": sign(statement(stranger["fingerprint"], patch, check_digest), patch, stranger),
        "other-audience": sign({**good, "audience": "another-site"}, patch, publisher),
        "path-escapes": sign(statement(publisher["fingerprint"], patch, check_digest,
                                       patch={"digest": sha(patch), "size": len(patch), "files": ["../gzlib.c"]}),
                             patch, publisher),
        "files-unsorted": sign(statement(publisher["fingerprint"], patch, check_digest,
                                         patch={"digest": sha(patch), "size": len(patch),
                                                "files": ["gzwrite.c", "gzlib.c"]}), patch, publisher),
        "lifetime-over-thirty-days": sign({**good, "expires_at_ms": ISSUED + 31 * DAY}, patch, publisher),
        "expired": valid,
        "not-yet-valid": valid,
        # new in v2
        "ml-dsa-65-signature": sign(good, patch, publisher, ml_signer=legacy, ml_name=ML65),
        "ml-dsa-65-under-87-name": canonical(short_ml),
        "v1-domain": sign(good, patch, publisher, domain=SCHEMA_V1),
        "ml-dsa-87-v1-context": sign(good, patch, publisher, ml_context=SCHEMA_V1),
        "v1-pair-fingerprint": sign(statement(legacy["fingerprint"], patch, check_digest), patch, publisher),
        "v2-pair-under-v1-domain": sign(statement(fingerprint(SCHEMA_V1, publisher["ders"]), patch, check_digest),
                                        patch, publisher),
    }
    for name, data in refusals.items():
        files["refusals/" + name + "/package.json"] = data

    trust_refusals = {
        "ml-dsa-65-member": trust(publisher, ml_name=ML65),
        "v1-pair-as-v2": trust(publisher, ml_der=legacy["ders"][1], fp=fingerprint(SCHEMA, legacy["ders"])),
        "v1-domain-fingerprint": trust(publisher, fp=fingerprint(SCHEMA_V1, publisher["ders"])),
        "accept-v1-v2-domain": trust(publisher, accept_v1=legacy, v1_fp=fingerprint(SCHEMA, legacy["ders"])),
    }
    for name, data in trust_refusals.items():
        files["trust-refusals/" + name + "/trust.json"] = data
    return files


# (name, package, trust, at_ms, predator-verify reason substring, ATL4S code). package None means
# refusals/<name>/package.json; trust None means trust.json; at None means AT.
CASES = [
    ("valid", "valid/package.json", None, None, None, "VERIFIED"),
    ("valid-with-accept-v1", "valid/package.json", "trust-accept-v1.json", None, None, "VERIFIED"),
    ("patch-tampered", None, None, None, "patch bytes do not match the signed digest", "PATCH_DIGEST_MISMATCH"),
    ("statement-tampered", None, None, None, "Ed25519 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("noncanonical", None, None, None, "noncanonical JSON", "INVALID_REPAIR_PACKAGE"),
    ("unknown-member", None, None, None, "unexpected or missing statement members", "INVALID_REPAIR_PACKAGE"),
    ("unsupported-kind", None, None, None, "unsupported repair kind", "UNSUPPORTED_REPAIR_KIND"),
    ("ml-dsa-from-another-key", None, None, None, "ML-DSA-87 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("ml-dsa-missing", None, None, None, "signatures must be exactly Ed25519 and ML-DSA-87", "INVALID_REPAIR_PACKAGE"),
    ("ml-dsa-other-context", None, None, None, "ML-DSA-87 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("catalog-domain", None, None, None, "Ed25519 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("issuer-key-not-trusted", None, None, None, "issuer key fingerprint does not match", "INVALID_REPAIR_SIGNATURE"),
    ("other-audience", None, None, None, "audience does not match the trust record", "REPAIR_AUDIENCE_MISMATCH"),
    ("path-escapes", None, None, None, "invalid patch files", "INVALID_REPAIR_PACKAGE"),
    ("files-unsorted", None, None, None, "invalid patch files", "INVALID_REPAIR_PACKAGE"),
    ("lifetime-over-thirty-days", None, None, None, "invalid validity window", "INVALID_REPAIR_PACKAGE"),
    ("expired", None, None, EXPIRES, "expired before the given time", "REPAIR_EXPIRED"),
    ("not-yet-valid", None, None, ISSUED - 1, "not yet valid at the given time", "REPAIR_NOT_YET_VALID"),
    ("ml-dsa-65-signature", None, None, None, "signatures must be exactly Ed25519 and ML-DSA-87",
     "INVALID_REPAIR_PACKAGE"),
    ("ml-dsa-65-under-87-name", None, None, None, "invalid base64url or length for ML-DSA-87 signature",
     "INVALID_REPAIR_SIGNATURE"),
    ("v1-domain", None, None, None, "Ed25519 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("ml-dsa-87-v1-context", None, None, None, "ML-DSA-87 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("v1-pair-fingerprint", None, None, None, "issuer key fingerprint does not match", "INVALID_REPAIR_SIGNATURE"),
    ("v2-pair-under-v1-domain", None, None, None, "issuer key fingerprint does not match",
     "INVALID_REPAIR_SIGNATURE"),
    ("v1-package-refused-by-default", "v1/package.json", None, None,
     "trust file does not accept atlas.repair-package/v1", "REPAIR_VERSION_NOT_ACCEPTED"),
    ("v1-package-accepted-when-named", "v1/package.json", "trust-accept-v1.json", None, None, "VERIFIED"),
    ("v2-package-under-v1-trust", "valid/package.json", "v1/trust.json", None,
     "trust file does not accept atlas.repair-package/v2", "REPAIR_VERSION_NOT_ACCEPTED"),
    ("trust-ml-dsa-65-member", "valid/package.json", "trust-refusals/ml-dsa-65-member/trust.json", None,
     "trust file must be exactly an atlas.repair-package-trust/v2 record", "INVALID_REPAIR_TRUST"),
    ("trust-v1-pair-as-v2", "valid/package.json", "trust-refusals/v1-pair-as-v2/trust.json", None,
     "invalid base64url or length for ML-DSA-87 public key", "INVALID_REPAIR_TRUST"),
    ("trust-v1-domain-fingerprint", "valid/package.json", "trust-refusals/v1-domain-fingerprint/trust.json", None,
     "trust key-pair fingerprint mismatch", "INVALID_REPAIR_TRUST"),
    ("trust-accept-v1-v2-domain", "v1/package.json", "trust-refusals/accept-v1-v2-domain/trust.json", None,
     "trust accept_v1 key-pair fingerprint mismatch", "INVALID_REPAIR_TRUST"),
]


def cases():
    out = []
    for name, package, trust_file, at, reason, code in CASES:
        out.append({"name": name, "package": package or "refusals/" + name + "/package.json",
                    "trust": trust_file or "trust.json", "at_ms": at if at is not None else AT,
                    "verifier": {"exit": 0 if code == "VERIFIED" else 1, "reason": reason},
                    "atl4s": code})
    return canonical({"schema": "atlas.repair-package-vectors/v2", "contract": "docs/research/atl4s-software-patch-v2.md",
                      "cases": out})


PINNED_INPUTS = ["zlib-1303-fix.patch", "check/zlib-1303-check.c"]


def manifest(files):
    names = sorted(set(files) | set(PINNED_INPUTS)
                   | {str(p.relative_to(HERE)) for p in (HERE / "zlib-run").glob("*.json")})
    digests = {n: sha(files[n] if n in files else (HERE / n).read_bytes()) for n in names}
    return json.dumps({"schema": "atlas.repair-package-vectors-manifest/v2",
                       "contract": "docs/research/atl4s-software-patch-v2.md", "files": digests},
                      indent=2, sort_keys=True).encode("ascii") + b"\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="verify the committed files against manifest.json")
    parser.add_argument("--manifest-only", action="store_true",
                        help="rewrite manifest.json from the files on disk (after adding zlib-run/)")
    args = parser.parse_args()
    if args.check:
        pinned = json.loads((HERE / "manifest.json").read_text())["files"]
        bad = [n for n, d in pinned.items() if sha((HERE / n).read_bytes()) != d]
        print("manifest " + ("FAIL " + ", ".join(bad) if bad else "PASS " + str(len(pinned)) + " files"))
        return 1 if bad else 0
    if args.manifest_only:
        pinned = json.loads((HERE / "manifest.json").read_text())["files"]
        files = {n: (HERE / n).read_bytes() for n in pinned if not n.startswith("zlib-run/")}
        (HERE / "manifest.json").write_bytes(manifest(files))
        print("rewrote manifest.json")
        return 0
    files = build()
    files["cases.json"] = cases()
    for name, data in files.items():
        path = HERE / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    (HERE / "manifest.json").write_bytes(manifest(files))
    print("wrote " + str(len(files)) + " files and manifest.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
