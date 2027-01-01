import re
from urllib.parse import quote, urlsplit

PLAIN = re.compile(r"[A-Za-z0-9._~-]")
ENCODED = re.compile(r"%([0-9A-Fa-f]{2})|[^!-~]")
STANDARD = {"http": 80, "https": 443}


def one_form(match):
    if match[1] is None:
        return quote(match[0])
    letter = chr(int(match[1], 16))
    return letter if PLAIN.fullmatch(letter) else match[0].upper()


def resolved(path):
    steps = []
    for step in path.split("/")[1:]:
        if step == "..":
            steps = steps[:-1]
        elif step != ".":
            steps.append(step)
    if steps and steps[-1] in ("index.html", "index.htm"):
        steps.pop()
    return "/" + "/".join(steps).rstrip("/")


def address(url):
    parts = urlsplit(url)
    if parts.scheme not in STANDARD or not parts.hostname:
        raise ValueError(f"{url} is not a web address")
    host = parts.hostname.rstrip(".").encode("idna").decode().lower()
    port = "" if parts.port in (None, STANDARD[parts.scheme]) else f":{parts.port}"
    query = ENCODED.sub(one_form, parts.query)
    return host + port + resolved(ENCODED.sub(one_form, parts.path)) + (f"?{query}" if query else ""), host, host.removeprefix("www.")


def clash(urls):
    rows, hosts = {}, {}
    found = [address(url) for url in urls]
    for number, (url, (page, _, _)) in enumerate(zip(urls, found), 1):
        first, other = rows.setdefault(page, (number, url))
        if first != number:
            return f"Data rows {first} and {number} are one page: {other} and {url}. Its clicks are split, so neither row shows the page. Filter Search Console to these addresses together and write the totals it shows as one row, under the address readers reach."
    for number, (_, host, bare) in enumerate(found, 1):
        first, other = hosts.setdefault(bare, (number, host))
        if other != host:
            return f"Data rows {first} and {number} mix {other} and {host}, which are two properties in Search Console. Export the property of the host readers reach."
    return None
