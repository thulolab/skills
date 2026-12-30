from pathlib import Path

LIMIT = 19999


def chunks(rows, header=b"", limit=LIMIT):
    block = header
    for row in rows:
        if len(header) + len(row) > limit:
            raise ValueError(f"One row with its header exceeds {limit} bytes")
        if len(block) + len(row) > limit:
            yield block
            block = header
        block += row
    yield block


def numbered(path, count):
    return [path.with_name(f"{path.stem}.{i:03}-of-{count:03}{path.suffix}") for i in range(1, count + 1)]


def files(path):
    found = sorted(path.parent.glob(f"{path.stem}.*-of-*{path.suffix}"))
    if found and (path.exists() or found != numbered(path, len(found))):
        raise ValueError(f"{path}: mixed, missing or misnumbered parts")
    return found or ([path] if path.exists() else [])


def read(path):
    paths = files(path)
    if not paths:
        raise FileNotFoundError(path)
    return "".join(p.read_text(encoding="utf-8") for p in paths)


def write(path, blocks):
    old = files(path)
    blocks = list(blocks)
    if not blocks or any(len(block) > LIMIT for block in blocks):
        raise ValueError(f"{path}: invalid part sizes")
    targets = [path] if len(blocks) == 1 else numbered(path, len(blocks))
    path.parent.mkdir(parents=True, exist_ok=True)
    for dest, block in zip(targets, blocks):
        dest.write_bytes(block)
    for obsolete in set(old) - set(targets):
        obsolete.unlink()
    return targets


def write_lines(path, text):
    return write(path, chunks(text.encode("utf-8").splitlines(keepends=True)))


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    for path in [*root.glob("ledger/*/*.jsonl"), *root.glob("review/*.jsonl")]:
        if path.stat().st_size > LIMIT:
            if "-of-" in path.stem:
                raise ValueError(f"{path}: reassemble the complete series before splitting")
            write_lines(path, path.read_text(encoding="utf-8"))
