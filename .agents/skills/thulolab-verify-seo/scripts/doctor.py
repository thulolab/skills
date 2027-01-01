from pathlib import Path
import shutil
import sys

from bench import CHROME, ROOT, Unreachable, find, need
from project import packages

CLIS = ("check-article", "check-answers", "certify", "lifecycle", "scorecard", "verify-live", "view-page", "index-snapshot")
SITE, PAGES = {"gate", "publishing", "site", "release", "lifecycle", "scorecard", "paid", "contents"}, {"contents", "lifecycle"}


def doctor(b, names):
    need(sys.version_info >= (3, 9), "Python 3.9 or newer is needed")
    version = tuple(int(part) for part in b.node("--version").strip().lstrip("v").split(".")[:2])
    need(version >= (22, 18), "Node 22.18 or newer is needed")
    b.run("python3", "--version")
    b.run("git", "rev-parse", "HEAD", cwd=ROOT)
    need(b.seo("certify.mjs").exists(), "the private home holds no copy of the skill")
    for name in CLIS:
        b.node("--check", b.seo(f"{name}.mjs"))
    b.node(b.seo("certify.mjs"), code=2, says="usage: certify.mjs issue")
    b.node(b.seo("scorecard.mjs"), "--help", says="usage: scorecard.mjs")
    need(shutil.which("claude", path=b.env()["PATH"]) is None, "the real claude can be reached from here")
    b.fixture("const held = await fetch('https://outside.invalid/').then(() => false, (error) => error.cause?.code === 'ENOTFOUND'); process.exit(held ? 0 : 1)")
    b.allowed.add("https://outside.invalid/")
    wanted = set(names)
    if wanted & SITE:
        need(find("bun"), "bun is not on the path")
        b.note("packages", packages())
        b.node("--check", b.skill("thulolab-website/scripts/install.mjs"))
    if wanted & PAGES and not Path(CHROME).exists():
        raise Unreachable(f"no Chrome at {CHROME}. Set CHROME to an installed one")
