import csv
import datetime as dt
import io
import json
import re
import sys
import unicodedata
from fractions import Fraction
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent / "kernel/runtime")]

import _dafny

STAMP = re.compile(r"(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d)(?::(\d\d)(?:\.(\d+))?)?(Z|[+-]\d\d:\d\d)?)?", re.ASCII)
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


def moment(text):
    found = STAMP.fullmatch(text) if isinstance(text, str) else None
    need(found, f"{text!r} is not a date or a moment")
    day, clock, seconds, part, zone = found.groups()
    try:
        at = dt.datetime.fromisoformat(f"{day}T{clock or '00:00'}:{seconds or '00'}{'+00:00' if clock is None or zone == 'Z' else zone or ''}")
    except ValueError as error:
        raise Malformed(f"{text}: {error}") from None
    return int(at.timestamp()) * 1000 + int(((part or "") + "000")[:3])


def near(clock, day):
    return abs(moment(clock) - moment(day)) <= 2 * 86400000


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


def load_json(raw, shape=dict):
    found = json.loads(raw.decode("utf-8"), parse_float=Exact, parse_constant=refuse_constant, object_pairs_hook=unique_keys)
    need(isinstance(found, shape), "the file has not the expected shape")
    return found


def read_any(path):
    return load_json(Path(path).read_bytes(), object)


def read_json(path, keys):
    return with_keys(read_any(path), keys, "the report")


def with_keys(value, keys, what):
    need(isinstance(value, dict) and set(value) == set(keys), f"{what} needs exactly {', '.join(keys[:-1])} and {keys[-1]}")
    return value


def filled(value, what):
    need(isinstance(value, str) and value.strip(), f"{what} must be filled")
    return value


def items(value, what):
    need(isinstance(value, list) and all(isinstance(one, dict) for one in value), f"{what} must be a list of records")
    return value


SPACES = re.compile("[\t-\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+")


def flat(text):
    return SPACES.sub(" ", unicodedata.normalize("NFC", text)).strip(" ")


def person(name):
    return flat(name).lower()


class Names:
    def __init__(self):
        self.known = {}

    def __call__(self, name):
        return self.known.setdefault(name, len(self.known))


def answer(verdict, **more):
    print(json.dumps({"verdict": verdict, **more}))
    return {"accepted": 0, "rejected": 1, "malformed": 2}[verdict]
