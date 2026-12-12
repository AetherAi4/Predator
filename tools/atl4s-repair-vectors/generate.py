#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Reference producer for the ATL4S software-patch repair v1 vector set.

docs/research/atl4s-software-patch-v1.md is the format; this file only writes bytes that follow it.

    python tools/atl4s-repair-vectors/generate.py          regenerate (cryptography 50+)
    python tools/atl4s-repair-vectors/generate.py --check  verify files against manifest.json

The publisher keys come from fixed public seeds, so trust.json reproduces byte for byte. ML-DSA-65
signing is randomized, so regenerated packages have new bytes; the committed set and manifest.json
are the pin. Anyone can sign with these keys. Never enroll any key in this directory.

The patch is the public upstream fix for madler/zlib#1303 (b31d984), pinned to the study's commit
e3dc0a8. check/ holds an example atlas.repair-check/v1 record and the study's check source; its
program paths are a Linux host's, so the check digest is this example's and not portable.

zlib-run/ is not generated here. It holds the result records, client receipts v2 and reviewer
records from one measured run of the ATL4S implementation (AETHER-ATLAS) on 2026-12-12, signed by
disposable site keys whose private halves were discarded.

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
SCHEMA = "atlas.repair-package/v1"
TRUST_SCHEMA = "atlas.repair-package-trust/v1"
CHECK_SCHEMA = "atlas.repair-check/v1"
ISSUER = "fixture-atl4s-repair-publisher"
AUDIENCE = "fixture-receiving-site"
DAY = 86_400_000
ISSUED = 1_797_033_600_000           # 2026-12-12T00:00:00Z
EXPIRES = ISSUED + 7 * DAY
AT = ISSUED + 3_600_000              # one hour in
COMMIT = "e3dc0a85b7032e98380dec011bc8f2c2ee0d8fca"
FINDING = "sha256:" + hashlib.sha256(b"fixture finding: madler/zlib#1303 at e3dc0a8").hexdigest()


def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def sha(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def keys(label):
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PrivateKey
    from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

    def seed(alg):
        return hashlib.sha256(("atl4s-repair-v1 fixture seed/" + label + "/" + alg).encode()).digest()

    ed = Ed25519PrivateKey.from_private_bytes(seed("ed25519"))
    ml = MLDSA65PrivateKey.from_seed_bytes(seed("ml-dsa-65"))
    ders = [k.public_key().public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo) for k in (ed, ml)]
    h = hashlib.sha256((SCHEMA + "/key-pair\0").encode("ascii"))
    for der in ders:
        h.update(len(der).to_bytes(4, "big") + der)
    return {"ed": ed, "ml": ml, "ders": ders, "fingerprint": "sha256:" + h.hexdigest()}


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


def statement(publisher, patch_bytes, check_digest, **over):
    s = {"schema": SCHEMA, "kind": "software-patch", "issuer": ISSUER,
         "issuer_key_fingerprint": publisher["fingerprint"], "audience": AUDIENCE, "generation": 1,
         "issued_at_ms": ISSUED, "expires_at_ms": EXPIRES, "finding_digest": FINDING,
         "target": {"repository": "madler/zlib", "commit": COMMIT},
         "patch": {"digest": sha(patch_bytes), "size": len(patch_bytes), "files": ["gzlib.c"]},
         "check_digest": check_digest}
    s.update(over)
    return s


def sign(s, patch, signer, *, domain=SCHEMA, ml_signer=None, drop_ml=False, ml_context=None):
    message = (domain + "\0").encode("ascii") + canonical(s)
    sigs = {"Ed25519": b64url(signer["ed"].sign(message))}
    if not drop_ml:
        context = (ml_context or domain).encode("ascii")
        sigs["ML-DSA-65"] = b64url((ml_signer or signer)["ml"].sign(message, context))
    return canonical({"patch": b64url(patch), "signatures": sigs, "statement": s})


def build():
    publisher, stranger = keys("publisher"), keys("stranger")
    patch = (HERE / "zlib-1303-fix.patch").read_bytes()
    check = check_record()
    check_digest = sha(canonical(check))
    files = {"check/check.json": canonical(check)}
    files["trust.json"] = canonical({
        "schema": TRUST_SCHEMA, "issuer": ISSUER, "audience": AUDIENCE, "sequence": 1,
        "public_keys": {"Ed25519": b64url(publisher["ders"][0]), "ML-DSA-65": b64url(publisher["ders"][1])},
        "key_pair_fingerprint": publisher["fingerprint"]})
    good = statement(publisher, patch, check_digest)
    valid = sign(good, patch, publisher)
    files["valid/package.json"] = valid

    flipped = bytearray(patch)
    flipped[patch.index(b"+") + 1] ^= 0x01
    patch_tampered = json.loads(valid)
    patch_tampered["patch"] = b64url(bytes(flipped))
    stmt_tampered = json.loads(valid)
    stmt_tampered["statement"]["patch"]["files"] = ["gzlib.c", "gzwrite.c"]
    refusals = {
        "patch-tampered": canonical(patch_tampered),
        "statement-tampered": canonical(stmt_tampered),
        "noncanonical": json.dumps(json.loads(valid), sort_keys=True, indent=1).encode("ascii"),
        "unknown-member": sign({**good, "note": "x"}, patch, publisher),
        "unsupported-kind": sign({**good, "kind": "configuration-repair"}, patch, publisher),
        "ml-dsa-from-another-key": sign(good, patch, publisher, ml_signer=stranger),
        "ml-dsa-missing": sign(good, patch, publisher, drop_ml=True),
        "ml-dsa-other-context": sign(good, patch, publisher, ml_context="atlas.delivery-catalog/v1"),
        "catalog-domain": sign(good, patch, publisher, domain="atlas.delivery-catalog/v1"),
        "issuer-key-not-trusted": sign(statement(stranger, patch, check_digest), patch, stranger),
        "other-audience": sign({**good, "audience": "another-site"}, patch, publisher),
        "path-escapes": sign(statement(publisher, patch, check_digest,
                                       patch={"digest": sha(patch), "size": len(patch), "files": ["../gzlib.c"]}),
                             patch, publisher),
        "files-unsorted": sign(statement(publisher, patch, check_digest,
                                         patch={"digest": sha(patch), "size": len(patch),
                                                "files": ["gzwrite.c", "gzlib.c"]}), patch, publisher),
        "lifetime-over-thirty-days": sign({**good, "expires_at_ms": ISSUED + 31 * DAY}, patch, publisher),
        "expired": valid,
        "not-yet-valid": valid,
    }
    for name, data in refusals.items():
        files["refusals/" + name + "/package.json"] = data
    return files


# The refusal each verifier gives. "code" is the ATL4S implementation's; "reason" a substring of
# predator-verify's message. at_ms overrides the default verification time.
CASES = [
    ("valid", "valid/package.json", None, None, "VERIFIED"),
    ("patch-tampered", None, None, "patch bytes do not match the signed digest", "PATCH_DIGEST_MISMATCH"),
    ("statement-tampered", None, None, "Ed25519 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("noncanonical", None, None, "noncanonical JSON", "INVALID_REPAIR_PACKAGE"),
    ("unknown-member", None, None, "unexpected or missing statement members", "INVALID_REPAIR_PACKAGE"),
    ("unsupported-kind", None, None, "unsupported repair kind", "UNSUPPORTED_REPAIR_KIND"),
    ("ml-dsa-from-another-key", None, None, "ML-DSA-65 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("ml-dsa-missing", None, None, "signatures must be exactly Ed25519 and ML-DSA-65", "INVALID_REPAIR_PACKAGE"),
    ("ml-dsa-other-context", None, None, "ML-DSA-65 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("catalog-domain", None, None, "Ed25519 signature does not verify", "INVALID_REPAIR_SIGNATURE"),
    ("issuer-key-not-trusted", None, None, "issuer key fingerprint does not match", "INVALID_REPAIR_SIGNATURE"),
    ("other-audience", None, None, "audience does not match the trust record", "REPAIR_AUDIENCE_MISMATCH"),
    ("path-escapes", None, None, "invalid patch files", "INVALID_REPAIR_PACKAGE"),
    ("files-unsorted", None, None, "invalid patch files", "INVALID_REPAIR_PACKAGE"),
    ("lifetime-over-thirty-days", None, None, "invalid validity window", "INVALID_REPAIR_PACKAGE"),
    ("expired", None, EXPIRES, "expired before the given time", "REPAIR_EXPIRED"),
    ("not-yet-valid", None, ISSUED - 1, "not yet valid at the given time", "REPAIR_NOT_YET_VALID"),
]


def cases():
    out = []
    for name, path, at, reason, code in CASES:
        out.append({"name": name, "package": path or "refusals/" + name + "/package.json",
                    "at_ms": at if at is not None else AT,
                    "verifier": {"exit": 0 if code == "VERIFIED" else 1, "reason": reason},
                    "atl4s": code})
    return canonical({"schema": "atlas.repair-package-vectors/v1", "contract": "docs/research/atl4s-software-patch-v1.md",
                      "cases": out})


PINNED_INPUTS = ["zlib-1303-fix.patch", "check/zlib-1303-check.c"]


def manifest(files):
    names = sorted(set(files) | set(PINNED_INPUTS)
                   | {str(p.relative_to(HERE)) for p in (HERE / "zlib-run").glob("*.json")})
    digests = {n: sha(files[n] if n in files else (HERE / n).read_bytes()) for n in names}
    return json.dumps({"schema": "atlas.repair-package-vectors-manifest/v1",
                       "contract": "docs/research/atl4s-software-patch-v1.md", "files": digests},
                      indent=2, sort_keys=True).encode("ascii") + b"\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="verify the committed files against manifest.json")
    args = parser.parse_args()
    if args.check:
        pinned = json.loads((HERE / "manifest.json").read_text())["files"]
        bad = [n for n, d in pinned.items() if sha((HERE / n).read_bytes()) != d]
        print("manifest " + ("FAIL " + ", ".join(bad) if bad else "PASS " + str(len(pinned)) + " files"))
        return 1 if bad else 0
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
