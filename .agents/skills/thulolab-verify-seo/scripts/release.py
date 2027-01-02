from datetime import date, datetime, timezone
import json

from article import suite
from bench import need
from project import ORIGIN, commit, copy_site, day
from web import Site

NEW = "A kettle in the hall is heard by nobody who reads."
URL = f"{ORIGIN}/calm/"
PAGE, ABOUT, WORDS = "seo/lifecycle/about", "site/lib/pages.ts", "with forty borrowed chairs"
NEW_WORDS = "with fifty borrowed chairs"


def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def edited(b):
    site = copy_site(b)
    path = site / "content/calm.md"
    b.swap(path, "## Put the loud things outside", f"{NEW}\n\n## Put the loud things outside")
    today = date.today()
    b.swap(path, f"updated: {day(-40)}", f"updated: {day()}")
    b.swap(path, f"updated_text: {day(-40)}", f"updated_text: {today:%B} {today.day}, {today.year}")
    b.node("scripts/build.mjs", cwd=site)
    return site


def release(b):
    site = edited(b)
    b.write(site / "seo/retired-urls.json", {"/old/": "moved to /calm/"})
    commit(b, site, "a new sentence")
    web, record = Site(b, site), b.proof / "live.json"
    live = ("node", b.seo("verify-live.mjs"), ORIGIN, "--expect", f"/calm/={NEW}", "--every", 1)
    b.good("the host serves the new sentence", *live, "--same", "/calm/=dist/calm/index.html", "--moved", "seo/retired-urls.json", "--record", record, cwd=site)
    b.refused("a run that names no changed page", *live[:3], cwd=site, code=2, says="names no changed page")
    faults = {
        "the older text on the host": (lambda path, status, headers, body: (status, headers, body.replace(NEW.encode(), b"Older words.") if path == "/calm/" else body), "the live page does not say"),
        "a noindex header from the edge": (lambda path, status, headers, body: (status, {**headers, "X-Robots-Tag": "noindex"}, body), "noindex in the X-Robots-Tag header"),
        "an invented path that answers 200": (lambda path, status, headers, body: (200, headers, body), "404"),
        "a host without security headers": (lambda path, status, headers, body: (status, {name: headers[name] for name in headers if name.startswith(("Content-Type", "Location"))}, body), "no Content-Security-Policy header"),
    }
    plain = web.change
    for what, (change, says) in faults.items():
        web.change = change
        b.refused(what, *live, cwd=site, says=says)
    web.change = lambda path, status, headers, body: (404, {}, b"gone") if path == "/old/" else (status, headers, body)
    b.refused("an old address that leads nowhere", *live, "--moved", "seo/retired-urls.json", cwd=site, says="/old/")
    web.change = lambda path, status, headers, body: (status, headers, body.replace(b"Put the loud things outside", b"Put the quiet things outside"))
    b.refused("another build on the host", *live, "--same", "/calm/=dist/calm/index.html", cwd=site, says="/calm/")
    index = ("node", "scripts/check-live-indexing.ts", "--every", 1)
    web.change = faults["a noindex header from the edge"][0]
    b.refused("a sitemap page closed to search", *index, cwd=site, says="X-Robots-Tag noindex")
    web.change = plain
    b.good("every sitemap page is open to search", *index, cwd=site, says="0 problems")
    crawl = ("node", "scripts/seo-crawl.ts", "--rate", 500, "--out", b.proof / "crawl.json")
    b.good("a crawl of the whole site", *crawl, cwd=site, says="fails by check: {}")
    web.change = lambda path, status, headers, body: (404, headers, b"gone") if path == "/es/calma/" else (status, headers, body)
    b.refused("a linked page that is gone", *crawl, cwd=site, says="broken-link")
    web.change = plain
    submission(b, site, web)


def submission(b, site, web):
    record, send = site / "seo/indexnow.json", ("node", "scripts/indexnow.ts", "--released-today")
    b.run(*send, "--dry-run", cwd=site, says=URL)
    need(not any(method == "POST" for method, *_ in web.seen), "a dry run sent an address")
    web.index_status = 429
    b.refused("an index that answers 429", *send, cwd=site, says="They stay in")
    need(URL in json.loads(record.read_text())["waiting"], "a refused address was forgotten")
    web.index_status = 200
    b.good("the waiting address is sent again", *send, cwd=site, says="to https://api.indexnow.org/indexnow, HTTP 200")
    kept = json.loads(record.read_text())
    need(URL in kept["sent"] and not kept["waiting"], "an accepted address is not in the record")
    b.keep(record)
    b.good("an accepted address is not sent twice", *send, cwd=site, says="0 URLs to send")
    b.refused("a command that names nothing to send", *send[:2], cwd=site, code=2, says="name one thing to send")


def lifecycle(b):
    site = copy_site(b)
    b.swap(site / ABOUT, WORDS, NEW_WORDS)
    b.node("scripts/build.mjs", cwd=site)
    web = Site(b, site)
    step = lambda name, *more: ("node", b.seo("lifecycle.mjs"), name, "--page", PAGE, *more)
    go = {"cwd": site}
    start = step("start", "--url", f"{ORIGIN}/about/", "--source", ABOUT, "--by", "ana", "--skip", "answered=a page for people who know the room")
    b.refused("a page with no prompt and no reason", *start[:-2], **go, code=2, says="name the prompts")
    b.run(*start, **go)
    b.refused("a staged check with nothing staged", *step("staged"), **go, code=2, says="would look at nothing")
    b.run("git", "add", ABOUT, "tools/data/sitemap-lastmod.json", cwd=site)
    b.good("the draft passes the staged check", *step("staged"), **go, says="staged")
    commit(b, site, "a new sentence")
    b.good("bun run verify on the committed text", *step("settled"), **go)
    b.run(*step("look"), **go)
    b.good("a person looked at the pictures", *step("seen", "--by", "ana"), **go)
    commit_id = b.run("git", "rev-parse", "HEAD", cwd=site).strip()
    deployed = lambda: step("deployed", "--deployment", "https://dash.example/builds/1", "--commit", commit_id, "--on", now())
    b.refused("a release the owner did not allow", *deployed(), **go, says="OPEN deployed: the owner had not said yes")
    b.run(*step("yes", "--act", "release", "--by", "the owner"), **go)
    plain, web.change = web.change, lambda path, status, headers, body: (status, headers, body.replace(NEW_WORDS.encode(), WORDS.encode()))
    b.refused("a host that serves the older text", *deployed(), **go, says="OPEN deployed: the host does not serve this text")
    web.change = plain
    b.good("the host serves this build", *deployed(), **go)
    b.refused("a submission nobody made", *step("submitted"), **go, code=2, says="indexnow.json is missing")
    b.run(*step("yes", "--act", "submit", "--by", "the owner"), **go)
    b.node("scripts/indexnow.ts", "--released-today", cwd=site)
    b.good("the index job sent this address", *step("submitted"), **go)
    b.refused("a page called indexed on the day it went live", *step("report", "--need", "indexed"), **go, says="OPEN indexed")
    certificate = ("node", b.seo("certify.mjs"), "check", "--kind", "lifecycle", "--bundle", PAGE)
    b.good("the certificate of the ladder", *certificate, **go)
    b.keep(site / PAGE)
    suite(b, ("seo-lifecycle", "no advanced verdict: the host serves the previous text"))
    b.swap(site / ABOUT, NEW_WORDS, "with sixty borrowed chairs")
    b.refused("a certificate whose text changed", *certificate, **go, says="FAIL SEO-LIF")
    b.node("scripts/build.mjs", cwd=site)
    b.run("git", "add", ABOUT, "tools/data/sitemap-lastmod.json", cwd=site)
    b.run(*step("staged"), **go, says="done staged")
    b.refused("a build of words nobody committed", *step("settled"), **go, says="OPEN settled: the build holds changes nobody committed")
    commit(b, site, "another sentence")
    b.good("the same words settled once they are committed, as the refusal says", *step("settled"), **go)


JOURNEYS = {"release": release, "lifecycle": lifecycle}
