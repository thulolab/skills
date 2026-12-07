#!/usr/bin/env python3
import csv
import glob
import os
import sys

BUCKETS = ("own", "sdk", "system", "unassigned")
DEPTHS = ("read", "triaged", "placed")


def read_inventory(folder):
    wanted = {}
    for path in sorted(glob.glob(os.path.join(folder, "procedures-*.csv"))):
        executable = os.path.basename(path)[len("procedures-"):-len(".csv")]
        with open(path, newline="") as handle:
            rows = csv.DictReader(handle)
            wanted[executable] = {row["address"].strip().lower() for row in rows if row.get("address")}
    return wanted


def read_map(path):
    placed = {}
    with open(path, newline="") as handle:
        for row in csv.DictReader(handle):
            executable = row["executable"].strip()
            placed.setdefault(executable, {})[row["address"].strip().lower()] = row
    return placed


def report(executable, addresses, rows):
    counts = {bucket: 0 for bucket in BUCKETS}
    depths = {depth: 0 for depth in DEPTHS}
    confirmed = 0
    unknown_bucket = []
    for address in addresses & rows.keys():
        row = rows[address]
        bucket = row["bucket"].strip()
        if bucket not in counts:
            unknown_bucket.append(address)
            continue
        counts[bucket] += 1
        if bucket == "own":
            depth = (row.get("depth") or "placed").strip() or "placed"
            depths[depth if depth in depths else "placed"] += 1
        if row["label"].strip() in ("CONFIRMED", "TRACED"):
            confirmed += 1
    missing = sorted(addresses - rows.keys())
    extra = sorted(rows.keys() - addresses)
    total = len(addresses)
    placed = total - len(missing) - counts["unassigned"] - len(unknown_bucket)
    percent = 100.0 * placed / total if total else 0.0
    share = 100.0 * confirmed / total if total else 0.0
    print(f"{executable}: {placed}/{total} placed ({percent:.1f} percent), {share:.1f} percent by a confirmed route")
    print("  " + ", ".join(f"{bucket} {counts[bucket]}" for bucket in BUCKETS))
    own = counts["own"]
    read_share = 100.0 * depths["read"] / own if own else 0.0
    print(f"  own by depth: " + ", ".join(f"{depth} {depths[depth]}" for depth in DEPTHS) + f"; read coverage {read_share:.1f} percent")
    for label, items in (("no row", missing), ("row with no inventory address", extra), ("bucket not recognised", unknown_bucket)):
        if items:
            print(f"  {label}: {len(items)}, first {', '.join(items[:10])}")
    return not missing and not unknown_bucket and counts["unassigned"] == 0


def main():
    if len(sys.argv) != 3:
        print("usage: count_functions.py <inventory folder> <functions.csv>", file=sys.stderr)
        return 2
    wanted = read_inventory(sys.argv[1])
    if not wanted:
        print("no procedures-*.csv in the inventory folder", file=sys.stderr)
        return 2
    placed = read_map(sys.argv[2])
    complete = True
    for executable in sorted(wanted):
        if not report(executable, wanted[executable], placed.get(executable, {})):
            complete = False
    for executable in sorted(placed.keys() - wanted.keys()):
        print(f"{executable}: in the map but not in the inventory")
        complete = False
    return 0 if complete else 1


if __name__ == "__main__":
    sys.exit(main())
