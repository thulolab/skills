import json

from bench import ROOT, need
from web import Web

DRAFT = """---
title: Workshop dates
description: How to avoid choosing a date you cannot book.
---
Check the venue calendar before ranking dates that the team cannot book.
See [dates](/dates/), [rooms](/rooms/), [teams](/teams/) and [events](/events/).
"""
RUN = "import { run } from './scripts/tests/article-fixture.mjs'; const { code, out } = run(%s); console.log(out); process.exitCode = code;"
RESULTS = "import { spawnSync } from 'node:child_process'; import { dirname, join } from 'node:path'; import { run } from './scripts/tests/article-fixture.mjs'; let record; run({ page: %s, record: (one) => { record = one.search.page; } }); const { status, stdout, stderr } = spawnSync('node', [process.argv[1], join(dirname(record), 'article.md'), '--record', record, '--check'], { encoding: 'utf8' }); console.log(stdout + stderr); process.exitCode = status;"


def reviewed(b, change="{}"):
    return ("node", "--input-type=module", "-e", RUN % change), {"cwd": ROOT}


def suite(b, *files):
    for name, says in files:
        b.node("--test", f"scripts/tests/{name}.test.mjs", cwd=ROOT, says=says)


def good(b, what, change="{}", says="JUDGED by 7 readers"):
    args, where = reviewed(b, change)
    b.good(what, *args, says=says, **where)


def refused(b, what, change, says):
    args, where = reviewed(b, change)
    b.refused(what, *args, says=says, **where)


def draft(b):
    cli, path = b.seo("check-article.mjs"), b.write(b.work / "site/draft.md", DRAFT)
    b.write(b.proof / "input.md", DRAFT)
    before = b.node(cli, path, "--hash")
    b.good("a draft alone in its folder", "node", cli, path, "--archive", path.parent, says="No record was given")
    b.write(path.parent / "copy.md", DRAFT)
    b.refused("the same words in a second file", "node", cli, path, "--archive", path.parent, says="archive: copy.md already says")
    need(path.read_text() == DRAFT and b.node(cli, path, "--hash") == before, "the checker changed the draft")
    (path.parent / "copy.md").unlink()
    with b.planted(path, "Check the venue calendar", "Check the venue booking sheet"):
        need(b.node(cli, path, "--hash") != before, "two texts share one fingerprint")
    suite(b, ("article-opening", "a preface that introduces its maker"), ("check-article", "a new version may repeat the page it replaces"))


def person(b):
    path = b.write(b.work / "draft.md", DRAFT)
    b.write(b.proof / "question.txt", b.node(b.seo("check-article.mjs"), path, "--ask", says="Workshop dates"))
    good(b, "a page that answers its reader")
    refused(b, "help that is not on the page", "{ readings: (all) => { all['person-1.json'].parts[0].helps = 'So you can stop blaming yourself for it.'; } }", 'person: "the page" does not say how it helps the reader')
    refused(b, "an answer the page does not hold", "{ readings: (all) => { all['person-1.json'].answer = 'It depends on many things.'; } }", "person: the page does not answer what the reader came for")
    suite(b, ("article-voice", "a part without a quotation gives the reader something to use"))


def editor(b):
    good(b, "an editor who clears this text")
    refused(b, "an editor who holds the page", "{ readings: (all) => { all['editor-1.json'].verdict = 'HOLD'; } }", "expected READY FOR EDITOR, received HOLD")
    refused(b, "an editor who read another text", "{ readings: (all) => { all['editor-1.json'].text = 'another'; } }", "editor: read another text")
    refused(b, "an editor who wrote the page", "{ readings: (all) => { all['editor-1.json'].by = 'writer'; } }", "the editor is the writer")
    suite(b, ("article-readers", "an editorial hold outweighs a high score"), ("article-flow", "a complete two-panel review"), ("check-article", "no run over readings calls the article verified"))


def readers(b):
    good(b, "seven readers of one text")
    refused(b, "a fact reader who missed a planted error", "{ readings: (all) => { all['facts-1.json'].wrong.pop(); } }", "facts: the reader missed a planted mistake")
    refused(b, "a visitor who would not come back", "{ readings: (all) => { all['visitor-1.json'].mark = 7; } }", "individual floor is 8")
    refused(b, "one person who reads twice", "{ readings: (all) => { all['visitor-2.json'].by = all['visitor-1.json'].by; } }", "visitor: duplicate visitor on this text")
    suite(b, ("article-readers", "an editorial hold outweighs a high score"), ("article-flow", "a complete two-panel review"), ("seo-article-certificates", "finish.mjs writes the verdict"))


def sources(b):
    good(b, "a page with its sources")
    refused(b, "a page that names no story, study or reason", "{ record: (one) => { delete one.evidence; } }", "evidence: nothing recorded")
    refused(b, "a claim nobody opened", "{ record: (one) => { one.claims[1].verdict = 'unsure'; } }", "claims: unsure")
    b.good("the proof of the sources skill", "node", ".agents/skills/thulolab-article-sources/prove.mjs", cwd=ROOT, says="Proved.")
    suite(b, ("article-told", "one paragraph tells of one person"), ("article-evidence", "a cited source keeps a plain link on the served page"), ("check-quotes", "the last line of a block quotation names its source"))


def search_page(b):
    check = lambda change: ("node", "--input-type=module", "-e", RESULTS % change, b.seo("search-page.ts"))
    b.good("research made for this article", *check("{}"), cwd=ROOT, says="search page: complete")
    b.refused("no page that ranks was read", *check("{ ranking: [] }"), cwd=ROOT, says="0 other sites that rank were read, it needs 3")
    b.refused("research about another article", *check("{ path: 'another-article.md' }"), cwd=ROOT, says="it is about another-article.md")
    collect(b)
    suite(b, ("search-page", "a page that is read again changes only its own row"), ("search-page-forums", "questions from a forum are asked and answered on the page"))


def collect(b):
    hosts = [f"https://{name}.example" for name in ("a", "b", "c")]
    web, suggest = Web(b, "https://suggestqueries.google.com", *hosts), "https://suggestqueries.google.com/complete/search"
    web.page(suggest, ["grow basil indoors", ["grow basil indoors"]], kind="application/json")
    for host in hosts:
        web.page(f"{host}/basil", "<h1>Growing basil</h1><h2>Water and light</h2>")
    b.fixture("import { writeFileSync } from 'node:fs'; import { article, forums, heard } from './scripts/tests/article-fixture.mjs'; const to = process.argv[1]; writeFileSync(to + '/article.md', article); writeFileSync(to + '/forums.json', JSON.stringify(forums)); writeFileSync(to + '/heard.json', JSON.stringify(heard));", b.work)
    b.write(b.work / "results.json", {"listings": [{"url": f"https://{name}.example/basil", "title": "Growing basil", "text": "What the page says"} for name in "abcde"], "questions": [], "related": [], "answer": []})
    heard = json.loads((b.work / "heard.json").read_text())
    told = [part for kind in ("covered", "skipped") for item in heard[kind].items() for part in (f"--{kind}", "=".join(item))]
    ask = lambda record: ("node", b.seo("search-page.ts"), "article.md", "--record", record, "--lang", "en", "--country", "us", "--query", "grow basil indoors", "--results", "results.json", "--forums", "forums.json", "--volume", "grow basil indoors=900", "--learned", "They head each part with the words people type, and so does this page.", *[part for host in hosts for part in ("--page", f"{host}/basil")], *told)
    b.good("the results page collected from a played search engine", *ask("search-page.json"), says="search page: complete")
    b.keep(b.work / "search-page.json")
    need(any(url.startswith(suggest) for _, url, _ in web.seen), "nobody asked for suggestions")
    web.page(f"{hosts[2]}/basil", "gone", status=404)
    b.refused("a ranking page that does not answer", *ask("second.json"), says="answered 404. Read another page that ranks")
    need(not (b.work / "second.json").exists(), "a failed collection left a record")


JOURNEYS = {"draft": draft, "person": person, "editor": editor, "readers": readers, "sources": sources, "search-page": search_page}
