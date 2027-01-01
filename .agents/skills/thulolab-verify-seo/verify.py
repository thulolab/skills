#!/usr/bin/env python3
from pathlib import Path
from tempfile import TemporaryDirectory, mkdtemp
import os
import subprocess
import sys

root = Path(__file__).resolve().parents[3]
os.chdir(root)
Path(".scratch").mkdir(exist_ok=True)
proof = Path(mkdtemp(prefix="article-proof-", dir=".scratch")).resolve()
print(proof, flush=True)
cli = "skills/growth/thulolab-seo/scripts/check-article.mjs"

with (proof / "run.log").open("w") as log, TemporaryDirectory() as temp:
    def run(*args, code=0, contains=""):
        print("$", *args, file=log, flush=True)
        result = subprocess.run(args, env=dict(os.environ, TMPDIR=temp, TMP=temp, TEMP=temp), text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        print(result.stdout, "exit", result.returncode, file=log, flush=True)
        if result.returncode != code or contains not in result.stdout:
            sys.exit(f"unexpected result, inspect {log.name}")
        return result.stdout.strip()

    run("git", "rev-parse", "HEAD")
    run("node", "--version")
    run("node", "--check", cli)
    run("node", "scripts/check-skills.mjs", contains="pack ok")
    draft = Path(temp) / "draft.md"
    original = """---
title: Workshop dates
description: How to avoid choosing a date you cannot book.
---
Check the venue calendar before ranking dates that the team cannot book.
See [dates](/dates/), [rooms](/rooms/), [teams](/teams/) and [events](/events/).
"""
    draft.write_text(original)
    (proof / "input.md").write_text(original)
    before = run("node", cli, str(draft), "--hash")
    run("node", cli, str(draft), "--archive", temp, contains="No record was given")
    (draft.parent / "copy.md").write_text(original)
    run("node", cli, str(draft), "--archive", temp, code=1, contains="archive: copy.md already says")
    if draft.read_text() != original or run("node", cli, str(draft), "--hash") != before:
        sys.exit("checker changed the input")
    journey = "import { run } from './scripts/tests/article-fixture.mjs'; const faults = { planted: (all) => { all['person-1.json'].parts[0].helps = 'So you can stop blaming yourself for it.'; }, unanswered: (all) => { all['person-1.json'].answer = 'It depends on many things.'; } }; const { code, out } = run({ readings: faults[process.argv[1]] }); console.log(process.argv[1], out); process.exitCode = code;"
    run("node", "--input-type=module", "-e", journey, "accepted", contains="JUDGED by 7 readers")
    run("node", "--input-type=module", "-e", journey, "planted", code=1, contains='person: "the page" does not say how it helps the reader')
    run("node", "--input-type=module", "-e", journey, "unanswered", code=1, contains="person: the page does not answer what the reader came for")
    results = "import { spawnSync } from 'node:child_process'; import { dirname, join } from 'node:path'; import { run } from './scripts/tests/article-fixture.mjs'; let record; run({ page: { unread: { ranking: [] }, borrowed: { path: 'another-article.md' } }[process.argv[1]] ?? {}, record: (one) => { record = one.search.page; } }); const { status, stdout, stderr } = spawnSync('node', ['skills/growth/thulolab-seo/scripts/search-page.ts', join(dirname(record), 'article.md'), '--record', record, '--check'], { encoding: 'utf8' }); console.log(process.argv[1], stdout + stderr); process.exitCode = status;"
    run("node", "--input-type=module", "-e", results, "researched", contains="search page: complete")
    run("node", "--input-type=module", "-e", results, "unread", code=1, contains="0 other sites that rank were read, it needs 3")
    run("node", "--input-type=module", "-e", results, "borrowed", code=1, contains="it is about another-article.md")
    (proof / "question.txt").write_text(run("node", cli, str(draft), "--ask", contains="Workshop dates"))
    run("node", "--test", "scripts/tests/article-opening.test.mjs", contains="a preface that introduces its maker")
    run("node", "--test", "scripts/tests/article-told.test.mjs", contains="one paragraph tells of one person")
    run("node", "--test", "scripts/tests/article-flow.test.mjs", contains="a complete two-panel review")
    run("node", "--test", "scripts/tests/check-quotes.test.mjs", contains="the last line of a block quotation names its source")
    run("node", "--test", "scripts/tests/check-answers-config.test.mjs", contains="a lost buyer prompt without a fix or a reason fails the check")
    run("node", "--test", "scripts/tests/seo-answer-certificates.test.mjs", contains="a re-ask compares the same questions")
    run("node", "--test", "scripts/tests/seo-article-certificates.test.mjs", contains="finish.mjs writes the verdict")
    run("node", "--test", "scripts/tests/seo-lifecycle-journey.test.mjs", contains="a new text starts again")
    run("node", "--test", "scripts/tests/seo-lifecycle.test.mjs", contains="no advanced verdict: the host serves the previous text")
    run("node", "--test", "scripts/tests/seo-owner-reports.test.mjs", contains="an edit to the text is refused")
    run("node", "--test", "scripts/tests/article-voice.test.mjs", contains="a part without a quotation gives the reader something to use")
    run("node", "--test", "scripts/tests/article-evidence.test.mjs", contains="a cited source keeps a plain link on the served page")
    run("node", ".agents/skills/thulolab-article-sources/prove.mjs", contains="Proved.")
    run("node", "--test", "scripts/tests/search-page.test.mjs", contains="questions from a forum are asked and answered on the page")
    run("node", "--test", "scripts/tests/opportunities.test.mjs", contains="protect titles with clicks")
    run("node", "--test", "scripts/tests/seo-opportunities-certificate.test.mjs", contains="a hand-made or borrowed certificate does not pass")
    run("node", "--test", "scripts/tests/next-month.test.mjs", contains="January uses prior Decembers")
    run("node", "--test", "scripts/tests/check-article.test.mjs", contains="a new version may repeat the page it replaces")
    run("node", "--test", "scripts/tests/article-readers.test.mjs", contains="an editorial hold outweighs a high score")
if Path(temp).exists() or any(not (proof / name).stat().st_size for name in ("run.log", "input.md", "question.txt")):
    sys.exit("check cleanup and evidence")
print("Article CLI tested, scratch removed, evidence retained.")
