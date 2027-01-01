import csv
import datetime as dt
import io
import json
import re
import sys
from fractions import Fraction
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent / "kernel/runtime")]

import _dafny

MAX_ROWS = 50000
UNREADABLE = (OSError, UnicodeError, csv.Error, json.JSONDecodeError, RecursionError)


class Malformed(Exception):
    pass


class Exact(str):
    pass


def need(held, message):
    if not held:
        raise Malformed(message)


def ordinal(text):
    need(isinstance(text, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text), f"{text!r} is not a YYYY-MM-DD date")
    try:
        return dt.date.fromisoformat(text).toordinal()
    except ValueError as error:
        raise Malformed(f"{text}: {error}") from None


def fraction(value, what):
    text = value if isinstance(value, Exact) else str(value) if type(value) is int else ""
    need(re.fullmatch(r"-?[0-9]{1,9}(\.[0-9]{1,30})?", text), f"{what} must be a plain number")
    return Fraction(text)


def sealed(text):
    return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, text))


def listed(items):
    return _dafny.SeqWithoutIsStrInference(items)


def csv_rows(path):
    return csv.reader(io.StringIO(Path(path).read_bytes().decode("utf-8-sig"), newline=""), strict=True)


def unique_keys(pairs):
    keys = [key for key, _ in pairs]
    need(len(set(keys)) == len(keys), "the report repeats a field")
    return dict(pairs)


def refuse_constant(name):
    raise Malformed(f"the report holds {name}")


def read_json(path, keys):
    found = json.loads(Path(path).read_bytes().decode("utf-8"), parse_float=Exact, parse_constant=refuse_constant, object_pairs_hook=unique_keys)
    return with_keys(found, keys, "the report")


def with_keys(value, keys, what):
    need(isinstance(value, dict) and set(value) == set(keys), f"{what} needs exactly {', '.join(keys[:-1])} and {keys[-1]}")
    return value


def answer(verdict, **more):
    print(json.dumps({"verdict": verdict, **more}))
    return {"accepted": 0, "rejected": 1, "malformed": 2}[verdict]
