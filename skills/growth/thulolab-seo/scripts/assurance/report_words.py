import re
from fractions import Fraction

from reading import Exact, flat, listed, ordinal, sealed
import ReportTypes as types

BASIS = {"CERTIFIED": types.Basis_Certified, "EVIDENCED": types.Basis_Evidenced, "TESTED": types.Basis_Tested, "JUDGED": types.Basis_Judged}
HOLE = re.compile(r"\{(\w+)\}")


def plain(value):
    found = Fraction(value if isinstance(value, Exact) else str(value))
    whole, rest = divmod(abs(round(found * 100)), 100)
    tail = f".{rest:02}".rstrip("0") if rest else ""
    return f"{'-' if found < 0 and (whole or rest) else ''}{whole:,}{tail}"


def many(kind, count, noun):
    return [cell(kind, plain(count)), types.Bit_Word(sealed(f" {noun}{'' if count == 1 else 's'}"))]


def cell(kind, text):
    return types.Bit_Cell(getattr(types, f"Kind_{kind}")(), sealed(flat(text)))


def amount(value):
    return cell("Amount", plain(value))


def money(millionths):
    whole, rest = divmod(millionths, 1000000)
    return cell("Price", f"USD {whole:,}.{f'{rest:06}'.rstrip('0').ljust(2, '0')}")


def day(text):
    return cell("Day", text[:10])


def page(url):
    return cell("Address", url)


def name(text):
    return cell("Name", text)


def bits(template, **cells):
    made = []
    for at, part in enumerate(HOLE.split(template)):
        if at % 2:
            held = cells[part]
            made += held if isinstance(held, list) else [held]
        elif part:
            made.append(types.Bit_Word(sealed(part)))
    return listed(made)


def read_at(day):
    return types.Option_None() if day is None else types.Option_Some(ordinal(day))


def offer(say, about, basis, line, subject=None, backs=(), due=None, live=False, read=None):
    when = types.Option_None() if due is None else types.Option_Some(types.Date_Date(ordinal(due[:10]), sealed(due[:10])))
    return types.Offer_Offer(sealed(say), sealed(flat(about)), BASIS[basis](), line, sealed(flat(subject or about)), listed(map(sealed, backs)), when, live, read_at(read))


def gap(line, then):
    return types.Gap_Gap(line, sealed(then))
