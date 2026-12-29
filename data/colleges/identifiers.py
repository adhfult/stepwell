"""Match historical federal school IDs to a unique directory name, for links only."""
import collections
import hashlib
import json
import lzma
import pickletools
import struct
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).parent
DIGEST = "6fa2b311d8a30e059cba18a7b5b17e8aab7d16013d700f2754032e47718693a1"
COUNT = 48445


def entries(path):
    # Read only literal strings and a fixed-width integer block from this
    # pinned release. Never execute or deserialize pickle instructions.
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != DIGEST:
        raise ValueError("Expected the pinned rdatasets 0.2.10 wheel")
    with zipfile.ZipFile(path) as archive:
        data = lzma.decompress(archive.read("rdatasets/_data/causaldata/scorecard.pkl.compress"))
    memo, labels = {}, []
    last = None
    for i, (op, value, _) in enumerate(pickletools.genops(data)):
        if i == 96:
            assert op.name == "BYTEARRAY8" and len(value) == COUNT * 4 * 8
            ids = struct.unpack_from(f"<{COUNT}q", value, COUNT * 8)
            years = struct.unpack_from(f"<{COUNT}q", value, COUNT * 8 * 3)
        if op.name in ("SHORT_BINUNICODE", "BINUNICODE"):
            last = value
        elif op.name in ("BINGET", "LONG_BINGET"):
            last = memo[value]
        elif op.name == "MEMOIZE":
            memo[len(memo)] = last
            continue
        else:
            last = None
        if i >= 200 and last:
            labels.append(last)
            if len(labels) == COUNT * 2:
                break
    assert len(labels) == COUNT * 2 and max(years) == 2016
    return zip(ids, labels[:COUNT], labels[COUNT:], years)


def prepare(path):
    schools = json.loads((HERE / "us.json").read_text())
    counts = collections.Counter(name for name, _ in schools)
    names = collections.defaultdict(set)
    for uid, name, state, year in entries(path):
        if year == 2016 and counts[name] == 1:
            names[name].add((uid, state))
    index = {name: next(iter(values)) for name, values in names.items() if len(values) == 1}
    # UIUC used "at" and a hyphen in the earlier directory.
    index["University of Illinois Urbana-Champaign"] = (145637, "IL")
    for f in sorted((HERE.parent / "award-sites").glob("*.json")):
        for site in json.loads(f.read_text()):
            if site["kind"] == "college" and counts[site["name"]] == 1:
                index[site["name"]] = (site["unitid"], f.stem.upper())
    by_id = collections.Counter(uid for uid, _ in index.values())
    clean = {name: pair for name, pair in index.items() if by_id[pair[0]] == 1}
    (HERE / "identifiers.json").write_text(json.dumps(clean, sort_keys=True, ensure_ascii=False, indent=1) + "\n")
    print(len(clean), "distinct federal identifiers,", len(set(x[1] for x in clean.values())), "regions")


if __name__ == "__main__":
    prepare(sys.argv[1])
