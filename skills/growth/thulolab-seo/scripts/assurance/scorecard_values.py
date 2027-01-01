import re
from fractions import Fraction

from reading import Exact, need
import _dafny
import ScorePolicy as scores

NUMBER = re.compile(r"-?[0-9]{1,16}(\.[0-9]{1,30})?([eE][+-]?[0-9]{1,3})?")


class Names(dict):
    def __init__(self):
        self.texts = []

    def __missing__(self, text):
        need(isinstance(text, str), f"{text!r} must be a name")
        self[text] = len(self.texts)
        self.texts.append(text)
        return self[text]

    def text(self, at):
        return self.texts[at]


def option(make, value):
    return scores.Option_None() if value is None else scores.Option_Some(make(value))


def real(value):
    text = value if isinstance(value, Exact) else str(value) if type(value) is int else ""
    need(NUMBER.fullmatch(text), f"{value!r} is not a plain number")
    return _dafny.BigRational(Fraction(text))


def count(value):
    need(type(value) is int, f"{value!r} is not a whole number")
    return value


def grouped(pairs):
    made = {}
    for key, value in pairs:
        made.setdefault(key, []).append(value)
    return made

