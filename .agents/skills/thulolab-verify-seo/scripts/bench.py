from contextlib import contextmanager
from pathlib import Path
import json
import os
import re
import shlex
import shutil
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
LIMIT = int(os.environ.get("VERIFY_TIMEOUT", "3600"))
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")


class Unexpected(Exception):
    pass


class TimedOut(Exception):
    pass


class Unreachable(Exception):
    pass


def need(held, message):
    if not held:
        raise Unexpected(message)


def find(name):
    found = shutil.which(name)
    return Path(found).resolve() if found else None


class Session:
    def __init__(self, proof, top):
        self.proof, self.top = proof, top
        self.home, self.bin = top / "home", top / "bin"
        self.master = None
        for folder in (self.home, self.bin):
            folder.mkdir()
        tools = {"python3": Path(sys.executable).resolve(), **{name: find(name) for name in ("node", "git", "bun")}}
        for name, path in tools.items():
            if path:
                (self.bin / name).symlink_to(path)
        if Path(CHROME).exists():
            chrome = self.bin / "chrome"
            chrome.write_text(f'#!/bin/sh\nexec {shlex.quote(CHROME)} "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1" --use-mock-keychain --disable-background-networking --disable-component-update "$@"\n')
            chrome.chmod(0o755)

    def install(self):
        for name in ("growth/thulolab-seo", "growth/thulolab-website", "growth/thulolab-article", "engineering/thulolab-setup"):
            shutil.copytree(ROOT / "skills" / name, self.home / ".agents/skills" / name.split("/")[1], ignore=shutil.ignore_patterns("node_modules", "__pycache__"))

    def leftovers(self):
        listed = subprocess.run(["ps", "-axo", "pid=,command="], text=True, stdout=subprocess.PIPE).stdout.splitlines()
        return [line.split(None, 1) for line in listed if str(self.top) in line and int(line.split(None, 1)[0]) != os.getpid()]


class Bench:
    def __init__(self, session, name):
        self.session, self.name = session, name
        self.home, self.bin = session.home, session.bin
        self.work, self.proof = session.top / name, session.proof / name
        self.temp = self.work / "tmp"
        self.temp.mkdir(parents=True)
        self.proof.mkdir()
        self.log = (self.proof / "run.log").open("w")
        self.hosts, self.accepted, self.refusals, self.closers, self.allowed = {}, [], [], [], set()
        self.netlog = self.proof / "network.log"
        self.extra = {}

    def skill(self, path):
        return self.home / ".agents/skills" / path

    def seo(self, script):
        return self.skill("thulolab-seo/scripts") / script

    def env(self, more=None):
        return {
            "PATH": f"{self.bin}:/usr/bin:/bin", "HOME": str(self.home), "LANG": "en_US.UTF-8",
            "TMPDIR": str(self.temp), "TMP": str(self.temp), "TEMP": str(self.temp),
            "NODE_OPTIONS": f"--import={(HERE / 'net-guard.mjs').as_uri()}", "VERIFY_HOSTS": json.dumps(self.hosts), "VERIFY_NET_LOG": str(self.netlog),
            "ASTRO_TELEMETRY_DISABLED": "1", "GIT_CONFIG_NOSYSTEM": "1", "GIT_ALLOW_PROTOCOL": "file", "CHROME": str(self.bin / "chrome"), "SCORECARD_HOME": str(self.work / "state"),
            "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@example.test", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@example.test",
            **self.extra, **{name: str(value) for name, value in (more or {}).items()},
        }

    def note(self, *words, sep=" "):
        print(*words, file=self.log, flush=True, sep=sep)

    def run(self, *args, code=0, says=(), lacks=(), cwd=None, env=None, stdin=None, limit=LIMIT, apart=False):
        command = [str(arg) for arg in args]
        self.note("$", shlex.join(command).replace(str(self.session.top), "<top>")[:2000])
        began = time.monotonic()
        child = subprocess.Popen(command, cwd=cwd or self.work, env=self.env(env), text=True, stdin=subprocess.PIPE if stdin is not None else subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)
        try:
            out, err = child.communicate(stdin, timeout=limit)
        except subprocess.TimeoutExpired:
            self.note("TIMED OUT after", limit, "seconds")
            raise TimedOut(f"{shlex.join(command)[:300]} did not end in {limit} seconds. That is no result. Run it again with VERIFY_TIMEOUT set higher")
        finally:
            self.sweep(child)
        both = out + err
        self.note(out, err, f"exit {child.returncode} after {time.monotonic() - began:.0f} s", sep="\n")
        wanted, never = ([words] if isinstance(words, str) else list(words) for words in (says, lacks))
        heard = re.sub(r"(?ms)^usage:.*?(?=^\S+: error: |\Z)", "", both) if apart else both
        missing = [words for words in wanted if words not in heard]
        if child.returncode != code or missing or any(words in both for words in never):
            told = f"exit {child.returncode}, wanted {code}" if child.returncode != code else f"never says {missing}" if missing else f"says one of {never}"
            raise Unexpected(f"{shlex.join(command)[:300]}: {told}\n{both[-1500:]}")
        return out

    def sweep(self, child):
        try:
            os.killpg(child.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            pass
        if child.poll() is None:
            child.wait()

    def good(self, what, *args, **more):
        self.note("\nGOOD PATH:", what)
        out = self.run(*args, **more)
        self.accepted.append(what)
        return out

    def refused(self, what, *args, code=1, says, **more):
        self.note("\nPLANTED FAULT:", what)
        need(says, f"{what}: name the words of the refusal, or any failure would count")
        need(code != 0, f"{what}: a refusal needs an exit code other than 0")
        out = self.run(*args, code=code, says=says, apart=True, **more)
        self.refusals.append(what)
        return out

    def node(self, *args, **more):
        return self.run("node", *args, **more)

    def fixture(self, code, *args):
        return self.run("node", "--input-type=module", "-e", code, *args, cwd=ROOT).strip()

    def write(self, path, value):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value if isinstance(value, str) else json.dumps(value, indent=1))
        return path

    def change(self, path, edit):
        value = json.loads(path.read_text())
        edit(value)
        return self.write(path, value)

    def swap(self, path, before, after):
        text = path.read_text()
        need(before in text, f"{path.name} does not hold {before!r}, so no fault was planted")
        path.write_text(text.replace(before, after, 1))

    @contextmanager
    def planted(self, path, before=None, after=None, edit=None):
        held = path.read_bytes()
        self.change(path, edit) if edit else self.swap(path, before, after)
        need(path.read_bytes() != held, f"{path.name} did not change, so no fault was planted")
        try:
            yield path
        finally:
            path.write_bytes(held)

    def keep(self, *paths):
        for path in paths:
            into = self.proof / path.name
            shutil.copytree(path, into, dirs_exist_ok=True, symlinks=True) if path.is_dir() else shutil.copyfile(path, into)
            need(into.exists(), f"{path.name} was not kept")

    def outside(self):
        rows = [json.loads(line) for line in self.netlog.read_text().splitlines()] if self.netlog.exists() else []
        return sorted({row["url"] for row in rows if row["refused"] and not any(row["url"].startswith(start) for start in self.allowed)})

    def close(self):
        for closer in reversed(self.closers):
            closer()
        self.log.close()
