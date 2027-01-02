import hashlib
import re


def split(raw):
    parts = re.match(r"---\n([\s\S]*?)\n---\n([\s\S]*)$", raw)
    return (parts.group(1), parts.group(2)) if parts else ("", raw)


def heads(front):
    found = [re.search(rf'^{name}: *"?(.*?)"?$', front, re.M) for name in ("title", "seo_title", "description")]
    return [one.group(1) if one else "" for one in found]


def digest(raw):
    front, body = split(raw)
    return hashlib.sha256(("\n".join(heads(front)) + "\n" + body.strip()).encode("utf-8")).hexdigest()[:16]
