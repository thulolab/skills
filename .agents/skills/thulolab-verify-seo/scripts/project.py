from datetime import date, timedelta
from pathlib import Path
import json
import os
import re
import shutil
import struct
import subprocess
import zlib

from bench import HERE, ROOT, Unreachable, need

TEMPLATE = HERE.parent / "assets/site"
ORIGIN, OWNER = "https://example.test", "the owner"
DAYS = {"PAST": -40, "HELD": 9}


def day(offset=0):
    return (date.today() + timedelta(days=offset)).isoformat()


def packages():
    named = os.environ.get("SITE_MODULES")
    shared = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], cwd=ROOT, text=True, stdout=subprocess.PIPE).stdout.strip()
    beside = sorted(Path(shared).parents[1].glob("*/website/node_modules")) if shared else []
    for folder in [Path(named)] if named else beside:
        if all((folder / name / "package.json").exists() for name in ("astro", "esbuild", "pdf-lib")):
            return folder.resolve()
    raise Unreachable("no installed Astro was found. Set SITE_MODULES to the node_modules folder of a studio site on this machine. Nothing is downloaded")


def picture(width, height):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress((b"\0" + b"\xdd\xee\xff" * width) * height, 9)) + chunk(b"IEND", b"")


def commit(b, site, words):
    b.run("git", "add", "-A", cwd=site)
    b.run("git", "-c", "core.hooksPath=/dev/null", "commit", "-qm", words, cwd=site)


def write_site(b, repo):
    site, modules = repo / "website", packages()
    shutil.copytree(TEMPLATE, site)
    for path in (site / "content").glob("*.txt"):
        text = path.read_text()
        for word, offset in DAYS.items():
            text = text.replace(word, day(offset))
        path.with_suffix(".md").write_text(text)
        path.unlink()
    example = json.loads(b.skill("thulolab-website/assets/site.config.example.json").read_text())
    config = {**example, **json.loads((TEMPLATE / "site.config.json").read_text())}
    b.write(site / "site.config.json", config)
    b.write(site / "package.json", {"name": "example-website", "private": True, "type": "module"})
    b.write(site / "site/styles/global.css", '@import "tailwindcss" source(none);\n')
    b.write(site / f"public/{config['indexNowKey']}.txt", config["indexNowKey"])
    b.write(site / "public/site.webmanifest", {"name": "Example", "short_name": "Example", "start_url": "/", "display": "standalone", "icons": [{"src": f"/icon-{size}.png", "sizes": f"{size}x{size}", "type": "image/png"} for size in (192, 512)]})
    sizes = {"logo": (512, 512), "apple-touch-icon": (180, 180), "icon-192": (192, 192), "icon-512": (512, 512), "share/card-og": (1200, 630), "share/card-16x9": (1200, 675), "share/card-4x3": (1200, 900), "share/card-1x1": (1200, 1200)}
    for name, size in sizes.items():
        path = site / f"public/{name}.png"
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(picture(*size))
    (site / "public/favicon.ico").write_bytes(picture(32, 32))
    (site / "node_modules").symlink_to(modules)
    shutil.copytree(b.skill("thulolab-setup/assets/githooks"), repo / ".githooks")
    for name in ("pre-commit", "pre-push", "commit-msg"):
        (repo / ".githooks" / name).chmod(0o755)
    b.write(repo / ".gitignore", "node_modules\ndist\n.astro\n.logs\n")
    b.run("git", "init", "-q", "-b", "main", cwd=repo)
    b.run("git", "config", "core.hooksPath", ".githooks", cwd=repo)
    return site


def build_master(b):
    repo = b.session.top / "master" / "repo"
    repo.mkdir(parents=True)
    site = write_site(b, repo)
    installer = b.skill("thulolab-website/scripts/install.mjs")
    b.good("the kit installs into a new site", "node", installer, site, says="copied")
    b.write(site / "seo/attestations.json", {**json.loads((site / "seo/attestations.json").read_text()), "_graceUntil": day(30)})
    commit(b, site, "site")
    quick = {"SITE_BUILD_NO_CACHE": 1}
    state = b.write(b.temp / "lastmod.json", "{}\n")
    last = {**quick, "SITE_STATE_FILE": state, "SITE_TODAY": b.run("node", "scripts/last-release.ts", cwd=site).strip()}
    b.run("node", "scripts/build.mjs", cwd=site, env=last)
    b.run("node", "scripts/page-groups.ts", "migrate", cwd=site, says="wrote seo/page-groups.json")
    b.run("node", "scripts/check-seo.ts", "--write-urls", cwd=site, env=last)
    released = site / "seo/released-pages.txt"
    released.write_text(re.sub(r"\t(\d{4}-\d\d-\d\d)(?=\t|$)", lambda found: "\t" + (day(-60) if found[1] <= day() else found[1]), released.read_text(), flags=re.M))
    b.run("node", "scripts/check-seo.ts", "--write-baseline", "--by", OWNER, cwd=site, env=last)
    b.run("node", "scripts/check-content.ts", "--write-baseline", "--by", OWNER, cwd=site, env=last)
    b.good("the site builds with the packages of this machine", "node", "scripts/build.mjs", cwd=site, env=quick)
    commit(b, site, "the first release, with its known faults")
    b.good("the installed kit matches the released one", "node", installer, "--check", site, says="PASS")
    return repo


def copy_site(b):
    if b.session.master is None:
        b.session.master = build_master(b)
    repo = b.work / "repo"
    shutil.copytree(b.session.master, repo, symlinks=True)
    b.extra["SITE_CACHE"] = b.work / "cache"
    need((repo / "website/dist/index.html").is_file(), "the copied site has no build")
    return repo / "website"
