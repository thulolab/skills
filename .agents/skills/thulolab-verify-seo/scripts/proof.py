import json
import shutil

from article import suite
from bench import ROOT, need
from research import certify, exports, issue, SITE

OLD = "import { oldPack, oldProject, remove } from './scripts/tests/seo-old-project.mjs'; import { cpSync } from 'node:fs'; const to = process.argv[1], pack = oldPack(), old = await oldProject(pack); cpSync(old.repo, to + '/repo', { recursive: true }); cpSync(old.home, to + '/state', { recursive: true }); remove(pack, old.repo, old.home);"


def certificates(b):
    june = b.work / "june"
    exports(b, june)
    b.refused("a bundle nobody certified", *certify(b, "check", "opportunities", june), code=3, says="certificate.json")
    b.good("a certificate for a sound list", *issue(b, "opportunities", june))
    b.good("the same bundle checked again", *certify(b, "check", "opportunities", june))
    b.keep(june / "certificate.json")
    b.node(b.seo("certify.mjs"), "explain", "--bundle", june, says="Not claimed")
    b.refused("a certificate of another site", *certify(b, "check", "opportunities", june, "--site", "other.example"), code=3, says="belongs to site")
    with b.planted(june / "Pages.csv", ",80,", ",81,"):
        b.refused("an export that no longer gives this list", *certify(b, "check", "opportunities", june), says="FAIL SEO-OPP-005")
    with b.planted(june / "Pages.csv", f"https://{SITE}/a", f'"https://{SITE}/a"'):
        b.refused("an export written again after the certificate", *certify(b, "check", "opportunities", june), code=3, says="changed after the certificate was issued: inputs")
    with b.planted(june / "certificate.json", edit=lambda one: one.update(result="PROVED")):
        b.refused("a certificate somebody edited", *certify(b, "check", "opportunities", june), code=3, says="changed after the certificate was issued: result")
    with b.planted(june / "opportunities.json", "{", "["):
        b.refused("an output that is no longer JSON", *certify(b, "check", "opportunities", june), code=2, says="opportunities.json")
    pages = (june / "Pages.csv").read_bytes()
    (june / "Pages.csv").unlink()
    b.refused("a bundle that lost its export", *certify(b, "check", "opportunities", june), code=5, says="Pages.csv")
    (june / "Pages.csv").write_bytes(pages)
    b.refused("a list dated tomorrow", *issue(b, "opportunities", june, "--as-of", "2999-01-01"), says="is in the future")
    bare = b.work / "bare"
    bare.mkdir()
    (bare / "node").symlink_to(b.bin / "node")
    b.refused("a machine without Python", *certify(b, "check", "opportunities", june), code=6, env={"PATH": bare}, says="The checker did not finish")
    kernel = next(b.seo("assurance/kernel").rglob("Opportunit*Checker.py"))
    with b.planted(kernel, "def ", "def  "):
        b.refused("a checker file somebody changed", *certify(b, "check", "opportunities", june), code=4, says="is not the released checker file")
    b.good("the released checker again", *certify(b, "check", "opportunities", june))


def reports(b):
    june = b.work / "seo/opportunities/june"
    exports(b, june)
    b.run(*issue(b, "opportunities", june))
    folder = b.work / "seo/reports/one"
    tool = lambda name, *more: ("node", b.seo("owner-report.mjs"), name, *more)
    written = lambda: tool("write", "--bundle", folder, "--site", SITE, "--as-of", "2024-03-01")
    said = b.good("what a certified list can say", *tool("facts", "--source", june))
    offer = next(one for one in json.loads(said)["facts"] if "test a new title" in one["backs"])
    record = {
        "version": 1, "writer": "Ana", "reader": "Bo", "sources": [{"id": "S1", "folder": "../../opportunities/june"}],
        "facts": [{"id": "F1", "source": "S1", "say": offer["say"], "about": offer["about"]}],
        "recommendations": [{"id": "A1", "about": offer["about"], "decision": "test a new title", "action": "write a title that names the plant", "measure": "clicks on the same searches", "reason": "", "evidence": ["F1"], "judgement": None, "status": "recommended"}],
        "judgements": [{"id": "J1", "text": "The guide answers what people ask support."}],
        "unknowns": [{"id": "U1", "text": "Nobody counts sales from the guide.", "blocks": "any claim about sales.", "next": "Ask the store for its referrals."}],
    }
    b.write(folder / "owner-report.json", record)
    b.good("a report written from its source", *written())
    page = folder / "owner-report.md"
    check = certify(b, "check", "report", folder)
    b.good("the same report checked again", *check)
    b.good("where the recommendation comes from", *tool("explain", "--bundle", folder, "A1"), says="Evidence: F1")
    b.keep(page, folder / "certificate.json")
    review = page.read_text().split("- Review: ")[1][:10]
    faults = {
        "a review date changed by hand": (review, "2999-01-01"),
        "a price nobody recorded": ("## Sources", "The fix costs USD 20.00.\n\n## Sources"),
        "a result nobody measured": ("## Recommendations", "Clicks rose by half.\n\n## Recommendations"),
        "another recommendation": ("test a new title", "delete the page"),
        "a dropped reference": ("Evidence: F1", "Evidence: none"),
    }
    for what, (before, after) in faults.items():
        with b.planted(page, before, after):
            b.refused(what, *check, says="FAIL SEO-RPT")
    with b.planted(folder / "owner-report.json", edit=lambda one: one["judgements"][0].update(text="Clicks will double by June.")):
        b.refused("a promise typed as an opinion", *written(), says="SEO-RPT")
    with b.planted(june / "Pages.csv", ",80,", ",81,"):
        b.refused("a report whose source no longer holds", *check, says="FAIL SEO-RPT-013")
    b.write(b.work / "marketing/report.md", "# Report\n\nWe are first in most answers.\n")
    b.good("old free prose called legacy", *tool("list", "--root", b.work), says=["LEGACY", "CERTIFIED"])


def upgrade(b):
    b.fixture(OLD, b.work)
    site, states = b.work / "repo/website", b.work / "state"
    command = lambda name, *more: ("node", b.seo("certify.mjs"), name, "--site", site, *more)
    held = {path: path.read_bytes() for path in site.rglob("*") if path.is_file()}
    b.refused("an older project called finished", *command("doctor"), code=3, says="not upgraded yet")
    b.run(*command("migrate", "--dry-run"), code=3, says="Nothing was written.")
    need(all(path.read_bytes() == was for path, was in held.items()), "looking at the project changed it")
    b.refused("a kit older than the skill", *command("migrate"), code=3, says="the website kit is older than this skill")
    b.change(site / "site.config.json", lambda one: one.update(crawlers={"training": "", "blocked": []}))
    b.node(b.skill("thulolab-website/scripts/install.mjs"), site, says="copied")
    b.refused("known faults nobody accepted by name", *command("migrate", "--dry-run"), code=3, says="somebody has to accept the known faults by name")
    b.good("the whole project upgraded", *command("migrate", "--by", "the owner"))
    b.good("a second upgrade that changes nothing", *command("migrate", "--by", "another name"), says="Nothing to change.")
    swept = b.good("every certificate of the project", *command("check-all"), says=["LEGACY, not certified", "CERTIFIED seo.opportunities "])
    b.write(b.proof / "check-all.txt", swept)
    b.keep(site / "seo/assurance/upgrade.json")
    lost = site / "seo/lost-exports/opportunities.json"
    with b.planted(lost, '"clicks": 2', '"clicks": 9'):
        b.refused("an old record changed after the upgrade", *command("check-all"), code=3, says="lost-exports")
    b.write(states / "example/audits/2027-02-01.json", {"version": 3, "calls": {}})
    b.refused("a ledger of a newer skill", *command("migrate"), code=4, says="ledger version 3")


JOURNEYS = {"certificates": certificates, "reports": reports, "upgrade": upgrade}
