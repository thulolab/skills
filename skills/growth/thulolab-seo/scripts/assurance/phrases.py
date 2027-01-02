import re
import unicodedata

from reading import csv_rows, need

COLUMNS = ("phrase", "country", "language", "source", "value", "position", "page")
MAX_PHRASES = 5000
UNSPACED = {"ja", "zh", "th", "lo", "km", "my"}


def normalise(text):
    plain = "".join(c for c in unicodedata.normalize("NFKD", text.casefold()) if not 0x300 <= ord(c) <= 0x36F)
    kept = "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in unicodedata.normalize("NFC", plain))
    return " ".join(kept.split())


def says(text, phrase, language):
    if language in UNSPACED:
        return phrase.replace(" ", "") in text.replace(" ", "")
    return f" {phrase} " in f" {text} "


def words(value, what):
    need(isinstance(value, str) and value.strip() == value, f"{what} must be text without spaces around it")
    return value


def market(country, language, what):
    need(re.fullmatch(r"[a-z]{2}", str(country)) and re.fullmatch(r"[a-z]{2,3}", str(language)), f"{what} needs a country such as us and a language such as en")
    return country, language


def whole(text, what):
    if text == "":
        return None
    need(re.fullmatch(r"[0-9]{1,15}", text), f"{what} must be a whole number, or empty when nobody knows it")
    return int(text)


def read_phrases(path):
    lines = csv_rows(path)
    need(tuple(next(lines, ())) == COLUMNS, f"phrases.csv needs the columns {', '.join(COLUMNS)}")
    found = {}
    for number, cells in enumerate(lines, 2):
        need(len(cells) == len(COLUMNS), f"phrases.csv line {number} has the wrong number of cells")
        row = dict(zip(COLUMNS, cells))
        text = normalise(row["phrase"])
        need(text, f"phrases.csv line {number} has no phrase")
        place = market(row["country"], row["language"], f"phrases.csv line {number}")
        need(re.fullmatch(r"([0-9]{1,6}(\.[0-9]{1,30})?)?", row["position"]), f"phrases.csv line {number}: the position must be a plain number")
        rank = None if row["position"] == "" else -int(-float(row["position"]) // 1)
        reading = {"source": row["source"], "value": whole(row["value"], f"phrases.csv line {number}: value"), "rank": rank, "page": words(row["page"], "page")}
        found.setdefault((text, *place), []).append(reading)
        need(len(found) <= MAX_PHRASES, f"more than {MAX_PHRASES} phrases")
    return found
