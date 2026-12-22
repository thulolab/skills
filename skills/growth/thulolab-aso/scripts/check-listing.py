#!/usr/bin/env python3
import argparse
import csv
import datetime
import json
import pathlib
import re
import sys
import unicodedata


def fold(word):
    plain = unicodedata.normalize("NFKD", word.casefold())
    return "".join(c for c in plain if not unicodedata.combining(c))


def stem(word):
    word = fold(word)
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def words(text):
    return [w for w in re.findall(r"\w+", text, re.UNICODE) if len(w) > 1]


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8")), None
    except (OSError, ValueError) as error:
        return {}, f"{path}: cannot read it: {error}"


def newest_version(root):
    def key(path):
        return [int(p) if p.isdigit() else 0 for p in path.name.split(".")]

    folders = [p for p in (root / "version").glob("*") if p.is_dir()]
    return max(folders, key=key) if folders else None


def read_evidence(path):
    rows = {}
    with open(path, encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            rows[(row.get("locale", "").strip(), stem(row.get("word", "").strip()))] = row
    return rows


def check_evidence(locale, listed, evidence, today, max_age):
    problems = []
    for word in sorted(listed):
        row = evidence.get((locale, word))
        if not row or not (row.get("source") or "").strip():
            problems.append(f'{locale}: "{word}" has no evidence row with a source')
            continue
        if row["source"].strip() in ("brand", "filler"):
            continue
        try:
            age = (today - datetime.date.fromisoformat((row.get("date") or "").strip())).days
        except ValueError:
            problems.append(f'{locale}: "{word}" has no evidence date (YYYY-MM-DD)')
            continue
        if age > max_age:
            problems.append(f'{locale}: "{word}" was last measured {age} days ago, the limit is {max_age}')
    return problems


def check_locale(locale, info, version, allowed):
    problems = []
    name, subtitle, keywords = info.get("name", ""), info.get("subtitle", ""), version.get("keywords", "")
    for field, value, limit in (("name", name, 30), ("subtitle", subtitle, 30), ("keywords", keywords, 100)):
        if not value:
            problems.append(f"{locale}: {field} is empty")
        elif len(value) > limit:
            problems.append(f"{locale}: {field} is {len(value)} characters, the limit is {limit}")
    if re.search(r",\s|\s,", keywords):
        problems.append(f"{locale}: keywords has a space beside a comma, which wastes a character")
    if any(not term.strip() for term in keywords.split(",")) and keywords:
        problems.append(f"{locale}: keywords has an empty term")
    size = len(keywords.encode("utf-8"))
    if keywords and size < 95 and "underfilled" not in allowed:
        problems.append(f"{locale}: keywords uses {size} of 100 bytes, the floor is 95")
    seen = {}
    for field, value in (("name", name), ("subtitle", subtitle), ("keywords", keywords)):
        for word in words(value):
            key = stem(word)
            if key in seen and key not in allowed:
                problems.append(f'{locale}: "{word}" in {field} repeats "{seen[key][1]}" in {seen[key][0]}')
            seen.setdefault(key, (field, word))
    return problems, set(seen)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("metadata", type=pathlib.Path)
    parser.add_argument("--version")
    parser.add_argument("--evidence")
    parser.add_argument("--max-age", type=int, default=60)
    parser.add_argument("--exceptions", type=pathlib.Path)
    args = parser.parse_args()

    folder = args.metadata / "version" / args.version if args.version else newest_version(args.metadata)
    if folder is None or not folder.is_dir():
        sys.exit(f"{args.metadata}: no version folder to check")
    info_files = {p.stem: p for p in (args.metadata / "app-info").glob("*.json")}
    version_files = {p.stem: p for p in folder.glob("*.json")}
    locales = sorted(set(info_files) | set(version_files))
    if not locales:
        sys.exit(f"{folder}: 0 locales found, so nothing was checked")

    problems = []
    exceptions = {}
    if args.exceptions:
        exceptions, error = load(args.exceptions)
        if error:
            sys.exit(error)
        for locale, entries in exceptions.items():
            problems += [f"{locale}: exception {key} has no reason" for key, reason in entries.items() if not reason]
    evidence = read_evidence(args.evidence) if args.evidence else None

    for locale in locales:
        if locale not in info_files or locale not in version_files:
            missing = "app-info" if locale not in info_files else folder.name
            problems.append(f"{locale}: no file in {missing}")
            continue
        info, info_error = load(info_files[locale])
        version, version_error = load(version_files[locale])
        if info_error or version_error:
            problems += [e for e in (info_error, version_error) if e]
            continue
        found, listed = check_locale(locale, info, version, {stem(k) if k != "underfilled" else k for k in exceptions.get(locale, {})})
        problems += found
        if evidence is not None:
            problems += check_evidence(locale, listed, evidence, datetime.date.today(), args.max_age)

    if problems:
        print("\n".join(problems), file=sys.stderr)
        print(f"\n{len(problems)} problem(s) in {len(locales)} locales, version {folder.name}", file=sys.stderr)
        sys.exit(1)
    scope = "with evidence" if evidence is not None else "without --evidence, so demand was not checked"
    print(f"listing ok: {len(locales)} locales, version {folder.name}, {scope}")


if __name__ == "__main__":
    main()
