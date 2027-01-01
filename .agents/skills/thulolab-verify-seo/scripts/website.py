import json
import shutil

from bench import ROOT, need
from project import OWNER, commit, copy_site, day

GATE = ("node", "scripts/check-seo.ts", "--with-ext")


def install(b):
    return b.skill("thulolab-website/scripts/install.mjs")


def site(b):
    site = copy_site(b)
    b.good("the installed kit", "node", install(b), "--check", site, says="PASS: the site matches the kit")
    with b.planted(site / "scripts/schedule.ts", "export function schedule", "export  function schedule"):
        b.refused("a kit file changed in the site", "node", install(b), "--check", site, says="scripts/schedule.ts")
    b.good("a build from source", "node", "scripts/build.mjs", cwd=site)
    real_dist(site)
    dist = site / "dist"
    need("/later/" not in (dist / "sitemap.xml").read_text() and not (dist / "later").exists(), "a page that waits is in the build")
    certify = ("node", "scripts/public-pages.ts")
    b.good("every list of pages agrees", *certify, "--certify", cwd=site, says="CERTIFIED seo.public-pages")
    b.good("the certified build read again", *certify, "--check", cwd=site)
    b.keep(site / "seo/public-pages")
    faults = {
        "a public page left out of the sitemap": ("sitemap.xml", "<loc>https://example.test/calm/</loc>", "<loc>https://example.test/gone/</loc>", "/calm/"),
        "a page closed by mistake": ("calm/index.html", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1", "noindex", "/calm/"),
        "a canonical that names another page": ("about/index.html", 'rel="canonical" href="https://example.test/about/"', 'rel="canonical" href="https://example.test/"', "/about/"),
        "a translation that does not exist": ("calm/index.html", 'href="https://example.test/es/calma/"', 'href="https://example.test/es/otra/"', "/es/otra/"),
        "robots.txt that closes the site": ("robots.txt", "Allow: /", "Disallow: /", "robots"),
        "a feed that lists a missing page": ("rss.xml", "<link>https://example.test/calm/</link>", "<link>https://example.test/gone/</link>", "/gone/"),
        "llms.txt that lists a missing page": ("llms.txt", "https://example.test/calm/", "https://example.test/gone/", "/gone/"),
    }
    for what, (name, before, after, says) in faults.items():
        with b.planted(dist / name, before, after):
            b.refused(what, *certify, cwd=site, says=says)
    with b.planted(dist / "about/index.html", "forty borrowed chairs", "fifty borrowed chairs"):
        b.refused("a build that changed after its certificate", *certify, "--check", cwd=site, says="is not the record of this build")
    b.write(site / "seo/retired-urls.json", {"/old/": "moved to /nowhere/"})
    b.refused("an old address sent to a page that is not there", *certify, cwd=site, says="/old/")


def real_dist(site):
    dist = site / "dist"
    if dist.is_symlink():
        kept = dist.resolve()
        dist.unlink()
        shutil.copytree(kept, dist)


def gate(b):
    site = copy_site(b)
    b.good("the whole gate on the built site", *GATE, cwd=site, says=["PASS  ext:check-site", "site.sitemap"])
    b.good("every item of the checklist is held", "node", "scripts/check-seo.ts", "--coverage", cwd=site, says="PASS coverage")
    with b.planted(site / "dist/about/index.html", "<h1>", "<h1>Twice</h1><h1>"):
        b.refused("a page with two headings", *GATE, cwd=site, says=["FAIL  content.structure", "has 2 <h1> elements"])
    baseline = ("node", "scripts/check-seo.ts", "--write-baseline", "--by", OWNER)
    b.refused("the known faults adopted a second time", *baseline, cwd=site, says="takes no new faults")
    with b.planted(site / "seo/baseline.json", edit=lambda one: one["a11y.landmarks"].update({"planted fault.": ["/about/"]})):
        b.refused("a fault added to the baseline by hand", "node", "scripts/check-seo.ts", "--baseline-vs", "HEAD", cwd=site, says="planted fault")
    b.good("a baseline that did not grow", "node", "scripts/check-seo.ts", "--baseline-vs", "HEAD", cwd=site)
    done = {"checked": day(3), "by": "ana", "note": "read coverage and manual actions in Search Console"}
    with b.planted(site / "seo/attestations.json", edit=lambda one: one.update({"search-console": done})):
        b.refused("a manual task dated in the future", *GATE, cwd=site, says="is in the future")
    with b.planted(site / "seo/attestations.json", edit=lambda one: one.update({"search-console": {**done, "checked": day(-60)}})):
        b.refused("a manual task that is out of date", *GATE, cwd=site, says="it repeats every 35 days")
    b.change(site / "seo/attestations.json", lambda one: one.update({"search-console": {**done, "checked": day()}}))
    b.good("a manual task done today", *GATE, cwd=site, says="PASS  manual.search-console")
    b.run("git", "checkout", "-q", "--", "seo/attestations.json", cwd=site)
    path = site / "content/calm.md"
    held = path.read_text()
    b.write(path, held.replace("Say what the room is for", "Say plainly what the room is for"))
    b.run("git", "add", "content/calm.md", cwd=site)
    b.refused("an edit without the dates its build writes", "node", "scripts/check-staged.ts", cwd=site, says="sitemap-lastmod.json is stale")
    b.node("scripts/build.mjs", cwd=site)
    b.run("git", "add", "tools/data/sitemap-lastmod.json", cwd=site)
    b.good("a sound edit passes the staged check", "node", "scripts/check-staged.ts", cwd=site, says="Staged website check passed")
    b.write(path, held.replace("](/about/)", "](/nowhere/)"))
    b.node("scripts/build.mjs", cwd=site)
    b.run("git", "add", "content/calm.md", "tools/data/sitemap-lastmod.json", cwd=site)
    b.refused("a commit with a broken link", "git", "commit", "-m", "broken", cwd=site, says="/nowhere/")


def publishing(b):
    site = copy_site(b)
    later = (site / "content/later.md").read_text()
    queued = later.replace(day(9), "queue").replace("path: /later/", "path: /bench/").replace("A lamp for every chair in the room", "A bench in the hall for the talkers")
    path = b.write(site / "content/bench.md", queued)
    b.refused("a page with no date in the build", "bun", "run", "build", cwd=site, says="still says queue, so the site is not built")
    b.good("a plan that writes nothing", "node", "scripts/schedule.ts", "--dry-run", cwd=site, says="Would date 1 queued articles")
    need(path.read_text() == queued, "a dry run dated the article")
    b.refused("a start day that does not exist", "node", "scripts/schedule.ts", "--from", "2027-02-30", cwd=site, code=2, says="--from must be a real day")
    b.good("the queue gets its dates", "node", "scripts/schedule.ts", cwd=site, says="Dated 1 queued articles")
    need("queue" not in path.read_text(), "the article still says queue")
    folder = next(site.glob("seo/schedules/*/certificate.json")).parent
    b.keep(folder)
    check = ("node", b.seo("certify.mjs"), "check", "--kind", "schedule", "--bundle", folder)
    b.good("the certificate of that plan", *check)
    with b.planted(folder / "release-plan.json", edit=lambda one: one["dates"][0].update(published=day(-3))):
        b.refused("a plan that starts in the past", *check, says="FAIL SEO-SCH")
    move = ("node", "scripts/shift-release.ts", "--from", day(1), "--days")
    b.good("the calendar moves with a late app release", *move, 7, cwd=site, says="Moved")
    b.refused("a move into the past", *move, -60, cwd=site, says="No date may be set before")
    b.good("nothing stopped halfway", "node", "scripts/schedule.ts", "--recover", cwd=site, says="Nothing to put back")
    with b.planted(site / "content/calma.md", "alternates: en=/calm/ es=/es/calma/", "alternates: en=/later/ es=/es/calma/"):
        b.refused("translations that disagree", "node", "scripts/schedule.ts", cwd=site, says="do not list the same translations")
    groups(b, site)


def groups(b, site):
    check = ("node", "scripts/page-groups.ts", "check")
    b.good("each group within its limit", *check, cwd=site, says="page groups ok")
    with b.planted(site / "seo/released-pages.txt", "/calm/", "/quiet/"):
        b.refused("a page missing from the count", *check, cwd=site, says="/calm/")
    with b.planted(site / "seo/page-groups.json", edit=lambda one: one["groups"].update(quiet={"scope": ["/quiet/"], "frozen": 0})):
        b.refused("a group nobody asked for", *check, cwd=site, says="nobody is named for it")
    evidence = b.write(site / "seo/evidence/site.csv", "Page,Impressions\n/calm/,12\n/about/,4\n")
    approve = lambda shown, since=-30, by=OWNER: ("node", "scripts/page-groups.ts", "approve", "--group", "site", "--size", 20, "--by", by, "--indexed", 3, "--with-impressions", shown, "--from", day(since), "--to", day(-3), "--source", evidence.relative_to(site))
    b.refused("more pages while nobody sees the first ones", *approve(0), cwd=site, says="this approval")
    b.refused("numbers from before the pages were there", *approve(2, since=-90), cwd=site, says="before the pages it speaks for were recorded")
    b.good("more pages on evidence and a name", *approve(2), cwd=site, says="now 20")
    commit(b, site, "more pages")
    with b.planted(site / "seo/page-groups.json", edit=lambda one: one["approvals"][0].update(approvedSize=200)):
        b.refused("an approval raised by hand", "node", "scripts/check-seo.ts", "--baseline-vs", "HEAD", cwd=site, says="changed or dropped approval 1")


def contents(b):
    site = copy_site(b)
    look = lambda *more: ("node", b.seo("view-page.mjs"), "dist/", *more)
    b.good("the built pages at both widths", *look("/", "/calm/", "--out", b.proof / "pages"), cwd=site)
    need(len(list((b.proof / "pages").rglob("*.png"))) >= 4, "the pictures are missing")
    page = site / "dist/calm/index.html"
    with b.planted(page, "<h1>", '<div style="width:1900px">wide</div><a href="/never/">y</a><h1>'):
        b.refused("a page wider than the screen with a dead link", *look("/calm/", "--out", b.work / "bad"), cwd=site, says=["wider than the screen", "/never/"])
    b.refused("a page that is not in the build", *look("/none/", "--out", b.work / "none"), cwd=site, says="no such page in")
    b.good("the contents of an article, tapped one by one", "node", "scripts/test-without-skips.mjs", "scripts/tests/view-page.test.mjs", cwd=ROOT, says="# skipped 0")


JOURNEYS = {"contents": contents, "site": site, "gate": gate, "publishing": publishing}
