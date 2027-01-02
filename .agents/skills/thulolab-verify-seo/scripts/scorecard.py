from contextlib import contextmanager
import json
import shutil
import subprocess

from article import suite
from bench import HERE, ROOT, need
from project import ORIGIN, copy_site, day

CARD = ("node", "scripts/scorecard.mjs")
AUDIT = "import { filled, label } from './scripts/tests/answer-fixture.mjs'; import { cpSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; const h = await filled(), to = process.argv[1]; label(h); writeFileSync(join(h.dir, 'answers-2026-12-20/fixes.json'), JSON.stringify({ version: 1, fixes: [], reasons: ['p07', 'p08', 'p09', 'p10'].map((prompt) => ({ prompt, reason: 'another kind of app' })) })); cpSync(h.dir, to + '/aeo', { recursive: true }); writeFileSync(to + '/config.json', JSON.stringify({ ...h.config, answers: { ...h.config.answers, dir: to + '/aeo' } }));"
PROMPTS = "import { promptTable } from './scripts/tests/answer-fixture.mjs'; import { prompts } from './scripts/tests/scorecard-fixture.mjs'; console.log(promptTable(prompts(35, 5)));"


@contextmanager
def google(b, state):
    child = subprocess.Popen([b.bin / "node", ROOT / "scripts/tests/seo-google-fixture.mjs", state], env=b.env(), text=True, stdout=subprocess.PIPE, start_new_session=True)
    try:
        b.extra.update(SCORECARD_GOOGLE_API=f"http://127.0.0.1:{child.stdout.readline().strip()}", SEARCH_TOKEN="planted")
        yield
    finally:
        child.stdout.close()
        b.sweep(child)
        for name in ("SCORECARD_GOOGLE_API", "SEARCH_TOKEN"):
            b.extra.pop(name)


def configure(b, site, **more):
    return b.change(site / "seo/scorecard.config.json", lambda one: one.update({"brand": None, "links": None, "answers": None, "search": None, **more}))


def scorecard(b):
    site, state = copy_site(b), b.work / "google.json"
    search = {"type": "web", "country": None, "device": None, "lagDays": 3, "credentials": {"env": "SEARCH_TOKEN"}, "imports": "seo/scorecard/search", "inspect": 30}
    links = {"imports": "seo/scorecard/links", "ratings": "seo/scorecard/link-ratings.json", "sharedHosts": []}
    configure(b, site, search=search, links=links)
    shared = b.skill("thulolab-seo/assets/scorecard-imports")
    shutil.copytree(shared / "links", site / "seo/scorecard/links")
    shutil.copyfile(shared / "link-ratings.json", site / "seo/scorecard/link-ratings.json")
    b.change(site / "seo/scorecard/links/2026-12-20.import.json", lambda one: one.update(property="sc-domain:example.test", observedAt=day(-2)))
    b.write(state, {"pages": [ORIGIN + path for path in ("/", "/about/", "/calm/")], "out": [], "refuse": False})
    with google(b, state):
        b.write(b.proof / "report.txt", b.good("one report from the gate, a played Google and a link export", "make", "scorecard", cwd=site, says=["Technical", "Google index", "Linking domains"]))
        b.good("a strict run with every source", "make", "scorecard", "STRICT=1", cwd=site)
        b.change(state, lambda one: one.update(refuse=True))
        b.refused("a strict run while Google refuses to inspect", "make", "scorecard", "STRICT=1", cwd=site, code=2, says="Google's request limit was reached")
    replay = (*CARD, "replay", "--run", "latest", "--json")
    shown = json.loads(b.good("the stored run replays to the same report", *replay, cwd=site))
    b.good("its checks one by one", *CARD, "detail", "--run", "latest", "--unit", "meta.description", cwd=site, says="meta.description")
    b.refused("a check that no run has", *CARD, "detail", "--run", "latest", "--unit", "no.such", cwd=site, code=2, says="this run has no check no.such")
    store = b.work / "state/example"
    report = store / "reports" / shown["run"]
    check = ("node", b.seo("certify.mjs"), "check", "--bundle", report)
    b.good("the certificate of that report", *check)
    b.keep(report)
    with b.planted(report / "report.json", edit=lambda one: one.update(gaps=[])):
        b.refused("a stored report without its gaps", *check, says="FAIL SEO-SC")
    faulty = json.loads((shared / "rejected.json").read_text())["links"][0]
    with b.planted(site / "seo/scorecard/links/2026-12-20.import.json", edit=lambda one: one.update(faulty["change"])):
        b.refused("an export with no provider", *CARD, "run", "--offline", cwd=site, says=faulty["because"])
    b.good("what is due", *CARD, "schedule", cwd=site, says="Nothing was installed or run")
    b.change(site / "seo/scorecard.config.json", lambda one: one.update(retention={"runs": 2}))
    two = ("node", b.seo("index-snapshot.mjs"), "--site", site, "--from", shown["run"], "--out", b.work / "readings")
    b.good("two stored runs saved as readings", *two, says="Still to type: index in both files")
    b.refused("a saved reading written again", *two, code=2, says="A saved reading is never written again")
    b.good("old runs are removed at the limit", *CARD, "run", "--offline", cwd=site, says="past the retention limit")
    with b.planted(store / "history.json", edit=lambda one: one.update(jobs={"weekly-run": day() + "T00:00:00.000Z"})):
        b.refused("a history somebody edited", *CARD, "schedule", cwd=site, says="history.json was edited by hand")
        b.good("the history made again from the stored runs", *CARD, "rebuild", cwd=site, says="was rebuilt from 3 stored runs")
    b.change(site / "seo/scorecard.config.json", lambda one: one.update(reserve=True))
    b.refused("a setting nobody knows", *CARD, "run", "--offline", cwd=site, says="reserve")


def paid(b):
    site, asked = copy_site(b), b.work / "asked"
    asked.mkdir()
    fake = b.work / "claude"
    shutil.copyfile(HERE / "played-claude.mjs", fake)
    fake.chmod(0o755)
    b.extra.update(SCORECARD_CLAUDE=fake, PLAYED_LOG=asked)
    b.write(site.parent / "aeo/prompts.md", b.fixture(PROMPTS) + "\n")
    answers = {"dir": "../aeo", "engines": ["claude"], "buyers": [f"p{at:02}" for at in range(1, 11)], "repeats": 0, "locale": "en-US", "wrapper": "{prompt}", "panel": {"unbranded": [35, 90], "branded": 5}, "competitors": []}
    caps = {"prompts": 3, "usd": 1.5, "usdPerCall": 0.5, "retries": 0}
    configure(b, site, answers=answers, budgets=caps)
    refresh = (*CARD, "refresh", "--audit", day())
    b.run(*refresh, cwd=site, says="No paid asks: claude checks its own limit")
    need(not any(asked.iterdir()), "a question was paid for before the owner allowed the overrun")
    b.change(site / "seo/scorecard.config.json", lambda one: one["budgets"].update(acceptOverrun=True))
    b.good("three paid answers inside the limit", *refresh, cwd=site, says="3 answers recorded, 37 missing")
    need(len(list(asked.iterdir())) == 3, "the limit of three prompts did not hold")
    b.good("the same refresh buys nothing twice", *refresh, cwd=site, says="3 answers recorded")
    need(len(list(asked.iterdir())) == 3, "an answer was paid for twice")
    b.good("what was spent", *CARD, "budget", cwd=site)
    b.keep(b.work / "state/example/spending")
    b.change(site / "seo/scorecard.config.json", lambda one: one["budgets"].update(prompts=4, usd=3))
    b.extra["PLAYED_FAULT"] = "cut"
    b.run(*refresh, cwd=site)
    b.extra.pop("PLAYED_FAULT")
    need(len(list(asked.iterdir())) == 4, "the cut answer was not asked")
    b.write(b.proof / "open.txt", b.refused("an ask whose bill nobody knows", *CARD, "budget", cwd=site, says="p04"))
    ledger = b.work / f"state/example/audits/{day()}.json"
    ask = f"{day()}/claude/p04/1"
    b.write(b.proof / "ledger.json", ledger.read_text())
    b.refused("a bill settled without saying where it was read", *CARD, "budget", "--settle", ask, "--usd", "0.2", cwd=site, code=2, says="needs a note that says where the amount was read")
    b.good("the bill the owner read", *CARD, "budget", "--settle", ask, "--usd", "0.2", "--note", "the billing page", cwd=site)
    b.good("nothing is open", *CARD, "budget", cwd=site)
    spending = b.work / "state/example/spending"
    with b.planted(spending / "spending.json", edit=lambda one: one.update(charged=1)):
        b.refused("a statement with another sum", "node", b.seo("certify.mjs"), "check", "--bundle", spending, says="FAIL SEO-BUD")


def answers(b):
    b.fixture(AUDIT, b.work)
    folder = b.work / "aeo/answers-2026-12-20"
    check = ("node", b.seo("check-answers.mjs"), b.work / "aeo", "--answers", "answers-2026-12-20", "--config", b.work / "config.json")
    b.good("an audit with every answer labelled", *check, "--certify", "example.com", says="CERTIFIED seo.answer-audit")
    b.keep(folder / "certificate.json")
    certificate = ("node", b.seo("certify.mjs"), "check", "--kind", "answer-audit", "--bundle", folder)
    b.good("the certificate of that audit", *certificate)
    with b.planted(folder / "answer-audit.json", edit=lambda one: one.update(engines=[])):
        b.refused("an audit whose figures were edited", *certificate, says="FAIL SEO-")
    with b.planted(folder / "fixes.json", edit=lambda one: one["reasons"].pop()):
        b.refused("a lost buyer prompt without a fix or a reason", *check, says="p10")
    with b.planted(folder / "review.json", edit=lambda one: one.update(checks=[])):
        b.refused("labels nobody checked", *check, says="0 of 5 labels were checked")
    suite(b, ("check-answers-config", "a lost buyer prompt without a fix or a reason fails the check"), ("seo-answer-certificates", "a re-ask compares the same questions"), ("seo-answer-gaps", "a prompt without an answer is UNKNOWN by name"))


JOURNEYS = {"scorecard": scorecard, "paid": paid, "answers": answers}
