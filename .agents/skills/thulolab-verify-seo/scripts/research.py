from datetime import date, timedelta
import json

from article import suite
from bench import need

SITE, AS_OF = "site.example", "2026-06-15"
BUNDLES = "import { writeKeywords, quote } from './scripts/tests/seo-keyword-bundles.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; const to = process.argv[1]; writeKeywords(to + '/keywords'); mkdirSync(to + '/quote'); writeFileSync(to + '/quote/quote.json', JSON.stringify(quote()));"
TREND = "Month,basil\n2023-12,20\n2024-01,30\n2024-12,20\n2025-01,30\n2025-12,20\n2026-01,20\n"


def certify(b, command, kind, folder, *more):
    return ("node", b.seo("certify.mjs"), command, "--kind", kind, "--bundle", folder, *more)


def issue(b, kind, folder, *more, site=SITE):
    return certify(b, "issue", kind, folder, "--site", site, "--run", "june", *more)


def exports(b, folder):
    b.write(folder / "Pages.csv", f"Top pages,Clicks,Impressions,Position\nhttps://{SITE}/a,0,50,20\nhttps://{SITE}/b,2,80,5.5\n")
    b.write(folder / "Dates.csv", "Date\n" + "".join(f"2024-02-{day:02}\n" for day in range(1, 29)))
    b.write(folder / "opportunities.json", b.run("python3", "-I", "-B", b.seo("opportunities.py"), folder / "Pages.csv", folder / "Dates.csv"))


def keywords(b):
    june, season, test = b.work / "june", b.work / "season", b.work / "title"
    exports(b, june)
    b.good("a list of pages to improve", *issue(b, "opportunities", june))
    with b.planted(june / "opportunities.json", '"clicks": 2', '"clicks": 20'):
        b.refused("a number that the export does not hold", *certify(b, "check", "opportunities", june), says="FAIL SEO-OPP-005")
    b.write(season / "multiTimeline.csv", TREND)
    plan = lambda: b.write(season / "outlook.json", b.run("python3", "-I", b.seo("next-month.py"), season / "multiTimeline.csv", "--as-of", "2026-12-26"))
    plan()
    b.good("a season that comes back", *issue(b, "outlook", season, "--as-of", "2026-12-26"))
    b.change(season / "outlook.json", lambda found: found.update(target="2027-02"))
    b.refused("an outlook for another month", *issue(b, "outlook", season, "--as-of", "2026-12-26"), says="FAIL SEO-FC-001")
    b.fixture("import { writeTitleTest } from './scripts/tests/seo-bundles.mjs'; writeTitleTest(process.argv[1], { url: 'https://site.example/a' });", test)
    b.refused("a title test on a list nobody certified", *issue(b, "experiment", test), code=3, says="FAIL SEO-EXP-002")
    b.run(*issue(b, "opportunities", test / "baseline"))
    b.good("a title test on a certified list", *issue(b, "experiment", test))
    suite(b, ("opportunities", "protect titles with clicks"), ("next-month", "January uses prior Decembers"), ("check-article", "a seasonal claim needs a certified outlook"), ("seo-opportunities-certificate", "a hand-made or borrowed certificate does not pass"))


def brief():
    return {"page": "new", "url": f"https://{SITE}/app/", "reader": "a parent who plans on Sunday and has ten minutes", "takeaway": "what the free plan leaves out", "search": {"query": "Free meal planner app", "country": "us", "language": "en"}, "capabilities": [{"claim": "plans seven days from one list", "evidence": "version 2.1 on the store, screenshot plan.png", "seen": "2026-06-12", "released": "2026-05-02"}], "next": "open the store page", "measure": "store visits from this page", "live": "2026-06-20", "review": "2026-07-18", "writer": "Writer", "judge": {"by": "Reviewer", "on": "2026-06-14", "useful": True}, "compares": None, "listed": None}


def coverage(b):
    b.fixture(BUNDLES, b.work)
    words, quote, when = b.work / "keywords", b.work / "quote", ("--as-of", AS_OF)
    source = {"id": "gsc", "ref": "Queries.csv", "rows": 1, "country": "us", "language": "en"}
    b.write(b.work / "export/Queries.csv", "Top queries,Clicks,Impressions,Position\nmeal planner,4,0,8.2\n")
    b.write(b.work / "export/sources.json", {"sources": [source], "quotes": [], "results": []})
    b.good("phrases collected from an export", "python3", "-I", b.seo("coverage.py"), "collect", b.work / "export/sources.json", says="meal planner,us,en,gsc,,8.2,")
    drafted = json.loads(b.good("a draft of the decisions, still without groups", "python3", "-I", b.seo("coverage.py"), "draft", words))
    need(drafted["groups"] == [] and drafted["judge"]["by"] == "", "the draft decides something by itself")
    found = json.loads(b.good("phrases matched against the built pages", "python3", "-I", b.seo("coverage.py"), "match", words / "phrases.csv", words / "build", "--site", SITE, "--on", "2026-06-14"))
    need(found == json.loads((words / "coverage.json").read_text()), "the same build gave another match")
    b.refused("a yes that ran out, whatever the as-of date says", *issue(b, "quote", quote, *when), says="FAIL SEO-QTE-004")
    today = date.today().isoformat()
    b.change(quote / "quote.json", lambda one: (one["price"].update(readOn=today), one["approval"].update(on=today)))
    b.good("a quote the owner approved", *issue(b, "quote", quote))
    b.change(quote / "quote.json", lambda one: one.update(approval=None))
    b.refused("a paid lookup nobody approved", *issue(b, "quote", quote), says="FAIL SEO-QTE-002")
    page = b.write(b.work / "brief/brief.json", brief()).parent
    words.rename(page / "keywords")
    words = page / "keywords"
    b.refused("a new page without a certified decision", *issue(b, "brief", page, *when), code=3, says="FAIL SEO-BRF-003")
    b.good("one decision for each group of phrases", *issue(b, "keywords", words, *when))
    b.good("a brief on that decision", *issue(b, "brief", page, *when))
    with b.planted(page / "brief.json", edit=lambda one: one.update(url="https://rival.example/app/")):
        b.refused("a page of another site", *issue(b, "brief", page, *when), says="FAIL SEO-BRF-008")
    with b.planted(words / "decisions.json", edit=lambda one: one["groups"][0].update(decision="create-article")):
        b.refused("a new page where one of ours answers", *issue(b, "keywords", words, *when), says="FAIL SEO-KEY-004")
    with b.planted(words / "phrases.csv", "suggest,,,", "suggest,0,,"):
        b.refused("unknown demand written as zero", *issue(b, "keywords", words, *when), says="FAIL SEO-KEY-003")
    with b.planted(page / "brief.json", edit=lambda one: one["judge"].update(by="Writer")):
        b.refused("a writer who judges alone", *issue(b, "brief", page, *when), says="FAIL SEO-BRF-004")


def index_loss(b):
    folder, today = b.work / "index", date(2026, 12, 31)
    pages = lambda state: [{"url": f"https://{SITE}/old-{at}", "state": state if at < 10 else "indexed", "published": None} for at in range(40)]
    clicks = lambda start: {"scope": {"source": "Search Console", "type": "web", "country": "all", "device": "all"}, "complete": True, "start": start.isoformat(), "end": (start + timedelta(27)).isoformat(), "clicks": 1000, "impressions": 20000}
    reading = lambda day, state, start: {"site": SITE, "date": day, "index": {"method": "submitted", "complete": True, "indexed": 100 if state == "indexed" else 75, "eligible": 100}, "pages": {"method": "URL Inspection", "readings": pages(state)}, "traffic": clicks(start)}
    when = ("--as-of", today.isoformat())
    b.write(folder / "baseline.json", reading("2026-12-01", "indexed", date(2026, 11, 3)))
    b.write(folder / "current.json", reading("2026-12-31", "indexed", date(2026, 12, 1)))
    b.write(folder / "changes.json", {"removed": [], "events": [], "recovery": None})
    decide = lambda: b.write(folder / "index-loss.json", b.run("python3", "-I", b.seo("index-loss.py"), folder, "--site", SITE, *when))
    decide()
    b.good("two readings without a loss", *issue(b, "index-loss", folder, *when))
    need(json.loads((folder / "index-loss.json").read_text())["verdict"] == "steady", "a steady site is not called steady")
    b.write(folder / "current.json", reading("2026-12-31", "discovered", date(2026, 12, 1)))
    decide()
    found = json.loads((folder / "index-loss.json").read_text())
    need(found["verdict"] == "investigate-site" and all(page["step"] != "wait" for page in found["pages"]), "a quarter of the index left and nobody is told to look")
    b.good("ten pages that left the index", *issue(b, "index-loss", folder, *when))
    with b.planted(folder / "index-loss.json", '"investigate-site"', '"steady"'):
        b.refused("a loss reported as steady", *issue(b, "index-loss", folder, *when), says="FAIL SEO-IL-001")
    b.change(folder / "current.json", lambda one: one.update(traffic=None))
    decide()
    need(json.loads((folder / "index-loss.json").read_text())["signals"]["clicks"]["status"] == "UNKNOWN", "traffic nobody read is not UNKNOWN")
    plan = {"change": [f"https://{SITE}/old-0"], "hold": [], "hypothesis": "UNKNOWN. Testing an example", "start": "2027-01-05", "review": "2027-02-02"}
    b.change(folder / "changes.json", lambda one: one.update(recovery=plan))
    b.refused("a recovery test with nothing to compare with", "python3", "-I", b.seo("index-loss.py"), folder, "--site", SITE, *when, code=2, says="SEO-IL-009")
    b.keep(folder / "index-loss.json")


JOURNEYS = {"keywords": keywords, "coverage": coverage, "index-loss": index_loss}
